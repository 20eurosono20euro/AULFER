import { expect, test, type Page } from "@playwright/test";

/**
 * Layout adattivo e mappa 3D (restyling 18/12/2026, revisione MASTER).
 *
 * Due modalita, decise dallo spazio disponibile e non dal modello di telefono:
 *  - "overlay": telefono in verticale / finestre strette. Mappa a tutto schermo,
 *    intestazione in alto, foglio sopra la barra di navigazione.
 *  - "side": tablet, desktop e telefoni in orizzontale (min-width 760 px oppure
 *    orientamento orizzontale con altezza <= 620 px). Pannello a sinistra,
 *    mappa a destra, tab in fondo al pannello.
 * In entrambe le modalita controlli, zoom, attribuzione, ricerca, filtri e schede
 * restano visibili e non si sovrappongono. Ogni bersaglio e >= 44x44 px.
 */
const MATRIX: Array<{ width: number; height: number }> = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 430, height: 932 },
  { width: 568, height: 320 },
  { width: 667, height: 375 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 834, height: 1194 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
];

const APP_TAP_MIN = 44;

function isSide(width: number, height: number): boolean {
  return width >= 760 || (width > height && height <= 620);
}

function isShortLandscape(width: number, height: number): boolean {
  return width > height && height <= 620;
}

function expectedSnap(_height: number): "peek" | "half" {
  // In overlay il foglio parte sempre da peek: la mappa resta protagonista
  // (a 390x844: 320 px di mappa visibile). Si allarga con il chip o la maniglia.
  return "peek";
}

async function openMap(page: Page): Promise<void> {
  await page.route((url) => url.hostname.endsWith("openfreemap.org"), (route) => route.abort());
  await page.goto("/#/mappa");
  await expect(page.locator(".app")).toBeVisible();
  await expect(page.locator(".card").first()).toBeVisible({ timeout: 20_000 });
  // Attende i font locali: le misure di altezza delle schede non devono
  // dipendere dal fallback (su CI il primo paint puo usare un font di sistema).
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
}

async function boxes(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom, position: style.position, display: style.display, computedWidth: parseFloat(style.width) || 0, computedHeight: parseFloat(style.height) || 0 };
    };
    const overlap = (a: { x: number; y: number; right: number; bottom: number } | null, b: { x: number; y: number; right: number; bottom: number } | null) => !!a && !!b && a.x < b.right - 0.5 && b.x < a.right - 0.5 && a.y < b.bottom - 0.5 && b.y < a.bottom - 0.5;
    const b = {
      app: box(".app"), panel: box(".panel"), mapPane: box(".map-pane"), header: box(".appbar"), sheet: box(".sheet"), sheetGrip: box(".sheet-grip"),
      tabbar: box(".tabbar"), controls: box(".map-controls"), zoom: box("#map .maplibregl-ctrl-zoom-in"), attrib: box(".map-credit"),
      status: box(".map-status"), search: box(".search"), brand: box(".brand-title"), brandSub: box(".brand-sub"), title: box(".sheet-head h2"), toggle: box(".sheet-toggle"),
    };
    // Prima scheda: deve essere visibile per intero nel foglio.
    const bodyEl = document.querySelector(".sheet-body");
    const cardEl = document.querySelector(".card");
    let firstCard: { h: number; visible: number; full: boolean } | null = null;
    if (bodyEl && cardEl) {
      const bb = bodyEl.getBoundingClientRect();
      const cc = cardEl.getBoundingClientRect();
      const visible = Math.max(0, Math.min(cc.bottom, bb.bottom) - Math.max(cc.y, bb.y));
      firstCard = { h: cc.height, visible, full: visible >= cc.height - 1.5 };
    }
    // Nessun titolo di scheda deve invadere una pillola o uscire dal corpo.
    const cardIssues: string[] = [];
    for (const card of Array.from(document.querySelectorAll(".card"))) {
      const title = card.querySelector(".card-title");
      const pill = card.querySelector(".pill");
      const body = card.querySelector(".card-body");
      if (!title || !pill || !body) continue;
      const tr = title.getBoundingClientRect(); const pr = pill.getBoundingClientRect(); const br = body.getBoundingClientRect();
      if (tr.x < pr.right - 0.5 && pr.x < tr.right - 0.5 && tr.y < pr.bottom - 0.5 && pr.y < tr.bottom - 0.5) cardIssues.push("titolo/pillola: " + (title.textContent ?? "").slice(0, 28));
      if (tr.right > br.right + 1) cardIssues.push("titolo fuori corpo: " + (title.textContent ?? "").slice(0, 28));
      if (title.scrollWidth > title.clientWidth + 1) cardIssues.push("titolo tagliato: " + (title.textContent ?? "").slice(0, 28));
    }
    // Chip dei filtri: quali sono interamente visibili nella riga (che puo
    // scorrere e, in colonna, e ritagliata dal pannello).
    const chipRow = document.querySelector(".chips");
    const clip = chipRow ? chipRow.getBoundingClientRect() : { left: 0, right: window.innerWidth };
    const chips = Array.from(document.querySelectorAll(".chips .chip")).map((el) => {
      const r = el.getBoundingClientRect();
      return { text: (el.textContent ?? "").trim(), w: r.width, visibleW: Math.max(0, Math.min(r.right, clip.right) - Math.max(r.x, clip.left)) };
    });
    const chipScroll = chipRow ? { left: chipRow.scrollLeft, max: chipRow.scrollWidth - chipRow.clientWidth } : null;
    // Bersagli dei controlli mappa.
    const tap = (selector: string) => { const el = document.querySelector(selector); if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; };
    return {
      b, chips, chipScroll, firstCard, cardIssues,
      tap: { zoom: tap("#map .maplibregl-ctrl-zoom-in"), zoomOut: tap("#map .maplibregl-ctrl-zoom-out"), map3d: tap(".map-3d-btn"), locate: tap(".map-controls .icon-btn"), fit: tap(".map-fit-btn"), legend: tap(".map-legend-btn") },
      overlaps: {
        controlsHeader: overlap(b.controls, b.header), controlsSheet: overlap(b.controls, b.sheet), controlsZoom: overlap(b.controls, b.zoom),
        zoomHeader: overlap(b.zoom, b.header), zoomSheet: overlap(b.zoom, b.sheet),
        attribSheet: overlap(b.attrib, b.sheet), attribControls: overlap(b.attrib, b.controls), attribZoom: overlap(b.attrib, b.zoom), attribHeader: overlap(b.attrib, b.header), attribTabbar: overlap(b.attrib, b.tabbar),
        statusSheet: overlap(b.status, b.sheet), statusControls: overlap(b.status, b.controls), statusAttrib: overlap(b.status, b.attrib),
        sheetTabbar: overlap(b.sheet, b.tabbar), sheetHeader: overlap(b.sheet, b.header), searchSheet: overlap(b.search, b.sheet),
      },
      snap: document.querySelector(".app")?.getAttribute("data-snap"),
      innerWidth: window.innerWidth, innerHeight: window.innerHeight,
      overflow: { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, body: document.body.scrollWidth - document.body.clientWidth },
      clipped: Array.from(document.querySelectorAll(".brand-title, .tab, .brand-sub, .sheet-head h2")).filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => (el.textContent ?? "").trim()),
    };
  });
}

