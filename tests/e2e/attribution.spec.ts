import { test, expect, type Browser, type Page } from "@playwright/test";

/**
 * Credito dati cartografici (revisione 12): l utente ha chiesto di togliere il
 * cerchio con la "i" (controllo attribuzione MapLibre). Al suo posto c e una
 * riga di credito statica sempre visibile, con i tre link obbligatori
 * (OpenStreetMap, OpenMapTiles, OpenFreeMap): niente popup da aprire, niente
 * cerchio; i link restano raggiungibili da tastiera e leggibili (>= 4,5:1).
 *
 * Verifiche: assenza del vecchio controllo; presenza/struttura/leggibilità del
 * credito; nessuna sovrapposizione con controlli, zoom, intestazione, foglio o
 * tabbar in 5 configurazioni; in overlay il credito lascia il posto al toast 3D
 * (2,8 s) e torna dopo, in colonna resta visibile; con tessere bloccate il
 * credito e nell avviso di errore (nessun doppione).
 */

const ORIGIN = () => String(test.info().project.use.baseURL ?? "http://127.0.0.1:8791");

const LINKS = [
  { text: "© OpenStreetMap contributors", href: "https://www.openstreetmap.org/copyright" },
  { text: "OpenMapTiles", href: "https://openmaptiles.org/" },
  { text: "OpenFreeMap", href: "https://openfreemap.org/" },
];

interface Cfg { width: number; height: number; touch?: boolean; dark?: boolean }

