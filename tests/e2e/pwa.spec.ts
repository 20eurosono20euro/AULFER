import { expect, test, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const THEME_COLOR = '#9a3b26';

async function waitForServiceWorker(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 20_000 });
}

async function waitForShellPrecache(page: Page): Promise<void> {
  await page.waitForFunction(async () => {
    const names = await caches.keys();
    for (const name of names) {
      const cache = await caches.open(name);
      const requests = await cache.keys();
      if (requests.some((request) => new URL(request.url).pathname === '/')) return true;
    }
    return false;
  }, undefined, { timeout: 20_000 });
}

interface ManifestIcon {
  src: string;
  sizes?: string;
  type?: string;
  purpose?: string;
}

interface WebManifest {
  name?: string;
  short_name?: string;
  start_url?: string;
  scope?: string;
  display?: string;
  lang?: string;
  theme_color?: string;
  background_color?: string;
  icons?: ManifestIcon[];
  shortcuts?: Array<{ name?: string; url?: string }>;
}

test.describe('PWA: manifest e meta tag', () => {
  test('il manifest dichiara identita, colori e icone installabili', async ({ request }) => {
    const response = await request.get('/manifest.webmanifest');
    expect(response.status()).toBe(200);
    const manifest = (await response.json()) as WebManifest;

    expect(manifest.name ?? '').toContain('Ferrara Study Map');
    expect(manifest.start_url).toBe('/?fonte=pwa');
    expect(manifest.display).toBe('standalone');
    expect(manifest.lang).toBe('it');
    expect(manifest.theme_color).toBe(THEME_COLOR);
    expect(manifest.scope).toBe('/');

    const icons = manifest.icons ?? [];
    expect(icons.some((icon) => (icon.sizes ?? '') === '192x192'), 'icona 192x192').toBe(true);
    expect(icons.some((icon) => (icon.sizes ?? '') === '512x512'), 'icona 512x512').toBe(true);
    expect(
      icons.some((icon) => (icon.purpose ?? '').includes('maskable')),
      'icona maskable per Android',
    ).toBe(true);

    for (const icon of icons) {
      // Porta indipendente: l URL base viene dalla risposta del manifest, cosi i test
      // funzionano anche con configurazioni Playwright su porte diverse (es. 8792).
      const absolute = new URL(icon.src, response.url()).href;
      const iconResponse = await request.get(absolute);
      expect(iconResponse.status(), 'icona ' + icon.src + ' raggiungibile').toBe(200);
      expect(iconResponse.headers()['content-type'] ?? '').toContain('png');
    }

    expect((manifest.shortcuts ?? []).length).toBeGreaterThanOrEqual(2);
  });

  test('index.html espone apple-touch-icon, theme-color e viewport-fit', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.app')).toBeVisible();

    const appleIcon = page.locator('link[rel="apple-touch-icon"]');
    await expect(appleIcon).toHaveCount(1);
    const appleHref = await appleIcon.getAttribute('href');
    expect(appleHref, 'href dell apple-touch-icon').toBeTruthy();
    if (!appleHref) throw new Error('apple-touch-icon senza href');
    const iconResponse = await page.request.get(new URL(appleHref, page.url()).href);
    expect(iconResponse.status()).toBe(200);

    const meta = await page.evaluate(() => {
      const theme = document.querySelector('meta[name="theme-color"]');
      const viewport = document.querySelector('meta[name="viewport"]');
      const manifest = document.querySelector('link[rel="manifest"]');
      return {
        themeColor: theme ? theme.getAttribute('content') : null,
        viewport: viewport ? viewport.getAttribute('content') : null,
        manifestHref: manifest ? manifest.getAttribute('href') : null,
      };
    });
    expect(meta.themeColor).toBe(THEME_COLOR);
    expect(meta.viewport ?? '').toContain('width=device-width');
    expect(meta.viewport ?? '').toContain('viewport-fit=cover');
    expect(meta.manifestHref).toBe('/manifest.webmanifest');
  });
});

test.describe('PWA: service worker e funzionamento offline', () => {
  test('il service worker si registra e prende il controllo della pagina', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.app')).toBeVisible();

    // `ready` puo risolversi mentre il worker e ancora in stato "activating":
    // si attende che l attivazione sia conclusa prima di verificare.
    await expect
      .poll(async () => page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state ?? null), { timeout: 15_000 })
      .toBe('activated');
    const registration = await page.evaluate(async () => {
      const ready = await navigator.serviceWorker.ready;
      return { scope: ready.scope, state: ready.active ? ready.active.state : null };
    });
    const host = new URL(page.url()).host;
    expect(registration.scope, 'scope del service worker sulla stessa origine della pagina').toContain(host);
    expect(registration.state).toBe('activated');

    await waitForServiceWorker(page);
    expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  });

  test('ricaricando senza rete la app shell resta disponibile', async ({ page, context }) => {
    await page.goto('/');
    await expect(page.locator('.app')).toBeVisible();
    await waitForServiceWorker(page);
    await waitForShellPrecache(page);

    await context.setOffline(true);
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('.appbar')).toBeVisible({ timeout: 20_000 });
      await expect(page.locator('.tabbar')).toBeVisible();
      await expect(page.locator('.brand-title')).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  });
});

test.describe('PWA: font locali serviti senza 404', () => {
  test('ogni woff2 pubblico viene servito con il tipo corretto', async ({ request }) => {
    const names = readdirSync(join(process.cwd(), 'public', 'fonts')).filter((name) => name.endsWith('.woff2'));
    expect(names.length, 'devono esistere font woff2 in public/fonts').toBeGreaterThan(0);

    for (const name of names) {
      const response = await request.get('/fonts/' + name);
      expect(response.status(), 'font ' + name).toBe(200);
      const contentType = response.headers()['content-type'] ?? '';
      expect(contentType, 'content-type di ' + name).toContain('font');
    }
  });

  test('durante il caricamento nessun font va in 404 o fallisce', async ({ page }) => {
    const badResponses: string[] = [];
    const failedRequests: string[] = [];
    page.on('response', (response) => {
      if (response.url().includes('.woff2') && response.status() >= 400) badResponses.push(response.status() + ' ' + response.url());
    });
    page.on('requestfailed', (request) => {
      if (request.url().includes('.woff2')) failedRequests.push(request.url() + ' ' + (request.failure()?.errorText ?? 'errore'));
    });

    await page.goto('/');
    await expect(page.locator('.app')).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const loaded = await page.evaluate(() => Array.from(document.fonts).filter((font) => font.status === 'loaded').length);
    expect(loaded, 'almeno un font locale deve risultare caricato').toBeGreaterThan(0);
    expect(badResponses, 'nessun woff2 con errore HTTP').toEqual([]);
    expect(failedRequests, 'nessun woff2 con richiesta fallita').toEqual([]);
  });
});