async function hitTest(page: Page, selector: string, closestSelector: string) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error("Nessun bounding box per " + selector);
  return page.evaluate(({ point, closest }: { point: { x: number; y: number }; closest: string }) => {
    const el = document.elementFromPoint(point.x, point.y);
    if (!el) return { hit: false, closest: false, tag: "nessun elemento" };
    return { hit: true, closest: el.closest(closest) !== null, tag: el.tagName.toLowerCase() };
  }, { point: { x: box.x + box.width / 2, y: box.y + box.height / 2 }, closest: closestSelector });
}

for (const viewport of MATRIX) {
  const size = viewport.width + "x" + viewport.height;
  const side = isSide(viewport.width, viewport.height);
  const shortLandscape = isShortLandscape(viewport.width, viewport.height);
  // Filtri: vanno a capo (tutti visibili) tranne che in orizzontale compatto e a <= 359 px,
  // dove restano in una riga con scorrimento, sfumatura, rotella e focus da tastiera.

  test.describe("viewport " + size, () => {
    test.use({ viewport: viewport, reducedMotion: "reduce" });

    test("nessuno scroll orizzontale, nessun testo troncato (" + size + ")", async ({ page }) => {
      await openMap(page);
      const m = await boxes(page);
      expect(m.innerWidth, "larghezza viewport applicata").toBe(viewport.width);
      expect(m.overflow.doc, "html.scrollWidth supera clientWidth").toBeLessThanOrEqual(1);
      expect(m.overflow.body, "body.scrollWidth supera clientWidth").toBeLessThanOrEqual(1);
      expect(m.clipped, "testi troncati").toEqual([]);
      expect(m.cardIssues, "titoli delle schede fuori posto").toEqual([]);
    });

    test("layout adattivo, controlli, filtri e schede (" + size + ")", async ({ page }) => {
      await openMap(page);
      const m = await boxes(page);
      const b = m.b;
      expect(b.app, ".app presente").not.toBeNull();
      expect(await page.locator("#map canvas").first().isVisible(), "canvas mappa visibile").toBe(true);
      expect(m.cardIssues, "titoli delle schede fuori posto").toEqual([]);

      // Tap target dell app (WCAG 2.5.5: 44x44).
      const targets = await page.evaluate(() => {
        const nodes = Array.from(document.querySelectorAll(".tab, .chip, .icon-btn, .sheet-grip"));
        return nodes.map((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return { w: r.width, h: r.height, cw: parseFloat(s.width) || 0, ch: parseFloat(s.height) || 0, text: (el.textContent ?? "").trim().slice(0, 24), hidden: r.width === 0 || r.height === 0, icon: el.classList.contains("icon-btn") }; });
      });
      const rendered = targets.filter((t) => !t.hidden);
      expect(rendered.length, "tap target renderizzati").toBeGreaterThan(2);
      for (const t of rendered) {
        expect(t.w, "larghezza tap target: " + t.text).toBeGreaterThanOrEqual(APP_TAP_MIN - 0.51);
        expect(t.h, "altezza tap target: " + t.text).toBeGreaterThanOrEqual(APP_TAP_MIN - 0.51);
      }
      for (const t of targets.filter((item) => item.icon)) {
        expect(t.cw, "icon-btn larghezza calcolata").toBeGreaterThanOrEqual(APP_TAP_MIN - 0.51);
        expect(t.ch, "icon-btn altezza calcolata").toBeGreaterThanOrEqual(APP_TAP_MIN - 0.51);
      }

      // Zoom e pulsante 3D: tutti >= 44 px (nessuna eccezione). Il credito dati
      // e una riga statica con link inline (niente cerchio "i" da aprire),
      // quindi non e un bersaglio da 44 px (WCAG 2.5.8: link inline esenti).
      // Quando la mappa e pronta c e; con tessere bloccate il credito e nell avviso.
      const creditPresent = (m.b.attrib?.w ?? 0) > 40;
      for (const [name, tap] of Object.entries(m.tap)) {
        if (!tap) throw new Error("controllo mappa mancante: " + name);
        expect(tap.w, name + " larghezza >= 44").toBeGreaterThanOrEqual(APP_TAP_MIN);
        expect(tap.h, name + " altezza >= 44").toBeGreaterThanOrEqual(APP_TAP_MIN);
      }
      if (!creditPresent) await expect(page.locator(".map-status-credit")).toContainText("OpenStreetMap");

      // Ricerca: area di tocco >= 44 e font >= 16 px (niente zoom automatico iOS).
      const search = await page.evaluate(() => {
        const label = document.querySelector(".search");
        const input = document.querySelector(".search input");
        if (!(label instanceof HTMLElement) || !(input instanceof HTMLInputElement)) return null;
        const r = label.getBoundingClientRect();
        return { w: r.width, h: r.height, font: parseFloat(getComputedStyle(input).fontSize) };
      });
      expect(search, "campo di ricerca presente").not.toBeNull();
      if (search) {
        expect(search.h, "altezza area di tocco ricerca").toBeGreaterThanOrEqual(APP_TAP_MIN);
        expect(search.w, "larghezza ricerca").toBeGreaterThanOrEqual(APP_TAP_MIN);
        expect(search.font, "font-size ricerca >= 16px").toBeGreaterThanOrEqual(16);
      }

      // In nessun caso i controlli coprono intestazione, foglio o attribuzione.
      const badOverlap = Object.entries(m.overlaps).filter(([, v]) => v).map(([k]) => k);
      expect(badOverlap, "sovrapposizioni tra elementi della mappa").toEqual([]);

      // Prima scheda interamente visibile nel foglio (a ogni viewport).
      expect(m.firstCard, "prima scheda presente").not.toBeNull();
      if (m.firstCard) {
        expect(m.firstCard.full, "prima scheda intera: " + Math.round(m.firstCard.visible) + "/" + Math.round(m.firstCard.h) + " px").toBe(true);
      }

      // Chip dei filtri (design v3): una sola riga scorrevole a ogni larghezza.
      // "Tutti" e "Aperto ora" restano sempre interamente visibili; le categorie
      // oltre il bordo si raggiungono scorrendo la riga.
      const chipText = m.chips.map((c) => c.text).join(" | ");
      expect(chipText, "cinque filtri").toContain("Aperto ora");
      const fully = (label: string) => { const c = m.chips.find((item) => item.text === label); return !!c && c.visibleW >= c.w - 1; };
      expect(fully("Tutti"), "chip Tutti visibile").toBe(true);
      expect(fully("Aperto ora"), "chip Aperto ora visibile a ogni viewport").toBe(true);
      const hiddenChips = m.chips.filter((c) => c.visibleW < c.w - 1).map((c) => c.text);
      if (hiddenChips.length > 0) {
        expect(m.chipScroll, "riga filtri scorrevole").not.toBeNull();
        if (m.chipScroll) expect(m.chipScroll.max, "la riga filtri ha contenuto oltre il bordo").toBeGreaterThan(0);
      } else if (m.chipScroll) {
        expect(m.chipScroll.max, "senza chip nascosti la riga non scorre").toBeLessThanOrEqual(0);
      }

      // Il credito dati non deve mai sovrapporsi a controlli, zoom, intestazione,
      // foglio o tabbar (in overlay sta sopra il foglio; in colonna in basso a destra).
      expect(m.overlaps.attribSheet, "credito non coperto dal foglio").toBe(false);
      expect(m.overlaps.attribControls, "credito non copre i controlli").toBe(false);
      expect(m.overlaps.attribZoom, "credito non copre lo zoom").toBe(false);
      expect(m.overlaps.attribHeader, "credito non copre l intestazione").toBe(false);
      expect(m.overlaps.attribTabbar, "credito non copre la tabbar").toBe(false);

      if (side) {
        // ----- Layout a colonna -----
        expect(b.sheet?.position, "foglio statico nel layout a colonna").toBe("relative");
        expect(b.tabbar?.position, "tabbar statica nel layout a colonna").toBe("relative");
        await expect(page.locator(".sheet-grip")).toBeHidden();
        await expect(page.locator(".sheet-toggle"), "nessun Espandi inutile in colonna").toBeHidden();
        await expect(page.locator(".tabbar")).toBeVisible();
        await expect(page.locator(".map-controls")).toBeVisible();
        const panel = b.panel; const pane = b.mapPane; const tabbar = b.tabbar; const header = b.header;
        if (!panel || !pane || !tabbar || !header || !b.controls || !b.zoom) throw new Error("box mancanti");
        expect(panel.x, "pannello ancorato a sinistra").toBeLessThanOrEqual(1);
        expect(panel.w, "larghezza pannello tra 260 e 470 px").toBeGreaterThanOrEqual(260);
        expect(panel.w, "larghezza pannello tra 260 e 470 px").toBeLessThanOrEqual(470);
        expect(Math.abs(pane.x - panel.right), "mappa adiacente al pannello").toBeLessThanOrEqual(2);
        expect(Math.abs(pane.right - viewport.width), "mappa fino al bordo destro").toBeLessThanOrEqual(2);
        expect(Math.abs(pane.h - viewport.height), "mappa a tutta altezza").toBeLessThanOrEqual(2);
        expect(header.x, "intestazione dentro il pannello").toBeGreaterThanOrEqual(-1);
        expect(header.right, "intestazione dentro il pannello").toBeLessThanOrEqual(panel.right + 1);
        expect(Math.abs(tabbar.bottom - viewport.height), "tab in fondo al pannello").toBeLessThanOrEqual(2);
        expect(tabbar.w, "tab larghe quanto il pannello").toBeLessThanOrEqual(panel.w + 1);
        expect(b.sheet?.y, "foglio sotto l intestazione").toBeGreaterThanOrEqual(header.bottom - 2);
        expect(b.controls.x, "controlli dentro la mappa, in basso a sinistra").toBeGreaterThanOrEqual(panel.right - 1);
        expect(b.controls.x, "controlli non addosso al bordo").toBeLessThanOrEqual(panel.right + 30);
        expect(b.controls.y, "controlli nella parte bassa della mappa").toBeGreaterThan(viewport.height * 0.35);
        expect(b.controls.bottom, "controlli ancorati in basso").toBeGreaterThan(viewport.height - 40);
        expect(b.controls.w, "controlli in colonna (3D con etichetta)").toBeLessThanOrEqual(80);
        expect(b.zoom.x, "zoom in alto a destra nella mappa").toBeGreaterThan(panel.right + (pane.w / 2));
        expect(b.zoom.y, "zoom in alto nella mappa").toBeLessThan(100);
        if (creditPresent && b.attrib) {
          expect(b.attrib.right, "credito dati ancorato a destra").toBeGreaterThan(viewport.width - 30);
          expect(b.attrib.x, "credito dati dentro la mappa").toBeGreaterThan(panel.right + 10);
          expect(b.attrib.y, "credito dati in basso nella mappa").toBeGreaterThan(viewport.height * 0.6);
          expect(b.attrib.bottom, "credito dati sopra il bordo inferiore").toBeLessThanOrEqual(viewport.height + 1);
        }
        if (shortLandscape) {
          // In un telefono in orizzontale il marchio lascia il posto a ricerca e filtri.
          expect(b.header?.h, "intestazione compatta in orizzontale").toBeLessThanOrEqual(120);
          await expect(page.locator(".brand-title")).toBeHidden();
        } else {
          await expect(page.locator(".brand-title")).toBeVisible();
        }
      } else {
        // ----- Layout a sovrapposizione -----
        const expectSnap = expectedSnap(viewport.height);
        expect(m.snap, "snap iniziale adatto all altezza").toBe(expectSnap);
        expect(b.tabbar?.position, "tabbar sovrapposta in basso").toBe("absolute");
        expect(b.sheet?.position, "foglio sovrapposto alla mappa").toBe("absolute");
        const tabbar = b.tabbar; const sheet = b.sheet; const header = b.header; const controls = b.controls; const zoom = b.zoom; const attrib = b.attrib;
        if (!tabbar || !sheet || !header || !controls || !zoom) throw new Error("box mancanti");
        expect(Math.abs(tabbar.bottom - viewport.height), "tabbar in fondo alla viewport").toBeLessThanOrEqual(2);
        expect(Math.abs(sheet.bottom - tabbar.y), "foglio appoggiato sopra la tabbar").toBeLessThanOrEqual(2);
        expect(sheet.y, "foglio sotto l intestazione").toBeGreaterThanOrEqual(header.bottom - 2);
        expect(sheet.y - header.bottom, "striscia di mappa visibile sotto l intestazione").toBeGreaterThanOrEqual(100);
        expect(controls.x, "controlli in alto a sinistra").toBeLessThanOrEqual(16);
        expect(Math.abs(controls.y - (header.bottom + 10)), "controlli subito sotto l intestazione").toBeLessThanOrEqual(3);
        expect(controls.bottom, "controlli sopra il foglio").toBeLessThanOrEqual(sheet.y - 10);
        expect(Math.abs(zoom.y - controls.y), "zoom allineato ai controlli").toBeLessThanOrEqual(3);
        expect(zoom.x, "zoom in alto a destra").toBeGreaterThan(viewport.width / 2);
        expect(zoom.right, "zoom a filo del bordo destro").toBeLessThanOrEqual(viewport.width - 8);
        if (attrib && creditPresent) expect(attrib.bottom, "credito dati sopra il foglio").toBeLessThanOrEqual(sheet.y - 4);
        // Ricerca e controlli realmente raggiungibili (non coperti da altri strati).
        const searchHit = await hitTest(page, ".search input", ".search");
        expect(searchHit.closest, "il centro della ricerca colpisce un campo di ricerca").toBe(true);
        const controlsHit = await hitTest(page, ".map-controls .icon-btn", ".map-controls");
        expect(controlsHit.closest, "il centro dei controlli mappa colpisce un controllo").toBe(true);
      }

      // Zoom cliccabile al centro (non coperto da pannello o foglio) e link del
      // credito raggiungibili: il centro del primo link colpisce un <a>.
      const zoomHit = await hitTest(page, "#map .maplibregl-ctrl-zoom-in", ".maplibregl-ctrl-group");
      expect(zoomHit.closest, "lo zoom di MapLibre e cliccabile").toBe(true);
      if (creditPresent) {
        const creditHit = await hitTest(page, ".map-credit a", "a");
        expect(creditHit.closest, "i link del credito sono raggiungibili").toBe(true);
      }
    });
  });
}