async function openMap(browser: Browser, cfg: Cfg): Promise<{ page: Page; close: () => Promise<void> }> {
  const context = await browser.newContext({
    viewport: { width: cfg.width, height: cfg.height },
    deviceScaleFactor: 1,
    hasTouch: Boolean(cfg.touch),
    isMobile: Boolean(cfg.touch),
    colorScheme: cfg.dark ? "dark" : "light",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(ORIGIN() + "/#/mappa");
  await page.waitForSelector(".card");
  await page.waitForFunction(() => Boolean(window.__fsmMap && window.__fsmMap.loaded()), undefined, { timeout: 35_000 });
  await page.waitForTimeout(1100);
  return { page, close: () => context.close() };
}

const readCredit = (page: Page) =>
  page.evaluate(() => {
    const rect = (element: Element | null) => {
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
    };
    const overlap = (a: { x: number; y: number; right: number; bottom: number } | null, b: { x: number; y: number; right: number; bottom: number } | null) =>
      Boolean(a && b && a.x < b.right - 0.5 && b.x < a.right - 0.5 && a.y < b.bottom - 0.5 && b.y < a.bottom - 0.5);
    const el = document.querySelector(".map-credit");
    const cs = el ? getComputedStyle(el) : null;
    const pane = document.querySelector(".map-pane");
    const parse = (value: string): [number, number, number, number] => {
      const m = value.match(/rgba?\(([^)]+)\)/);
      if (!m) return [0, 0, 0, 0];
      const parts = (m[1] ?? "").split(",").map((v) => parseFloat(v.trim()));
      return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
    };
    const hex = (value: string): [number, number, number] => {
      const h = value.trim().replace("#", "");
      const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
      return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
    };
    const lum = (c: [number, number, number]) => {
      const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
    };
    const ratio = (a: [number, number, number], b: [number, number, number]) => {
      const la = lum(a); const lb = lum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };
    let contrast: number | null = null;
    let linkContrast: number[] = [];
    if (el && cs) {
      const paper = hex(getComputedStyle(document.documentElement).getPropertyValue("--paper") || "#f8f4ed");
      const fgRaw = parse(cs.color);
      const bgRaw = parse(cs.backgroundColor);
      const a = bgRaw[3];
      const bg: [number, number, number] = [bgRaw[0] * a + paper[0] * (1 - a), bgRaw[1] * a + paper[1] * (1 - a), bgRaw[2] * a + paper[2] * (1 - a)];
      contrast = ratio([fgRaw[0], fgRaw[1], fgRaw[2]], bg);
      linkContrast = Array.from(el.querySelectorAll("a")).map((link) => {
        const lc = parse(getComputedStyle(link).color);
        return ratio([lc[0], lc[1], lc[2]], bg);
      });
    }
    const links = el
      ? Array.from(el.querySelectorAll("a")).map((a) => ({
          text: (a.textContent ?? "").trim(),
          href: a.getAttribute("href") ?? "",
          target: a.getAttribute("target") ?? "",
          rel: a.getAttribute("rel") ?? "",
        }))
      : [];
    return {
      credit: rect(el),
      display: cs?.display ?? null,
      oldControl: document.querySelectorAll(".maplibregl-ctrl-attrib, .maplibregl-ctrl-attrib-button").length,
      oldBottomLeftButtons: document.querySelectorAll("#map .maplibregl-ctrl-bottom-left button, #map .maplibregl-ctrl-bottom-left .maplibregl-ctrl").length,
      role: el?.getAttribute("role") ?? null,
      ariaLabel: el?.getAttribute("aria-label") ?? null,
      text: (el?.textContent ?? "").replace(/\s+/g, " ").trim(),
      links,
      fontSize: cs ? parseFloat(cs.fontSize) : 0,
      contrast,
      linkContrast,
      overlaps: {
        controls: overlap(rect(el), rect(document.querySelector(".map-controls"))),
        zoom: overlap(rect(el), rect(document.querySelector("#map .maplibregl-ctrl-top-right"))),
        sheet: overlap(rect(el), rect(document.querySelector(".sheet"))),
        header: overlap(rect(el), rect(document.querySelector(".appbar"))),
        tabbar: overlap(rect(el), rect(document.querySelector(".tabbar"))),
      },
      insidePane: Boolean(el && pane && (() => { const p = pane.getBoundingClientRect(); const c = el.getBoundingClientRect(); return c.x >= p.x - 1 && c.right <= p.right + 1 && c.y >= p.y - 1 && c.bottom <= p.bottom + 1; })()),
      viewport: { w: window.innerWidth, h: window.innerHeight },
    };
  });

test.describe("Credito dati cartografici senza cerchio i", () => {
  test("riga statica con i 3 link, leggibile e senza sovrapposizioni in chiaro e scuro", async ({ browser }) => {
    const configs: Cfg[] = [
      { width: 390, height: 844, touch: true },
      { width: 390, height: 844, touch: true, dark: true },
      { width: 1440, height: 900 },
      { width: 1440, height: 900, dark: true },
      { width: 768, height: 1024 },
    ];
    for (const cfg of configs) {
      const { page, close } = await openMap(browser, cfg);
      try {
        const c = await readCredit(page);
        const tag = cfg.width + "x" + cfg.height + (cfg.dark ? " scuro" : " chiaro");
        expect(c.oldControl, "nessun cerchio i / controllo attribuzione MapLibre (" + tag + ")").toBe(0);
        expect(c.oldBottomLeftButtons, "nessun pulsante residuo in basso a sinistra (" + tag + ")").toBe(0);
        expect(c.display, "credito visibile (" + tag + ")").not.toBe("none");
        expect(c.credit, "riga di credito presente (" + tag + ")").not.toBeNull();
        expect(c.credit!.w, "larghezza credito (" + tag + ")").toBeGreaterThan(80);
        expect(c.credit!.h, "altezza credito (" + tag + ")").toBeGreaterThanOrEqual(18);
        expect(c.insidePane, "credito dentro l area mappa (" + tag + ")").toBe(true);
        expect(c.credit!.x, "credito dentro la viewport (" + tag + ")").toBeGreaterThanOrEqual(0);
        expect(c.credit!.right, "credito non esce a destra (" + tag + ")").toBeLessThanOrEqual(c.viewport.w);
        expect(c.credit!.bottom, "credito non esce in basso (" + tag + ")").toBeLessThanOrEqual(c.viewport.h);
        // Struttura: 3 link, testi e URL esatti, target _blank + noopener.
        expect(c.links.map((l) => l.text), "tre link di credito (" + tag + ")").toEqual(LINKS.map((l) => l.text));
        expect(c.links.map((l) => l.href), "URL dei link (" + tag + ")").toEqual(LINKS.map((l) => l.href));
        for (const l of c.links) {
          expect(l.target, "link in nuova scheda: " + l.text).toBe("_blank");
          expect(l.rel, "rel noopener: " + l.text).toContain("noopener");
        }
        expect(c.role, "ruolo nota (" + tag + ")").toBe("note");
        expect(c.ariaLabel, "etichetta accessibile (" + tag + ")").toBe("Fonti dei dati cartografici");
        for (const needle of ["OpenStreetMap contributors", "OpenMapTiles", "OpenFreeMap"]) {
          expect(c.text, "testo credito con " + needle + " (" + tag + ")").toContain(needle);
        }
        // Leggibilita: 11 px minimi e contrasto WCAG AA (>= 4,5:1) su testo e link.
        expect(c.fontSize, "font credito >= 11 px (" + tag + ")").toBeGreaterThanOrEqual(11);
        expect(c.contrast, "contrasto credito (" + tag + ")").not.toBeNull();
        expect(c.contrast!, "contrasto credito >= 4,5:1 (" + tag + ")").toBeGreaterThanOrEqual(4.5);
        expect(c.linkContrast.length, "contrasto dei link (" + tag + ")").toBe(3);
        for (const r of c.linkContrast) expect(r, "contrasto link >= 4,5:1 (" + tag + ")").toBeGreaterThanOrEqual(4.5);
        // Nessuna sovrapposizione con gli altri elementi della mappa.
        expect(c.overlaps.controls, "credito non copre i controlli (" + tag + ")").toBe(false);
        expect(c.overlaps.zoom, "credito non copre lo zoom (" + tag + ")").toBe(false);
        expect(c.overlaps.sheet, "credito non copre il foglio (" + tag + ")").toBe(false);
        expect(c.overlaps.header, "credito non copre l intestazione (" + tag + ")").toBe(false);
        expect(c.overlaps.tabbar, "credito non copre la tabbar (" + tag + ")").toBe(false);
      } finally {
        await close();
      }
    }
  });

  test("credito e toast 3D: in overlay lascia il posto al toast e torna; in colonna resta visibile; in errore il credito e nell avviso", async ({ browser }) => {
    // ---- overlay 390: durante il toast 3D il credito lascia il posto al messaggio ----
    {
      const { page, close } = await openMap(browser, { width: 390, height: 844, touch: true });
      try {
        const before = await readCredit(page);
        expect(before.display, "credito prima del 3D").not.toBe("none");
        expect(before.oldControl).toBe(0);
        await page.locator(".map-3d-btn").click();
        await page.waitForSelector(".toast");
        await page.waitForTimeout(350);
        const during = await page.evaluate(() => {
          const credit = document.querySelector(".map-credit");
          const toast = document.querySelector(".toast");
          const r = (el: Element | null) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, right: b.right, bottom: b.bottom, w: b.width, h: b.height }; };
          const overlap = (a: { x: number; y: number; right: number; bottom: number } | null, b: { x: number; y: number; right: number; bottom: number } | null) => Boolean(a && b && a.x < b.right - 0.5 && b.x < a.right - 0.5 && a.y < b.bottom - 0.5 && b.y < a.bottom - 0.5);
          const t = r(toast); const c = r(credit);
          return { creditDisplay: credit ? getComputedStyle(credit).display : null, creditRect: c, toast: t, overlapToastCredit: overlap(t, c), overlapToastSheet: overlap(t, r(document.querySelector(".sheet"))), overlapToastControls: overlap(t, r(document.querySelector(".map-controls"))), overlapToastZoom: overlap(t, r(document.querySelector("#map .maplibregl-ctrl-top-right"))) };
        });
        expect(during.toast, "toast 3D presente").not.toBeNull();
        expect(during.overlapToastSheet, "il toast non copre il foglio").toBe(false);
        expect(during.overlapToastControls, "il toast non copre i controlli").toBe(false);
        expect(during.overlapToastZoom, "il toast non copre lo zoom").toBe(false);
        expect(during.overlapToastCredit, "il toast non copre il credito").toBe(false);
        expect(during.creditDisplay, "in overlay il credito lascia il posto al toast 3D").toBe("none");
        // Il toast sparisce da solo (2,8 s) e il credito torna visibile, senza sovrapposizioni.
        await page.waitForSelector(".toast", { state: "detached", timeout: 10_000 });
        await page.waitForTimeout(450);
        const after = await readCredit(page);
        expect(after.display, "credito di nuovo visibile dopo il toast").not.toBe("none");
        expect(after.credit, "credito presente dopo il toast").not.toBeNull();
        expect(after.overlaps.controls, "credito non copre i controlli dopo il toast").toBe(false);
        expect(after.overlaps.zoom, "credito non copre lo zoom dopo il toast").toBe(false);
        expect(after.overlaps.sheet, "credito non copre il foglio dopo il toast").toBe(false);
        expect(after.oldControl).toBe(0);
      } finally {
        await close();
      }
    }

    // ---- colonna 768: durante il toast 3D il credito resta visibile e non viene coperto ----
    {
      const { page, close } = await openMap(browser, { width: 768, height: 1024 });
      try {
        await page.locator(".map-3d-btn").click();
        await page.waitForSelector(".toast");
        await page.waitForTimeout(350);
        const during = await page.evaluate(() => {
          const r = (sel: string) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, right: b.right, bottom: b.bottom, w: b.width, h: b.height }; };
          const overlap = (a: { x: number; y: number; right: number; bottom: number } | null, b: { x: number; y: number; right: number; bottom: number } | null) => Boolean(a && b && a.x < b.right - 0.5 && b.x < a.right - 0.5 && a.y < b.bottom - 0.5 && b.y < a.bottom - 0.5);
          const toast = r(".toast"); const credit = r(".map-credit");
          return { toast, credit, creditDisplay: document.querySelector(".map-credit") ? getComputedStyle(document.querySelector(".map-credit") as Element).display : null, overlapToastCredit: overlap(toast, credit), overlapCreditControls: overlap(credit, r(".map-controls")), overlapCreditZoom: overlap(credit, r("#map .maplibregl-ctrl-top-right")), overlapCreditSheet: overlap(credit, r(".sheet")) };
        });
        expect(during.creditDisplay, "in colonna il credito resta visibile durante il toast").not.toBe("none");
        expect(during.credit, "credito in colonna").not.toBeNull();
        expect(during.credit!.w, "credito largo in colonna").toBeGreaterThanOrEqual(80);
        expect(during.toast, "toast in colonna").not.toBeNull();
        expect(during.overlapToastCredit, "in colonna il toast non copre il credito").toBe(false);
        expect(during.overlapCreditControls, "credito non copre i controlli in colonna").toBe(false);
        expect(during.overlapCreditZoom, "credito non copre lo zoom in colonna").toBe(false);
        expect(during.overlapCreditSheet, "credito non copre il pannello in colonna").toBe(false);
      } finally {
        await close();
      }
    }

    // ---- tessere bloccate: il credito e nell avviso di errore, nessun doppione ----
    {
      const probe = await browser.newContext({ viewport: { width: 390, height: 844 } }).then(async (ctx) => { const p = await ctx.newPage(); const r = await p.request.get("https://tiles.openfreemap.org/planet", { timeout: 12_000 }).catch(() => null); await ctx.close(); return r; });
      test.skip(!probe || !probe.ok(), "tessere OpenFreeMap non raggiungibili: verifica dipendente dalla rete, saltata");
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: "reduce", serviceWorkers: "block" });
      const page = await context.newPage();
      await page.route((url) => url.hostname.endsWith("openfreemap.org"), (route) => route.abort());
      try {
        await page.goto(ORIGIN() + "/#/mappa");
        await expect(page.locator(".app")).toHaveAttribute("data-map", "error", { timeout: 20_000 });
        const bad = await readCredit(page);
        expect(bad.display, "in errore la riga di credito e nascosta (c e l avviso)").toBe("none");
        expect(bad.oldControl, "nessun cerchio i in errore").toBe(0);
        const alert = page.locator(".map-status[role=alert]");
        await expect(alert).toBeVisible();
        await expect(alert.locator(".map-status-credit")).toContainText("OpenStreetMap contributors");
        await expect(alert.locator(".map-status-credit")).toContainText("OpenMapTiles");
        await expect(alert.locator(".map-status-credit")).toContainText("OpenFreeMap");
        expect(await alert.locator(".map-status-credit a").count(), "tre link di credito nell avviso").toBe(3);
      } finally {
        await context.close();
      }
    }
  });
});
