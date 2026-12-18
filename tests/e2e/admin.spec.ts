import { expect, test } from "@playwright/test";

const ADMIN_TOKEN = "e2e-admin-token-1234567890";

/**
 * Moderazione lato interfaccia: il cliente admin chiama POST /api/admin/session.
 * Questo test copre il flusso reale nel browser (login, elenco, azione), non solo
 * l API: e il percorso in cui un bug del client (metodo GET invece di POST)
 * rendeva impossibile accedere dalla pagina.
 */
test.describe("Amministrazione: accesso e moderazione dall interfaccia", () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });

  test("token errato, accesso valido, elenco segnalazioni e accettazione", async ({ page, request }) => {
    // Una segnalazione reale con IP dedicato, cosi il limite di 6/ora non tocca altri test.
    // Messaggio univoco per esecuzione: il database E2E persiste tra una run e l altra.
    const message = "Verifica moderazione UI " + Date.now() + ": la sala indicata risulta chiusa senza avviso.";
    const created = await request.post("/api/reports", {
      // IP finto casuale dedicato: il DB E2E persiste e il limite di 6 segnalazioni/ora
      // per IP non deve accumularsi tra un esecuzione e l altra.
      headers: { "x-forwarded-for": "198.51.100." + (1 + Math.floor(Math.random() * 250)), "x-device-id": "e2e-admin-ui-device-" + Date.now() },
      data: { venueId: "biblioteca-lettere", message },
    });
    expect(created.status(), "segnalazione di prova creata").toBe(200);

    await page.route((url) => url.hostname.endsWith("openfreemap.org"), (route) => route.abort());
    await page.goto("/#/admin");
    await expect(page.locator(".admin-login")).toBeVisible();
    await expect(page.locator("h1")).toHaveText("Moderazione");

    // 1. Token sbagliato: messaggio di errore, nessuna sessione.
    const password = page.locator("input[type=password]");
    await password.fill("token-sbagliato-1234567890");
    await page.getByRole("button", { name: "Entra" }).click();
    await expect(page.getByRole("alert")).toContainText("Codice di accesso non valido.");
    await expect(page.locator(".admin-login")).toBeVisible();

    // 2. Token corretto: si entra e compare l elenco.
    await password.fill(ADMIN_TOKEN);
    await page.getByRole("button", { name: "Entra" }).click();
    await expect(page.locator(".admin-login")).toBeHidden({ timeout: 8_000 });
    await expect(page.getByRole("button", { name: /Tutte \(/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /In attesa \(/ })).toBeVisible();
    const row = page.locator("tbody tr", { hasText: message });
    await expect(row, "la segnalazione appena creata compare in tabella").toBeVisible();
    await expect(row).toContainText("In attesa");

    // 3. La vista predefinita e «In attesa»: la riga compare li.
    const pendingChip = page.getByRole("button", { name: /In attesa \(/ });
    const allChip = page.getByRole("button", { name: /Tutte \(/ });
    await expect(pendingChip).toHaveAttribute("aria-pressed", "true");
    // 4. Passando a «Tutte» la stessa riga resta visibile anche dopo la moderazione.
    await allChip.click();
    await expect(allChip).toHaveAttribute("aria-pressed", "true");
    const allRow = page.locator("tbody tr", { hasText: message });
    await allRow.getByRole("button", { name: "Accetta" }).click();
    await expect(allRow).toContainText("Accettata", { timeout: 8_000 });
    await expect(allRow.getByRole("button", { name: "Accetta" })).toBeDisabled();

    // 5. Tornando a «In attesa» la segnalazione accettata non compare piu.
    await pendingChip.click();
    await expect(page.locator("tbody tr", { hasText: message })).toHaveCount(0);
    // 6. Anche «Scarta» e disponibile sulle righe in attesa (presenza del controllo).
    await allChip.click();
    await expect(page.locator("tbody tr", { hasText: message }).getByRole("button", { name: "Scarta" })).toBeVisible();

    // 4. La tabella non genera scroll orizzontale nella pagina.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "nessuno scroll orizzontale della pagina").toBeLessThanOrEqual(1);
  });
});
