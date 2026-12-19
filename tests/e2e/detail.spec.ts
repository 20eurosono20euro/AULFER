import { expect, test, type Page } from '@playwright/test';

// Biblioteca di Architettura e una delle sedi con foto: serve per aprire il lightbox.
const PHOTO_VENUE = 'biblioteca-architettura';
const TEXT_VENUE = 'biblioteca-lettere';

// Sede di appoggio per le prove su tab, voto e modulo di segnalazione.
async function openVenue(page: Page, id: string): Promise<void> {
  await page.route((url) => url.hostname.endsWith('openfreemap.org'), (route) => route.abort());
  await page.goto('/#/sede/' + id);
  await expect(page.locator('.detail')).toBeVisible({ timeout: 20_000 });
}

async function openDetail(page: Page): Promise<void> {
  await page.route((url) => url.hostname.endsWith('openfreemap.org'), (route) => route.abort());
  await page.goto('/#/sede/' + PHOTO_VENUE);
  await expect(page.locator('.detail')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.hero-zoom')).toBeVisible();
}

test.describe('Dettaglio sede: foto e lightbox', () => {
  test('la foto si apre in lightbox e Escape chiude solo il lightbox', async ({ page }) => {
    await openDetail(page);
    const detail = page.locator('.detail');
    const lightbox = page.locator('.lightbox');
    await expect(lightbox).toHaveCount(0);

    await page.locator('.hero-zoom').click();
    await expect(lightbox).toBeVisible();
    await expect(lightbox).toHaveAttribute('role', 'dialog');
    await expect(lightbox).toHaveAttribute('aria-modal', 'true');
    const label = await lightbox.getAttribute('aria-label');
    expect(label, 'aria-label del lightbox').toBeTruthy();
    if (!label) throw new Error('lightbox senza aria-label');
    expect(label).toContain('Foto');

    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden();
    await expect(detail).toBeVisible();
    await expect(page.locator('.detail-title')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(detail).toBeHidden();
    await expect(page).toHaveURL(/#\/mappa$/);
  });

  test('il bottone di chiusura del lightbox non chiude il dettaglio', async ({ page }) => {
    await openDetail(page);
    const detail = page.locator('.detail');
    const lightbox = page.locator('.lightbox');
    await page.locator('.hero-zoom').click();
    await expect(lightbox).toBeVisible();

    await page.locator('.lightbox-close').click();
    await expect(lightbox).toBeHidden();
    await expect(detail).toBeVisible();
    await expect(page).toHaveURL(new RegExp(PHOTO_VENUE));
  });
});

test.describe('Dettaglio sede: tab, voto e segnalazione', () => {
  test('i due tab si alternano e il pannello visibile corrisponde al tab attivo', async ({ page }) => {
    await openVenue(page, TEXT_VENUE);
    const infoTab = page.getByRole('tab', { name: 'Informazioni' });
    const ratingTab = page.getByRole('tab', { name: 'Valutazione' });
    await expect(infoTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#rating-title')).toBeHidden();

    await ratingTab.click();
    await expect(ratingTab).toHaveAttribute('aria-selected', 'true');
    await expect(infoTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('#rating-title')).toBeVisible();

    await infoTab.click();
    await expect(infoTab).toHaveAttribute('aria-selected', 'true');
    await expect(ratingTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('#rating-title')).toBeHidden();
  });

  test('lo slider usa passi da mezzo punto e il voto salvato resta dopo il ricaricamento', async ({ page }) => {
    await openVenue(page, TEXT_VENUE);
    const ratingTab = page.getByRole('tab', { name: 'Valutazione' });
    const firstLoad = page.waitForResponse((response) => /\/api\/ratings\//.test(response.url()) && response.request().method() === 'GET');
    await ratingTab.click();
    await firstLoad;

    const slider = page.locator('input[type="range"]');
    await expect(slider).toBeVisible();
    await expect(slider).toHaveAttribute('min', '0');
    await expect(slider).toHaveAttribute('max', '10');
    await expect(slider).toHaveAttribute('step', '0.5');

    await slider.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', '1,5 su 10');

    await page.getByRole('button', { name: 'Invia il voto' }).click();
    await expect(page.getByText('Voto salvato')).toBeVisible({ timeout: 8_000 });

    await page.reload();
    await expect(page.locator('.detail')).toBeVisible({ timeout: 20_000 });
    const secondLoad = page.waitForResponse((response) => /\/api\/ratings\//.test(response.url()) && response.request().method() === 'GET');
    await page.getByRole('tab', { name: 'Valutazione' }).click();
    await secondLoad;
    await expect(page.getByRole('button', { name: 'Aggiorna il tuo voto' }), 'dopo il ricaricamento il voto risulta gia espresso').toBeVisible();
  });

  test('il modulo segnalazione rifiuta testi troppo brevi e conferma quelli validi', async ({ page }) => {
    // IP finto dedicato: il limite di 6 segnalazioni/ora non tocca gli altri test.
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': '203.0.113.' + (10 + Math.floor(Math.random() * 200)) });
    await openVenue(page, TEXT_VENUE);

    // Il modulo e in un sottogruppo richiudibile: prima si apre il gruppo.
    await page.locator('summary', { hasText: 'Segnala un problema' }).click();
    await page.waitForTimeout(180);
    await page.getByRole('button', { name: 'Apri il modulo' }).click();
    const textarea = page.locator('textarea');
    await expect(textarea).toBeVisible();

    await textarea.fill('corto');
    await page.getByRole('button', { name: 'Invia segnalazione' }).click();
    await expect(page.getByText('Scrivi almeno una frase (10 caratteri) per descrivere il problema.')).toBeVisible();

    const message = 'La porta della sala studio il sabato pomeriggio risulta chiusa senza avviso.';
    await textarea.fill(message);
    const sent = page.waitForResponse((response) => response.url().includes('/api/reports') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Invia segnalazione' }).click();
    const sentResponse = await sent;
    expect(sentResponse.status(), 'la segnalazione valida viene accettata').toBe(200);
    await expect(page.getByText('Segnalazione registrata.')).toBeVisible({ timeout: 8_000 });
  });

  test('il link diretto a una sede sopravvive al ricaricamento e torna alla mappa', async ({ page }) => {
    await openVenue(page, TEXT_VENUE);
    await expect(page).toHaveURL(new RegExp('#/sede/' + TEXT_VENUE));

    await page.reload();
    await expect(page.locator('.detail')).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(new RegExp('#/sede/' + TEXT_VENUE));

    await page.getByRole('button', { name: 'Torna alla mappa' }).click();
    await expect(page).toHaveURL(/#\/mappa$/);
    await expect(page.locator('.detail')).toBeHidden();
  });
});