test.describe("filtri e ricerca", () => {
  test.use({ viewport: { width: 320, height: 568 }, reducedMotion: "reduce" });

  test("a 320 px i filtri scorrono con rotella e tastiera, e il pulsante di cancellazione e 44x44", async ({ page }) => {
    await openMap(page);
    const row = page.locator(".chips");
    const before = await page.evaluate(() => { const c = document.querySelector(".chips"); return c ? { left: c.scrollLeft, max: c.scrollWidth - c.clientWidth } : null; });
    expect(before, "riga filtri presente").not.toBeNull();
    if (before) expect(before.max, "contenuto scorrevole a 320 px").toBeGreaterThan(0);
    await row.hover();
    await page.mouse.wheel(0, 160);
    await page.waitForTimeout(200);
    const after = await page.evaluate(() => { const c = document.querySelector(".chips"); return c ? { left: c.scrollLeft } : null; });
    expect(after && after.left, "la rotella scorre la riga dei filtri").toBeGreaterThan(50);
    // Tastiera: tabulando si raggiungono anche i filtri fuori vista e la riga scorre.
    const deptChip = page.locator(".chips .chip", { hasText: "Dipartimento" });
    await deptChip.focus();
    await expect(deptChip).toBeFocused();
    const focused = await page.evaluate(() => { const el = document.activeElement; if (!el) return null; const r = el.getBoundingClientRect(); return { text: (el.textContent ?? "").trim(), left: r.left, right: r.right, vw: window.innerWidth }; });
    // Il filtro messo a fuoco deve essere visibile (almeno un bersaglio intero di 44 px nella viewport).
    const visibleW = focused ? Math.min(focused.right, focused.vw) - Math.max(focused.left, 0) : 0;
    expect(visibleW, "il filtro a fuoco e visibile: " + JSON.stringify(focused)).toBeGreaterThanOrEqual(44);
    // Cancellazione della ricerca: 44x44.
    await page.getByRole("searchbox").fill("architettura");
    const clear = await page.evaluate(() => { const el = document.querySelector(".search-clear"); if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
    expect(clear, "pulsante di cancellazione presente").not.toBeNull();
    expect(clear?.w, "cancellazione larghezza >= 44").toBeGreaterThanOrEqual(44);
    expect(clear?.h, "cancellazione altezza >= 44").toBeGreaterThanOrEqual(44);
  });
});

test.describe("foglio mobile: espandi, riduci e trascinamento", () => {
  test.use({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" });

  test("il chip Espandi/Riduci aggiorna data-snap e non copre la ricerca", async ({ page }) => {
    await openMap(page);
    const app = page.locator(".app");
    const toggle = page.locator(".sheet-head .chip");
    await expect(app).toHaveAttribute("data-snap", "peek");
    await expect(toggle).toHaveText(/Espandi/);
    await expect(page.locator(".map-controls")).toBeVisible();

    await toggle.click();
    await expect(app).toHaveAttribute("data-snap", "full");
    await expect(toggle).toHaveText(/Riduci/);
    await expect(page.locator(".map-controls")).toBeHidden();
    const state = await boxes(page);
    expect(state.b.sheet?.y, "a schermo intero il foglio parte sotto l intestazione").toBeGreaterThanOrEqual((state.b.header?.bottom ?? 0) - 2);
    expect(state.b.sheet?.y, "a schermo intero il foglio non copre l intestazione").toBeLessThanOrEqual((state.b.header?.bottom ?? 0) + 2);
    expect(state.b.sheet?.bottom, "il foglio resta sopra la tabbar").toBeLessThanOrEqual((state.b.tabbar?.y ?? 0) + 1);
    const searchHit = await hitTest(page, ".search input", ".search");
    expect(searchHit.closest, "la ricerca resta raggiungibile con il foglio aperto").toBe(true);

    await toggle.click();
    await expect(app).toHaveAttribute("data-snap", "peek");
    await expect(toggle).toHaveText(/Espandi/);
    await expect(page.locator(".map-controls")).toBeVisible();
  });

  test("trascinando la maniglia il foglio cambia snap e il click che segue non lo annulla", async ({ page }) => {
    await openMap(page);
    const app = page.locator(".app");
    const snap = () => app.getAttribute("data-snap");
    const drag = async (dy: number) => {
      const grip = await page.locator(".sheet-grip").boundingBox();
      if (!grip) throw new Error("maniglia senza box");
      const x = grip.x + grip.width / 2;
      const y = grip.y + grip.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + dy, { steps: 14 });
      await page.mouse.up();
      await page.waitForTimeout(350);
    };
    expect(await snap(), "parte da peek").toBe("peek");
    await drag(-40);
    expect(await snap(), "trascinando su di 40 px arriva a meta").toBe("half");
    await drag(-80);
    expect(await snap(), "trascinando ancora su arriva a schermo intero").toBe("full");
    await drag(80);
    expect(await snap(), "trascinando giu di 80 px torna a meta").toBe("half");
    await drag(50);
    expect(await snap(), "trascinando ancora giu torna a peek").toBe("peek");
  });
});

test.describe("telefono in orizzontale", () => {
  test.use({ viewport: { width: 667, height: 375 }, reducedMotion: "reduce" });

  test("il layout a colonna sostituisce il foglio sovrapposto e la lista parte subito", async ({ page }) => {
    await openMap(page);
    const m = await boxes(page);
    expect(m.b.sheet?.position, "foglio statico in orizzontale").toBe("relative");
    expect(m.b.tabbar?.position, "tabbar statica in orizzontale").toBe("relative");
    await expect(page.locator(".sheet-grip")).toBeHidden();
    await expect(page.locator(".sheet-head")).toBeHidden();
    await expect(page.locator(".map-controls")).toBeVisible();
    await expect(page.locator(".map-controls .icon-btn")).toHaveCount(4);
    const labels = await page.locator(".map-controls .icon-btn").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? ""));
    expect(labels.join(" | "), "controlli: posizione, 3D, inquadra, legenda").toMatch(/posizione/i);
    expect(labels.join(" | "), "controlli: posizione, 3D, inquadra, legenda").toMatch(/3D/i);
    expect(labels.join(" | "), "controlli: posizione, 3D, inquadra, legenda").toMatch(/Inquadra/i);
    expect(labels.join(" | "), "controlli: posizione, 3D, inquadra, legenda").toMatch(/Legenda/i);
    await expect(page.locator(".map-3d-label")).toHaveText("3D");
    // Credito dati: riga statica se la mappa e pronta, altrimenti nell avviso.
    const creditBox = await page.locator(".map-credit").boundingBox();
    if (creditBox && creditBox.width >= 80) {
      const creditHit = await hitTest(page, ".map-credit a", "a");
      expect(creditHit.closest, "credito cliccabile in orizzontale").toBe(true);
    } else {
      await expect(page.locator(".map-status-credit")).toContainText("OpenStreetMap");
    }
    expect(m.firstCard?.full, "in orizzontale la prima scheda e intera: " + Math.round(m.firstCard?.visible ?? 0) + "/" + Math.round(m.firstCard?.h ?? 0)).toBe(true);
  });
});

test.describe("cambi di dimensione a runtime", () => {
  test.use({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" });

  test("da telefono a desktop e ritorno il layout si adatta senza ricaricare", async ({ page }) => {
    await openMap(page);
    await expect(page.locator(".sheet")).toHaveCSS("position", "absolute");

    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.locator(".sheet")).toHaveCSS("position", "relative");
    await expect(page.locator(".sheet-grip")).toBeHidden();
    const side = await boxes(page);
    expect(side.b.panel?.w, "pannello a colonna dopo il resize").toBeGreaterThanOrEqual(300);
    expect(Math.abs((side.b.mapPane?.x ?? 0) - (side.b.panel?.right ?? 0)), "mappa a destra del pannello").toBeLessThanOrEqual(2);
    expect(side.overlaps.controlsSheet, "nessuna sovrapposizione dopo il resize").toBe(false);
    expect(side.cardIssues, "titoli delle schede fuori posto dopo il resize").toEqual([]);

    await page.setViewportSize({ width: 320, height: 568 });
    await expect(page.locator(".sheet")).toHaveCSS("position", "absolute");
    const narrow = await boxes(page);
    expect(narrow.b.controls?.display, "controlli di nuovo visibili sul telefono").toBe("flex");
    expect(narrow.overlaps.controlsSheet, "controlli non coperti dal foglio a 320 px").toBe(false);
    expect(narrow.cardIssues, "titoli delle schede fuori posto a 320 px").toEqual([]);
    expect(narrow.firstCard?.full, "prima scheda intera a 320 px").toBe(true);
  });
});

// ---------- Mappa: errore tessere e ripristino ----------
async function readMap(page: Page) {
  return page.evaluate(() => {
    const scope = window as unknown as { __fsmMap?: { loaded: () => boolean; getPitch: () => number; getBearing: () => number; getZoom: () => number; getLayoutProperty: (id: string, prop: string) => unknown; queryRenderedFeatures: (opts: { layers: string[] }) => unknown[]; areTilesLoaded: () => boolean; getStyle: () => { layers: Array<{ id: string }>; name?: string } } };
    const map = scope.__fsmMap;
    const raw = document.querySelector("#map")?.getAttribute("data-pitch");
    const app = document.querySelector(".app");
    const status = document.querySelector(".map-status");
    const zoomCluster = document.querySelector("#map .maplibregl-ctrl-top-right");
    const controlsEl = document.querySelector(".map-controls");
    return {
      state: app?.getAttribute("data-map") ?? null,
      statusRole: status?.getAttribute("role") ?? null,
      statusText: status?.textContent?.trim() ?? null,
      controlsDisplay: controlsEl ? getComputedStyle(controlsEl).display : null,
      zoomDisplay: zoomCluster ? getComputedStyle(zoomCluster).display : null,
      attribDisplay: (() => { const el = document.querySelector(".map-credit"); return el ? getComputedStyle(el).display : "none"; })(),
      hasMap: !!map,
      styleName: map ? map.getStyle().name : null,
      layers: map ? map.getStyle().layers.length : 0,
      pitch: map ? map.getPitch() : null,
      bearing: map ? map.getBearing() : null,
      zoom: map ? map.getZoom() : null,
      dataPitch: raw ? Number.parseFloat(raw) : null,
      buildings: (() => { try { return map ? map.getLayoutProperty("building-3d", "visibility") || "visible" : "missing"; } catch { return "missing"; } })(),
      buildingFeatures: (() => { try { return map ? map.queryRenderedFeatures({ layers: ["building-3d"] }).length : 0; } catch { return 0; } })(),
      baseFeatures: (() => { try { return map ? map.queryRenderedFeatures({ layers: ["building", "water", "road_minor"] }).length : 0; } catch { return 0; } })(),
      tilesLoaded: map ? map.areTilesLoaded() : null,
    };
  });
}

test.describe("mappa: tessere non raggiungibili", () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });

  test("se le tessere non arrivano compare l avviso con Riprova; sbloccando e riprovando la mappa torna viva", async ({ page, request }) => {
    const probe = await request.get("https://tiles.openfreemap.org/planet", { timeout: 12_000 }).catch(() => null);
    test.skip(!probe || !probe.ok(), "tessere OpenFreeMap non raggiungibili: verifica dipendente dalla rete, saltata");

    let block = true;
    await page.route((url) => url.hostname.endsWith("openfreemap.org"), (route) => (block ? route.abort() : route.continue()));
    await page.goto("/#/mappa");
    await expect(page.locator(".card").first()).toBeVisible({ timeout: 20_000 });
    // La mappa non deve restare muta: dopo il caricamento dello stile senza tessere
    // lo stato passa a errore con alert e pulsante Riprova.
    await expect(page.locator(".app")).toHaveAttribute("data-map", "error", { timeout: 12_000 });
    const failed = await readMap(page);
    expect(failed.statusRole, "avviso di errore con role=alert").toBe("alert");
    expect(failed.statusText ?? "", "testo dell avviso").toContain("Mappa non disponibile");
    await expect(page.locator(".map-status-retry")).toBeVisible();
    const retry = await page.locator(".map-status-retry").boundingBox();
    expect(retry?.height ?? 0, "Riprova alto >= 44").toBeGreaterThanOrEqual(44);
    expect(failed.controlsDisplay, "controlli inutili nascosti in errore").toBe("none");
    expect(failed.zoomDisplay, "zoom nascosto in errore").toBe("none");
    expect(failed.attribDisplay, "attribuzione MapLibre nascosta in errore (c e il credito nell avviso)").toBe("none");
    await expect(page.locator(".map-status-credit")).toContainText("OpenStreetMap");

    // Sblocco della rete e nuovo tentativo: la mappa si ricrea e carica le tessere.
    block = false;
    await page.locator(".map-status-retry").click();
    await expect(page.locator(".app")).toHaveAttribute("data-map", "ready", { timeout: 20_000 });
    await expect(page.locator(".map-status")).toHaveCount(0);
    await expect.poll(async () => (await readMap(page)).tilesLoaded ?? false, { timeout: 15_000 }).toBe(true);
    await expect.poll(async () => (await readMap(page)).baseFeatures ?? 0, { timeout: 15_000 }).toBeGreaterThan(10);
    const restored = await readMap(page);
    expect(restored.hasMap, "istanza MapLibre ricreata").toBe(true);
    expect(restored.styleName, "stile locale caricato").toBe("Ferrara Study Map - Apple-inspired");
    expect(restored.controlsDisplay, "controlli di nuovo visibili").toBe("flex");
    expect(restored.attribDisplay, "attribuzione di nuovo visibile").not.toBe("none");
  });

  test("tessere lente (6 s): compare il messaggio «rete lenta» e poi la mappa arriva a ready", async ({ page, request }) => {
    const probe = await request.get("https://tiles.openfreemap.org/planet", { timeout: 12_000 }).catch(() => null);
    test.skip(!probe || !probe.ok(), "tessere OpenFreeMap non raggiungibili: verifica dipendente dalla rete, saltata");

    await page.route((url) => url.hostname.endsWith("openfreemap.org"), async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 6000));
      await route.continue();
    });
    await page.goto("/#/mappa");
    await expect(page.locator(".card").first()).toBeVisible({ timeout: 20_000 });
    // Dopo 5 s di attesa l avviso di caricamento segnala la rete lenta (resta loading).
    await expect(page.locator(".map-status")).toContainText("lento", { timeout: 10_000 });
    await expect(page.locator(".app")).toHaveAttribute("data-map", "loading");
    await expect.poll(async () => (await readMap(page)).state, { timeout: 20_000 }).toBe("ready");
    await expect(page.locator(".map-status")).toHaveCount(0);
    const m = readMap(page);
    await expect.poll(async () => (await readMap(page)).tilesLoaded ?? false, { timeout: 10_000 }).toBe(true);
    expect((await m).baseFeatures ?? 0, "tessere e layer di base caricati").toBeGreaterThan(10);
  });

  test("se la connessione torna (evento online) la mappa si ricarica da sola", async ({ page, request }) => {
    const probe = await request.get("https://tiles.openfreemap.org/planet", { timeout: 12_000 }).catch(() => null);
    test.skip(!probe || !probe.ok(), "tessere OpenFreeMap non raggiungibili: verifica dipendente dalla rete, saltata");

    let block = true;
    await page.route((url) => url.hostname.endsWith("openfreemap.org"), (route) => (block ? route.abort() : route.continue()));
    await page.goto("/#/mappa");
    await expect(page.locator(".card").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".app")).toHaveAttribute("data-map", "error", { timeout: 12_000 });
    block = false;
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(page.locator(".app")).toHaveAttribute("data-map", "ready", { timeout: 20_000 });
    await expect.poll(async () => (await readMap(page)).baseFeatures ?? 0, { timeout: 15_000 }).toBeGreaterThan(10);
    expect((await readMap(page)).statusText, "nessun avviso residuo").toBeNull();
  });
});

