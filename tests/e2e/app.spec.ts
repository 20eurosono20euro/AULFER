import { expect, test } from "@playwright/test";

test.describe("Mappa e schede", () => {
  test("la mappa carica e mostra le 18 sedi", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && !/Failed to load resource/i.test(message.text())) {
        errors.push(message.text());
      }
    });

    await page.goto("/#/mappa");
    await expect(page).toHaveTitle(/Ferrara Study Map/);
    await expect(page.locator(".card")).toHaveCount(18);
    await expect(page.locator("#map canvas")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".appbar .brand-title")).toHaveText("Ferrara Study Map");
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });

  test("ricerca e filtri riducono l'elenco", async ({ page }) => {
    await page.goto("/#/mappa");
    const cards = page.locator(".card");
    await expect(cards).toHaveCount(18);

    await page.getByPlaceholder("Cerca aula, biblioteca, via…").fill("architettura");
    await expect(cards.first()).toBeVisible();
    const filtered = await cards.count();
    expect(filtered).toBeGreaterThan(0);
    expect(filtered).toBeLessThan(18);
    for (let index = 0; index < filtered; index += 1) {
      await expect(cards.nth(index)).toContainText(/Architettura/i);
    }

    await page.getByPlaceholder("Cerca aula, biblioteca, via…").fill("");
    await expect(cards).toHaveCount(18);
    await page.locator(".chips .chip", { hasText: "Biblioteca" }).click();
    await expect(cards).toHaveCount(7);
    await page.locator(".chips .chip", { hasText: "Tutti" }).click();
    await expect(cards).toHaveCount(18);

    await page.getByPlaceholder("Cerca aula, biblioteca, via…").fill("zzzz");
    await expect(page.locator(".empty")).toBeVisible();
  });

  test("la scheda si apre, mostra orari e si chiude con Escape", async ({ page }) => {
    await page.goto("/#/sede/biblioteca-lettere");
    const detail = page.locator(".detail");
    await expect(detail).toBeVisible();
    await expect(detail).toHaveAttribute("role", "dialog");
    await expect(page.locator("#detail-title")).toHaveText(/Lettere/);
    await expect(detail.locator(".week")).toBeVisible();
    await expect(detail.getByRole("heading", { name: /Orari/i })).toBeVisible();
    await expect(detail.getByRole("link", { name: "Indicazioni stradali" })).toHaveAttribute("href", /geo:|maps/i);

    await page.keyboard.press("Escape");
    await expect(detail).toHaveCount(0);
    await expect(page).toHaveURL(/#\/?mappa$/);
  });

  test("le tre schede principali funzionano", async ({ page }) => {
    await page.goto("/#/mappa");
    const tabs = page.locator(".tabbar .tab");

    await tabs.nth(1).click();
    await expect(page).toHaveURL(/#\/?aperto$/);
    await expect(page.locator(".sheet-head h2")).toContainText(/Aperto adesso/i);
    await expect(page.locator(".sheet-count")).toContainText(/sedi aperte/);
    // Le sedi chiuse mostrano quando riaprono (al posto della distanza):
    // "Apre oggi/domani/lunedì alle …"; le prime della lista sono le più vicine
    // a riaprire. Se in questo momento sono tutte aperte, la lista chiusa non c'è.
    const nextOpen = page.locator(".card .card-next");
    if ((await nextOpen.count()) > 0) {
      await expect(nextOpen.first(), "prossima apertura leggibile nella scheda chiusa").toContainText(/^Apre /);
    }

    await tabs.nth(2).click();
    await expect(page).toHaveURL(/#\/?info$/);
    await expect(page.locator(".info-page")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Ferrara Study Map/i }).first()).toBeVisible();

    await tabs.nth(0).click();
    await expect(page).toHaveURL(/#\/?mappa$/);
    await expect(page.locator(".card")).toHaveCount(18);
  });

  test("un hash sconosciuto torna alla mappa", async ({ page }) => {
    await page.goto("/#/inesistente");
    await expect(page.locator("#map canvas")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".card")).toHaveCount(18);
  });
});
