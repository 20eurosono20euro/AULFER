import { test, expect, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Revisione 13 — hardening pre-pubblicazione (da audit indipendenti):
 * - ricerca tollerante (accenti, categorie, "aula/sala/studio") e filtri
 *   coerenti tra la tab "Mappa" e la tab "Aperto" (prima i chip erano inerti
 *   su "Aperto" e restavano attivi al ritorno su "Mappa");
 * - testi di privacy e accessibilita coerenti con il trattamento reale
 *   (Cloudflare/Turnstile ricevono l'IP in chiaro; il DB solo hash; cookie
 *   tecnico admin; titolare/contatti; niente "pulsante dell'attribuzione");
 * - nessun testo interno ("prompt") visibile nelle schede POI;
 * - miniature 160 px per le schede (slot 62 px) al posto delle 640 px.
 */

const ORIGIN = () => String(test.info().project.use.baseURL ?? "http://127.0.0.1:8791");

async function openMap(page: Page): Promise<void> {
  await page.goto(ORIGIN() + "/#/mappa");
  await expect(page.locator(".card").first()).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
}

test.describe("Hardening pre-pubblicazione: ricerca, filtri e copy", () => {
  test("ricerca tollerante e filtri coerenti tra Mappa e Aperto", async ({ page }) => {
    await openMap(page);
    // Punti salienti sulla mappa (revisione 14): niente Lidl, ci sono i 5
    // monumenti (di cui 3 nuovi: Diamanti, Ragione, Municipale) + la stazione.
    await page.waitForFunction(() => Boolean(window.__fsmMap?.getSource?.("pois")), undefined, { timeout: 20_000 });
    const poiNames = await page.evaluate(() => {
      const m = window.__fsmMap!;
      // serialize().data e la GeoJSON sorgente dei punti salienti (indipendente
      // dalle tessere caricate): elenca esattamente i POI dell'app.
      const source = m.getSource("pois") as unknown as { serialize?: () => { data?: { features?: Array<{ properties?: { name?: string } }> } } };
      const data = source?.serialize?.().data;
      return Array.from(new Set((data?.features ?? []).map((f) => f.properties?.name ?? ""))).sort();
    });
    expect(poiNames, "punti salienti sulla mappa").toEqual([
      "Castello Estense",
      "Duomo di Ferrara",
      "Palazzo Municipale",
      "Palazzo dei Diamanti",
      "Palazzo della Ragione",
      "Stazione ferroviaria di Ferrara",
    ]);
    expect(poiNames.join(" | "), "nessun Lidl tra i punti salienti").not.toMatch(/lidl/i);
    const cards = page.locator(".card");
    const titles = () => page.locator(".card .card-title").allTextContents();
    const search = page.locator(".search input");

    // Ricerca senza accenti e per categoria: "universita" trova l ente, "aula"
    // e "sala" sono sinonimi di sale studio (placeholder), "biblioteca" e
    // "dipartimento" trovano anche sedi il cui nome non usa quella parola.
    await search.fill("universita");
    await expect.poll(() => cards.count()).toBe(18);
    await search.fill("aula");
    await expect.poll(() => cards.count()).toBe(18);
    await search.fill("sala");
    await expect.poll(() => cards.count()).toBe(18);
    await search.fill("biblioteca");
    await expect.poll(() => cards.count()).toBe(7);
    expect((await titles()).every((t) => t.includes("Biblioteca")), "solo biblioteche").toBe(true);
    await search.fill("dipartimento");
    await expect.poll(() => cards.count()).toBe(9);
    await search.fill("via");
    await expect.poll(() => cards.count()).toBe(15);
    await search.fill("giurisprudenza");
    await expect.poll(() => cards.count()).toBe(2);
    await search.fill("castello");
    await expect.poll(() => cards.count()).toBe(0);
    await expect(page.locator(".empty, .empty-state").first()).toContainText("Nessun risultato");

    // Torna all elenco completo.
    await page.locator(".search-clear").click();
    await expect.poll(() => cards.count()).toBe(18);

    // Tab "Aperto": il chip "Aperto ora" non serve (la tab e gia solo-aperti);
    // gli altri chip filtrano davvero e restano coerenti tornando su "Mappa".
    await page.locator(".tabbar .tab").filter({ hasText: "Aperto" }).click();
    await expect(page.locator(".chips .chip")).toHaveCount(4);
    await expect(page.locator(".chips .chip").filter({ hasText: "Aperto ora" })).toHaveCount(0);
    const bibChip = page.locator(".chips .chip").filter({ hasText: "Biblioteca" });
    await bibChip.click();
    await expect(bibChip).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => cards.count()).toBe(7);
    expect((await titles()).every((t) => t.includes("Biblioteca")), "su Aperto il chip Biblioteca filtra").toBe(true);

    await page.locator(".tabbar .tab").filter({ hasText: "Mappa" }).click();
    await expect.poll(() => cards.count()).toBe(7);
    expect((await titles()).every((t) => t.includes("Biblioteca")), "il filtro resta coerente su Mappa").toBe(true);
    await expect(page.locator(".chips .chip").filter({ hasText: "Biblioteca" })).toHaveAttribute("aria-pressed", "true");

    // "Tutti" azzera il filtro; "Aperto ora" e un toggle che non rompe l elenco.
    await page.locator(".chips .chip").filter({ hasText: "Tutti" }).click();
    await expect.poll(() => cards.count()).toBe(18);
    const openChip = page.locator(".chips .chip").filter({ hasText: "Aperto ora" });
    await openChip.click();
    await expect(openChip).toHaveAttribute("aria-pressed", "true");
    const openCount = await cards.count();
    expect(openCount, "con Aperto ora l elenco e un sottoinsieme").toBeLessThanOrEqual(18);
    await openChip.click();
    await expect(openChip).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => cards.count()).toBe(18);
  });

  test("privacy, accessibilita e copy coerenti con il trattamento reale", async ({ page }) => {
    // ---- Info: privacy e accessibilita ----
    await page.goto(ORIGIN() + "/#/info");
    await expect(page.locator(".info-card").first()).toBeVisible({ timeout: 20_000 });
    // I contenuti non essenziali sono in sottogruppi richiudibili: per leggere
    // tutto il testo si aprono i gruppi (come farebbe chi cerca una risposta).
    await page.locator(".info-card").evaluateAll((elements) => elements.forEach((element) => { (element as HTMLDetailsElement).open = true; }));
    await page.waitForTimeout(220);
    const info = (await page.locator("body").innerText()).toLowerCase();
    expect(info, "niente affermazioni false sull IP pseudonimizzato").not.toContain("pseudonimizzata");
    expect(info, "Cloudflare/Turnstile ricevono l IP in chiaro").toContain("indirizzo ip in chiaro");
    expect(info, "il DB conserva solo hash").toContain("solo hash con sale");
    expect(info, "retention segnalazioni").toContain("180 giorni");
    expect(info, "hash IP 24 ore").toContain("24 ore");
    expect(info, "cookie tecnico admin dichiarato").toContain("fsm_admin");
    expect(info, "titolare/contatti").toContain("titolare del trattamento");
    expect(info, "contatto reale via GitHub").toContain("github.com/20eurosono20euro/aulfer");
    expect(info, "niente pulsante dell attribuzione (non esiste piu)").not.toContain("pulsante dell");
    expect(info, "accessibilita: link credito inline esenti").toContain("wcag 2.5.8");
    expect(info, "fonti cartografiche complete").toContain("openmaptiles");
    expect(info, "fonti cartografiche complete").toContain("openfreemap");
    expect(await page.locator('.info-card a[href="https://openmaptiles.org/"]').count(), "link OpenMapTiles in Info").toBeGreaterThanOrEqual(1);
    expect(await page.locator('.info-card a[href="https://openfreemap.org/"]').count(), "link OpenFreeMap in Info").toBeGreaterThanOrEqual(1);
    expect(await page.locator('.info-card a[href="https://www.openstreetmap.org/copyright"]').count(), "link OpenStreetMap in Info").toBeGreaterThanOrEqual(1);
    expect(await page.locator('.info-card a[href="https://github.com/20eurosono20euro/AULFER/issues"]').count(), "link contatto privacy").toBeGreaterThanOrEqual(1);

    // ---- Dettaglio: testo del voto coerente (anonimo, hash, 24 ore) ----
    await page.goto(ORIGIN() + "/#/sede/biblioteca-lettere");
    await expect(page.locator(".detail")).toBeVisible({ timeout: 20_000 });
    const tabs = page.locator('[role="tab"]');
    await expect(tabs).toHaveCount(2);
    await tabs.nth(1).click();
    await page.waitForTimeout(400);
    const detail = (await page.locator("body").innerText()).toLowerCase();
    expect(detail, "niente frase falsa sugli IP").not.toContain("non raccogliamo indirizzi ip");
    expect(detail, "voto anonimo dichiarato").toContain("anonimo");
    expect(detail, "hash tecnico del dispositivo").toContain("hash tecnico");
    expect(detail, "hash IP temporaneo 24 ore").toContain("24 ore");

    // ---- Dati: nessun testo interno, miniature 160 px esistenti ----
    const root = process.cwd();
    const raw = readFileSync(join(root, "data/venues.json"), "utf8");
    expect(raw, "nessun riferimento al prompt nei dati").not.toMatch(/prompt/i);
    expect(raw, "Lidl rimosso dai punti salienti").not.toMatch(/lidl/i);
    const data = JSON.parse(raw) as {
      venues: Array<{ photo: { thumb: string } | null }>;
      pois: Array<{ id: string; name: string; subtype: string; address: string; note: string; geo: { lat: number; lng: number }; photo: { thumb: string } | null }>;
    };
    expect(data.pois.map((p) => p.id), "punti salienti: 5 monumenti + stazione").toEqual([
      "duomo",
      "castello-estense",
      "palazzo-diamanti",
      "palazzo-della-ragione",
      "palazzo-municipale",
      "stazione",
    ]);
    for (const poi of data.pois) {
      expect(poi.subtype, "sottotipo di " + poi.id).toMatch(/^(monumento|trasporti)$/);
      expect(poi.note.length, "nota utile per " + poi.id).toBeGreaterThan(40);
      expect(poi.address, "indirizzo di " + poi.id).toMatch(/Ferrara/);
      expect(poi.geo.lat, "lat " + poi.id).toBeGreaterThan(44.83);
      expect(poi.geo.lat).toBeLessThan(44.848);
      expect(poi.geo.lng, "lng " + poi.id).toBeGreaterThan(11.6);
      expect(poi.geo.lng).toBeLessThan(11.63);
    }
    // I tre palazzi nuovi usano le coordinate del footprint OSM dei modelli 3D.
    const marksRaw = JSON.parse(readFileSync(join(root, "data/landmarks.json"), "utf8")) as { landmarks: Array<{ id: string; origin: [number, number] }> };
    for (const id of ["palazzo-diamanti", "palazzo-della-ragione", "palazzo-municipale"]) {
      const poi = data.pois.find((p) => p.id === id)!;
      const origin = marksRaw.landmarks.find((l) => l.id === id)!.origin;
      expect([poi.geo.lat, poi.geo.lng], "coordinate " + id + " = origin del modello 3D").toEqual([origin[0], origin[1]]);
    }
    expect(data.pois.filter((p) => p.photo !== null).length, "foto dei POI: Duomo, Castello, Stazione").toBe(3);
    const photos = [...data.venues, ...data.pois].map((item) => item.photo).filter((photo): photo is { thumb: string } => Boolean(photo));
    expect(photos.length, "foto con miniatura").toBeGreaterThanOrEqual(12);
    for (const photo of photos) {
      expect(photo.thumb, "miniatura 160 px: " + photo.thumb).toMatch(/-160\.webp$/);
      expect(existsSync(join(root, "public", photo.thumb)), "file miniatura presente: " + photo.thumb).toBe(true);
    }
  });
});