// ---------- Mappa 3D: verifica reale della camera e del layer di estrusione ----------
test.describe("mappa 3D: attivazione reale", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("desktop: il bottone 3D inclina la camera, mostra gli edifici estrusi e riporta in pianta", async ({ page, request }) => {
    const probe = await request.get("https://tiles.openfreemap.org/planet", { timeout: 12_000 }).catch(() => null);
    test.skip(!probe || !probe.ok(), "tessere OpenFreeMap non raggiungibili: verifica 3D dipendente dalla rete, saltata");

    await page.goto("/#/mappa");
    await expect(page.locator(".card").first()).toBeVisible({ timeout: 20_000 });
    const toggle = page.getByRole("button", { name: "Vista 3D degli edifici" });
    await expect(toggle).toBeVisible();
    await expect(toggle).toBeEnabled({ timeout: 30_000 });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".map-3d-label")).toHaveText("3D");

    // Credito dati: riga statica (niente cerchio "i" da aprire), 3 link una volta sola.
    expect(await page.locator(".maplibregl-ctrl-attrib, .maplibregl-ctrl-attrib-button").count(), "nessun cerchio i").toBe(0);
    const creditLinks = await page.locator(".map-credit a").evaluateAll((nodes) => nodes.map((a) => ({ text: (a.textContent ?? "").trim(), href: a.getAttribute("href") ?? "" })));
    expect(creditLinks.length, "tre link di credito, non sei: " + creditLinks.map((l) => l.text).join(" | ")).toBe(3);
    expect(creditLinks.map((l) => l.text).join(" | ")).toContain("OpenStreetMap");
    expect(creditLinks.map((l) => l.href)).toEqual(["https://www.openstreetmap.org/copyright", "https://openmaptiles.org/", "https://openfreemap.org/"]);
    expect(creditLinks.map((l) => l.text).join(" | "), "nessun link duplicato").not.toMatch(/OpenStreetMap.*OpenStreetMap contributors.*OpenStreetMap contributors/);

    const plan = await readMap(page);
    expect(plan.layers, "stile + layer applicativi").toBeGreaterThan(55);
    expect(plan.buildings, "in pianta gli edifici 3D sono nascosti").toBe("none");
    expect(plan.pitch ?? 99, "pitch iniziale").toBeLessThanOrEqual(1);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => (await readMap(page)).pitch ?? 0, { timeout: 8_000 }).toBeGreaterThan(20);
    await expect.poll(async () => (await readMap(page)).buildingFeatures ?? 0, { timeout: 10_000 }).toBeGreaterThan(10);
    const threeD = await readMap(page);
    expect(threeD.buildings, "in 3D il layer degli edifici estrusi e visibile").toBe("visible");
    expect(threeD.bearing ?? 0, "la camera ruota per mostrare i volumi").not.toBe(0);
    expect(threeD.dataPitch ?? 0, "data-pitch esposto per i test").toBeGreaterThan(20);
    expect(threeD.buildingFeatures, "edifici estrusi disegnati").toBeGreaterThan(10);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect.poll(async () => (await readMap(page)).pitch ?? 99, { timeout: 8_000 }).toBeLessThanOrEqual(1);
    const back = await readMap(page);
    expect(back.buildings, "tornati in pianta gli edifici 3D sono nascosti").toBe("none");
    expect(back.dataPitch ?? 99, "data-pitch torna a 0").toBeLessThanOrEqual(1);
  });

  test("telefono 390x844: attivando il 3D il foglio si riduce e la mappa inclinata resta visibile", async ({ page, request }) => {
    const probe = await request.get("https://tiles.openfreemap.org/planet", { timeout: 12_000 }).catch(() => null);
    test.skip(!probe || !probe.ok(), "tessere OpenFreeMap non raggiungibili: verifica 3D dipendente dalla rete, saltata");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#/mappa");
    await expect(page.locator(".card").first()).toBeVisible({ timeout: 20_000 });
    const toggle = page.getByRole("button", { name: "Vista 3D degli edifici" });
    await expect(toggle).toBeEnabled({ timeout: 30_000 });
    await expect(page.locator(".app")).toHaveAttribute("data-snap", "peek");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    // Il toast di aiuto dura 6 s: si fotografa appena compare, prima di
    // attendere camera ed edifici (su CI lenta arrivano dopo).
    await page.waitForSelector(".toast", { timeout: 15_000 });
    const toast = await page.evaluate(() => { const t = document.querySelector(".toast"); if (!t) return null; const r = t.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, text: t.textContent ?? "" }; });
    await expect(page.locator(".app")).toHaveAttribute("data-snap", "peek");
    await expect.poll(async () => (await readMap(page)).pitch ?? 0, { timeout: 8_000 }).toBeGreaterThan(20);
    await expect.poll(async () => (await readMap(page)).buildingFeatures ?? 0, { timeout: 10_000 }).toBeGreaterThan(10);
    const threeD = await readMap(page);
    expect(threeD.buildings, "edifici 3D visibili sul telefono").toBe("visible");
    const sheetTop = await page.evaluate(() => Math.round(document.querySelector(".sheet")?.getBoundingClientRect().y ?? 0));
    const headerBottom = await page.evaluate(() => Math.round(document.querySelector(".appbar")?.getBoundingClientRect().bottom ?? 0));
    expect(sheetTop - headerBottom, "mappa visibile sotto l intestazione in 3D (>= 300 px)").toBeGreaterThanOrEqual(300);
    // Il toast informativo compare sopra il foglio, non sopra le schede.
    expect(toast, "toast 3D presente").not.toBeNull();
    if (toast) {
      expect(toast.text).toMatch(/3D/);
      expect(toast.bottom, "toast sopra il foglio, non sopra le schede").toBeLessThanOrEqual(sheetTop + 1);
    }
  });
});
