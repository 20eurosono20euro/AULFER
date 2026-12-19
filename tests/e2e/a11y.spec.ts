import { expect, test, type Page } from '@playwright/test';

const DETAIL_VENUE = 'biblioteca-lettere';
// Sede con foto: serve per verificare il comportamento del focus nel lightbox.
const PHOTO_VENUE = 'biblioteca-architettura';

async function gotoRoute(page: Page, hash: string, ready: string): Promise<void> {
  await page.route((url) => url.hostname.endsWith('openfreemap.org'), (route) => route.abort());
  await page.goto('/#' + hash);
  await expect(page.locator(ready)).toBeVisible({ timeout: 20_000 });
}

interface AccessibleControl {
  tag: string;
  className: string;
  name: string;
}

test.describe('Accessibilita: struttura e nome accessibile', () => {
  test('html dichiara lang it e le pagine informative hanno un solo h1', async ({ page }) => {
    await gotoRoute(page, '/info', '.info-page');
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('it');
    await expect(page.locator('h1')).toHaveCount(1);

    await gotoRoute(page, '/sede/' + DETAIL_VENUE, '.detail');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('#detail-title')).toBeVisible();

    await page.goto('/#/admin');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
  });

  // Risolto nel restyling del 2026-12-18: la vista mappa espone un h1 (solo per
  // screen reader) che non interferisce con l h1 della scheda o della pagina Info.
  test('la vista mappa espone un titolo h1', async ({ page }) => {
    await gotoRoute(page, '/mappa', '.app');
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test('il campo di ricerca e etichettato', async ({ page }) => {
    await gotoRoute(page, '/mappa', '.app');
    const search = page.getByRole('searchbox', {
      name: 'Cerca una sala studio, una biblioteca o un indirizzo',
    });
    await expect(search).toBeVisible();
    await expect(search).toHaveAttribute('type', 'search');
  });

  test('i chip dei filtri espongono aria-pressed', async ({ page }) => {
    await gotoRoute(page, '/mappa', '.app');
    const chips = page.locator('.chips .chip');
    const count = await chips.count();
    expect(count).toBe(5);
    const states = await chips.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('aria-pressed')),
    );
    for (const state of states) {
      expect(state === 'true' || state === 'false', 'aria-pressed presente e valido: ' + String(state)).toBe(true);
    }
    expect(states.filter((state) => state === 'true')).toHaveLength(1);
  });

  test('esattamente una tab indica aria-current page', async ({ page }) => {
    await gotoRoute(page, '/mappa', '.app');
    const tabs = page.locator('.tabbar .tab');
    await expect(tabs).toHaveCount(3);
    const current = await tabs.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('aria-current')),
    );
    expect(current.filter((value) => value === 'page')).toHaveLength(1);
  });

  test('tutte le immagini hanno un attributo alt', async ({ page }) => {
    await gotoRoute(page, '/mappa', '.app');
    const missing = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('img'))
        .filter((image) => !image.hasAttribute('alt'))
        .map((image) => image.getAttribute('src') ?? 'senza src');
    });
    expect(missing, 'immagini prive di alt').toEqual([]);
  });

  test('nessun controllo senza nome accessibile sulle rotte principali', async ({ page }) => {
    const sweep = async (): Promise<AccessibleControl[]> => page.evaluate(() => {
      const selector = 'button, a[href], input, select, textarea, [role="button"], [role="tab"]';
      const nameOf = (element: Element): string => {
        const ariaLabel = element.getAttribute('aria-label');
        if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();
        const labelledBy = element.getAttribute('aria-labelledby');
        if (labelledBy) {
          const parts = labelledBy.split(' ').map((id) => {
            const target = document.getElementById(id);
            return target ? (target.textContent ?? '') : '';
          });
          const joined = parts.join(' ').trim();
          if (joined) return joined;
        }
        const title = element.getAttribute('title');
        if (title && title.trim()) return title.trim();
        if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) {
          if (element.id) {
            const explicit = document.querySelector('label[for=' + JSON.stringify(element.id) + ']');
            if (explicit && (explicit.textContent ?? '').trim()) return (explicit.textContent ?? '').trim();
          }
          const wrapping = element.closest('label');
          if (wrapping && (wrapping.textContent ?? '').trim()) return (wrapping.textContent ?? '').trim();
        }
        const text = (element.textContent ?? '').trim();
        if (text) return text;
        const alt = element.querySelector('img[alt]');
        if (alt) {
          const altText = (alt.getAttribute('alt') ?? '').trim();
          if (altText) return altText;
        }
        return '';
      };
      return Array.from(document.querySelectorAll(selector))
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          const style = window.getComputedStyle(element);
          return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
        })
        .map((element) => ({ element, name: nameOf(element) }))
        .filter((entry) => entry.name === '')
        .map((entry) => ({
          tag: entry.element.tagName.toLowerCase(),
          className: typeof entry.element.className === 'string' ? entry.element.className : '',
          name: entry.name,
        }));
    });

    await gotoRoute(page, '/mappa', '.app');
    expect(await sweep(), 'controlli senza nome sulla mappa').toEqual([]);

    await gotoRoute(page, '/info', '.info-page');
    expect(await sweep(), 'controlli senza nome su /info').toEqual([]);
  });

  test('il dettaglio espone un dialog modale con titolo collegato', async ({ page }) => {
    await gotoRoute(page, '/sede/' + DETAIL_VENUE, '.detail');
    const dialog = page.locator('.detail');
    await expect(dialog).toHaveAttribute('role', 'dialog');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    const labelledBy = await dialog.getAttribute('aria-labelledby');
    expect(labelledBy, 'aria-labelledby presente').toBeTruthy();
    if (!labelledBy) throw new Error('aria-labelledby mancante');
    await expect(page.locator('#' + labelledBy)).toBeVisible();
    await expect(page.locator('#' + labelledBy)).toHaveText(/Dettaglio|sala|biblioteca/i);
  });

  test('il contrasto dei testi secondari rispetta WCAG AA (4.5:1)', async ({ page }) => {
    await gotoRoute(page, '/mappa', '.app');
    const results = await page.evaluate(() => {
      const parseColor = (value: string): [number, number, number, number] => {
        const open = value.indexOf('(');
        const close = value.indexOf(')');
        const raw = value.slice(open + 1, close);
        const parts = raw.split(',').map((part) => Number.parseFloat(part.trim()));
        const r = parts[0] ?? 0;
        const g = parts[1] ?? 0;
        const b = parts[2] ?? 0;
        const a = parts.length > 3 ? parts[3] ?? 1 : 1;
        return [r, g, b, a];
      };
      const channel = (value: number): number => {
        const normalized = value / 255;
        return normalized <= 0.03928 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
      };
      const luminance = (color: [number, number, number]): number =>
        0.2126 * channel(color[0]) + 0.7152 * channel(color[1]) + 0.0722 * channel(color[2]);
      const backgroundOf = (element: Element): [number, number, number] => {
        const layers: Array<[number, number, number, number]> = [];
        let node: Element | null = element;
        while (node) {
          const parsed = parseColor(window.getComputedStyle(node).backgroundColor);
          if (parsed[3] > 0) {
            layers.push(parsed);
            if (parsed[3] >= 1) break;
          }
          node = node.parentElement;
        }
        let base: [number, number, number] = [250, 247, 244];
        for (let index = layers.length - 1; index >= 0; index -= 1) {
          const layer = layers[index];
          if (!layer) continue;
          const alpha = layer[3];
          base = [
            base[0] * (1 - alpha) + layer[0] * alpha,
            base[1] * (1 - alpha) + layer[1] * alpha,
            base[2] * (1 - alpha) + layer[2] * alpha,
          ];
        }
        return base;
      };
      const ratioOf = (element: Element): number => {
        const foreground = parseColor(window.getComputedStyle(element).color);
        const background = backgroundOf(element);
        const light = luminance([foreground[0], foreground[1], foreground[2]]);
        const dark = luminance(background);
        const max = Math.max(light, dark);
        const min = Math.min(light, dark);
        return (max + 0.05) / (min + 0.05);
      };
      const selectors = ['.pill', '.brand-sub', '.card-meta'];
      return selectors.map((selector) => {
        const elements = Array.from(document.querySelectorAll(selector));
        const ratios = elements.map((element) => Number(ratioOf(element).toFixed(2)));
        return { selector, samples: ratios.length, minimum: Math.min(...ratios) };
      });
    });

    for (const result of results) {
      expect(result.samples, 'campioni trovati per ' + result.selector).toBeGreaterThan(0);
      expect(result.minimum, 'contrasto minimo per ' + result.selector).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test.describe('Accessibilita: mappa, tab e focus', () => {
  test('la mappa espone ruolo, etichetta e controlli con nome accessibile', async ({ page }) => {
    await gotoRoute(page, '/mappa', '.app');
    const map = page.locator('#map');
    await expect(map).toHaveAttribute('role', 'application');
    const mapLabel = await map.getAttribute('aria-label');
    expect(mapLabel, 'aria-label della mappa').toBeTruthy();
    expect(mapLabel ?? '').toMatch(/Mappa/);

    const zoom = page.locator('#map .maplibregl-ctrl-group button');
    const zoomCount = await zoom.count();
    expect(zoomCount, 'controlli di zoom MapLibre presenti').toBeGreaterThan(0);
    for (let index = 0; index < zoomCount; index += 1) {
      const name = (await zoom.nth(index).getAttribute('aria-label')) ?? '';
      expect(name.trim().length, 'nome accessibile per il controllo MapLibre ' + index).toBeGreaterThan(0);
    }

    const controls = page.locator('.map-controls button');
    const controlCount = await controls.count();
    expect(controlCount, 'controlli mappa applicativi presenti').toBeGreaterThan(0);
    for (let index = 0; index < controlCount; index += 1) {
      const label = (await controls.nth(index).getAttribute('aria-label')) ?? '';
      const text = (await controls.nth(index).innerText()).trim();
      expect((label + ' ' + text).trim().length, 'nome accessibile per il controllo mappa ' + index).toBeGreaterThan(0);
    }

    // Legenda: il quarto controllo apre un dialogo etichettato con le righe
    // della legenda; Escape lo chiude e riporta il focus sul pulsante.
    const legendButton = page.locator('.map-legend-btn');
    await expect(legendButton, 'pulsante legenda con nome accessibile').toHaveAttribute('aria-label', /Legenda della mappa/i);
    await expect(legendButton, 'la legenda parte chiusa').toHaveAttribute('aria-haspopup', 'dialog');
    await legendButton.click();
    const legend = page.getByRole('dialog', { name: 'Legenda della mappa' });
    await expect(legend, 'dialogo legenda visibile').toBeVisible();
    await expect(legend.locator('.legend-row'), 'righe della legenda (4 stati + 4 elementi mappa)').toHaveCount(8);
    await expect(legend, 'la legenda cita i 5 monumenti 3D').toContainText('Cinque monumenti sono modellati in 3D');
    await expect(legend.getByRole('button', { name: 'Chiudi la legenda' }), 'pulsante di chiusura con nome').toBeVisible();
    await page.keyboard.press('Escape');
    await expect(legend, 'Escape chiude la legenda').toBeHidden();
    await expect(legendButton, 'il focus torna al pulsante legenda').toBeFocused();
  });

  test('la scheda sede espone una tablist con due tab e uno solo selezionato', async ({ page }) => {
    await gotoRoute(page, '/sede/' + DETAIL_VENUE, '.detail');
    const tablist = page.locator('[role="tablist"]');
    await expect(tablist, 'una sola tablist nella scheda').toHaveCount(1);
    const tablistLabel = await tablist.getAttribute('aria-label');
    expect(tablistLabel ?? '', 'etichetta della tablist').toMatch(/Sezioni/);

    const tabs = page.locator('[role="tab"]');
    await expect(tabs, 'due tab nella scheda').toHaveCount(2);
    await expect(page.locator('[role="tab"][aria-selected="true"]'), 'un solo tab selezionato').toHaveCount(1);

    const ratingTab = page.getByRole('tab', { name: 'Valutazione' });
    const infoTab = page.getByRole('tab', { name: 'Informazioni' });
    await ratingTab.click();
    await expect(ratingTab).toHaveAttribute('aria-selected', 'true');
    await expect(infoTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('#rating-title'), 'contenuto del tab Valutazione').toBeVisible();
    await infoTab.click();
    await expect(infoTab).toHaveAttribute('aria-selected', 'true');
    await expect(ratingTab).toHaveAttribute('aria-selected', 'false');
  });

  test('il focus da tastiera resta sempre visibile sulla mappa', async ({ page }) => {
    await gotoRoute(page, '/mappa', '.app');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const seen: string[] = [];
    for (let step = 0; step < 14; step += 1) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active || active === document.body) return null;
        const style = window.getComputedStyle(active);
        const outlineWidth = Number.parseFloat(style.outlineWidth) || 0;
        const hasOutline = style.outlineStyle !== 'none' && outlineWidth > 0;
        const search = active.closest('.search');
        const searchRing = search !== null && window.getComputedStyle(search).boxShadow !== 'none';
        return {
          tag: active.tagName.toLowerCase(),
          className: typeof active.className === 'string' ? active.className : '',
          hasOutline,
          searchRing,
          isCanvas: active.classList.contains('maplibregl-canvas'),
        };
      });
      if (!info) continue;
      const id = info.tag + '.' + info.className.trim().split(/\s+/).join('.');
      if (seen.includes(id)) break;
      seen.push(id);
      // Eccezioni documentate: il canvas MapLibre azzera l'outline per scelta grafica
      // e l'input di ricerca mostra il focus con l'anello di .search:focus-within.
      const documentedException = info.isCanvas || (info.tag === 'input' && info.searchRing);
      if (!documentedException) {
        expect(info.hasOutline || info.searchRing, 'indicatore di focus visibile per ' + id).toBe(true);
      }
    }
    expect(seen.length, 'elementi raggiunti con il tasto Tab').toBeGreaterThan(2);
  });

  // Risolto nel restyling del 2026-12-18: il lightbox e un dialogo modale con
  // focus trap (Tab resta dentro) e ripristino del focus sul pulsante di apertura.
  test('il lightbox sposta il focus al suo interno e lo restituisce alla chiusura', async ({ page }) => {
    await gotoRoute(page, '/sede/' + PHOTO_VENUE, '.detail');
    const trigger = page.locator('.hero-zoom');
    await expect(trigger).toBeVisible();
    await trigger.click();
    const lightbox = page.locator('.lightbox');
    await expect(lightbox).toBeVisible();

    const focusInside = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      return active !== null && active.closest('.lightbox') !== null;
    });
    expect(focusInside, 'il focus deve entrare nel lightbox').toBe(true);

    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press('Tab');
      const trapped = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        return active !== null && active.closest('.lightbox') !== null;
      });
      expect(trapped, 'il focus deve restare intrappolato nel lightbox').toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden();
    const restored = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      return active !== null && active.classList.contains('hero-zoom');
    });
    expect(restored, 'il focus deve tornare al bottone che ha aperto il lightbox').toBe(true);
  });
});
