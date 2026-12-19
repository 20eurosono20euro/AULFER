import { test, expect, type Page } from "@playwright/test";

declare global {
  interface Window {
    __fsmMap?: import("maplibre-gl").Map;
  }
}

/**
 * Tema chiaro/scuro: automatico dal dispositivo (prefers-color-scheme),
 * forzabile dalla pagina Info, persistente in localStorage. La mappa ha una
 * variante scura dello stile e una palette notturna per segnaposto, etichette
 * e scena 3D. Qui si verificano: cambio automatico (anche a runtime), scelta
 * manuale + persistenza, contrasto dei token in entrambi i temi, layout scuro
 * e assenza di regressioni.
 */

async function ready(page: Page): Promise<void> {
  await page.waitForSelector(".card");
  await page.waitForFunction(() => Boolean(window.__fsmMap && window.__fsmMap.loaded()), undefined, { timeout: 35_000 });
  await page.waitForTimeout(1100);
}

const readMap = (page: Page) =>
  page.evaluate(() => {
    const m = window.__fsmMap!;
    return {
      theme: document.documentElement.dataset.theme,
      style: m.getStyle()?.name ?? null,
      background: m.getPaintProperty("background", "background-color"),
      water: m.getPaintProperty("water", "fill-color"),
      label: m.getPaintProperty("place_city", "text-color"),
      halo: m.getPaintProperty("place_city", "text-halo-color"),
      venueStroke: m.getPaintProperty("venues-points", "circle-stroke-color"),
      venueLabel: m.getPaintProperty("venues-labels", "text-color"),
      poiLabel: m.getPaintProperty("pois-labels", "text-color"),
      ramp: JSON.stringify(m.getPaintProperty("building-3d", "fill-extrusion-color")),
    };
  });

const readPage = (page: Page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    const cs = getComputedStyle(root);
    const stop = document.querySelector(".brand-mark-svg stop");
    return {
      theme: root.dataset.theme,
      stored: localStorage.getItem("fsm-theme"),
      bodyBg: getComputedStyle(document.body).backgroundColor,
      meta: document.querySelector('meta[name="theme-color"]')?.getAttribute("content") ?? null,
      ink: cs.getPropertyValue("--ink").trim(),
      paper: cs.getPropertyValue("--paper").trim(),
      brand1: cs.getPropertyValue("--brand-1").trim(),
      logoStop: stop ? getComputedStyle(stop).stopColor : null,
      pressed: Array.from(document.querySelectorAll(".theme-choices .chip")).map((el) => el.textContent?.trim() + "=" + el.getAttribute("aria-pressed")),
      note: document.querySelector(".theme-choices + p")?.textContent?.trim() ?? null,
    };
  });

// --- conversione colori e contrasto WCAG (per il test dei token) ---
type RGB = [number, number, number];
const parseColor = (value: string): RGB => {
  const v = value.trim();
  if (v.startsWith("#")) {
    const hex = v.length === 4 ? v.slice(1).split("").map((c) => c + c).join("") : v.slice(1, 7);
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (!m) throw new Error("colore non riconosciuto: " + value);
  const parts = (m[1] ?? "").split(",").map((x) => parseFloat(x.trim()));
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
};
const luminance = (rgb: RGB): number => {
  const f = (v: number) => { const n = v / 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
};
const contrast = (a: string, b: string): number => {
  const la = luminance(parseColor(a));
  const lb = luminance(parseColor(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

test.describe("Tema chiaro/scuro e 3D", () => {
  test("automatico: segue il dispositivo, cambia a runtime e adegua mappa e 3D", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/#/mappa");
    await ready(page);

    const darkPage = await readPage(page);
    expect(darkPage.theme, "tema automatico scuro dal dispositivo").toBe("dark");
    expect(darkPage.stored, "nessuna scelta salvata: modalita automatica").toBe("auto");
    expect(darkPage.bodyBg, "fondo scuro").toBe("rgb(22, 21, 19)");
    expect(darkPage.meta, "theme-color scuro").toBe("#161513");
    expect(darkPage.brand1, "tessera del marchio schiarita").toBe("#c96243");
    const dark = await readMap(page);
    expect(dark.style, "stile scuro dedicato").toBe("Ferrara Study Map - Apple-inspired Dark");
    expect(dark.background, "fondo mappa notturno").toBe("#101820");
    expect(dark.water, "acqua notturna").toBe("#12465f");
    expect(dark.label, "etichette citta crema").toBe("#f2ecdf");
    expect(dark.halo, "alone etichette scuro").toBe("#1a1916");
    expect(dark.venueStroke, "bordo segnaposto scuro").toBe("#171614");
    expect(dark.venueLabel, "etichette sedi chiare").toBe("#f4eee3");
    expect(dark.poiLabel, "etichette POI chiare").toBe("#f0e9de");
    expect(dark.ramp, "rampa 3D scura terracotta").toContain("#7a5236");

    // 3D nel tema scuro: rampa, cielo e luce dedicati.
    await page.locator(".map-3d-btn").click();
    await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 0) >= 55, undefined, { timeout: 10_000 });
    await page.waitForTimeout(800);
    const dark3d = await page.evaluate(() => {
      const m = window.__fsmMap!;
      const sky = m.getSky() as Record<string, unknown>;
      return { pitch: Math.round(m.getPitch()), buildings: m.queryRenderedFeatures({ layers: ["building-3d"] }).length, sky: sky["sky-color"], light: m.getLight().intensity, ramp: JSON.stringify(m.getPaintProperty("building-3d", "fill-extrusion-color")) };
    });
    expect(dark3d.pitch).toBeGreaterThanOrEqual(56);
    expect(dark3d.buildings, "edifici in 3D scuro").toBeGreaterThan(20);
    expect(dark3d.sky, "cielo notturno").toBe("#0a1524");
    expect(dark3d.light, "luce notturna").toBeCloseTo(0.9, 2);
    expect(dark3d.ramp, "edifici 3D con rampa scura").toContain("#c67c46");

    // Il dispositivo passa al tema chiaro: la modalita automatica reagisce e la
    // mappa viene ricreata con lo stile chiaro (la vista 3D torna in pianta).
    await page.emulateMedia({ colorScheme: "light" });
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light", undefined, { timeout: 10_000 });
    await page.waitForFunction(() => window.__fsmMap?.getStyle()?.name === "Ferrara Study Map - Apple-inspired", undefined, { timeout: 35_000 });
    await page.waitForTimeout(1300);
    const lightPage = await readPage(page);
    expect(lightPage.theme).toBe("light");
    expect(lightPage.bodyBg, "fondo chiaro").toBe("rgb(248, 244, 237)");
    expect(lightPage.meta, "theme-color chiaro").toBe("#9a3b26");
    const light = await readMap(page);
    expect(light.style).toBe("Ferrara Study Map - Apple-inspired");
    expect(light.background).toBe("#f7f0e2");
    expect(light.venueStroke, "bordo segnaposto bianco").toBe("#ffffff");
    expect(light.ramp, "rampa 3D chiara terracotta").toContain("#f4cd9c");
    expect(errors, "nessun errore console").toEqual([]);
  });

  test("scelta manuale da Info: Chiaro/Scuro/Automatico, persistenza e mappa coerente", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/#/info");
    await page.waitForSelector(".info-page");
    await page.waitForTimeout(600);

    const choices = page.locator(".theme-choices .chip");
    await expect(choices).toHaveCount(3);
    expect(await choices.allTextContents()).toEqual(["Automatico", "Chiaro", "Scuro"]);
    const initial = await readPage(page);
    expect(initial.theme, "auto su dispositivo scuro").toBe("dark");
    expect(initial.pressed).toEqual(["Automatico=true", "Chiaro=false", "Scuro=false"]);
    expect(initial.note).toContain("Tema automatico: ora scuro");

    // Forza chiaro (il dispositivo resta scuro).
    await page.getByRole("button", { name: "Chiaro", exact: true }).click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light", undefined, { timeout: 8_000 });
    await page.waitForTimeout(400);
    const forcedLight = await readPage(page);
    expect(forcedLight.theme, "chiaro forzato").toBe("light");
    expect(forcedLight.stored, "scelta salvata").toBe("light");
    expect(forcedLight.pressed).toEqual(["Automatico=false", "Chiaro=true", "Scuro=false"]);
    expect(forcedLight.note).toContain("Tema forzato: chiaro");
    expect(forcedLight.bodyBg).toBe("rgb(248, 244, 237)");

    // Persistenza dopo il ricaricamento.
    await page.reload();
    await page.waitForSelector(".info-page");
    await page.waitForTimeout(600);
    const reloaded = await readPage(page);
    expect(reloaded.theme, "chiaro dopo il reload").toBe("light");
    expect(reloaded.stored).toBe("light");
    expect(reloaded.pressed).toEqual(["Automatico=false", "Chiaro=true", "Scuro=false"]);

    // Mappa chiara e marchio nella variante chiara.
    await page.goto("/#/mappa");
    await ready(page);
    const mapLight = await readMap(page);
    expect(mapLight.style).toBe("Ferrara Study Map - Apple-inspired");
    expect(mapLight.background).toBe("#f7f0e2");
    const logoTile = await readPage(page);
    expect(logoTile.logoStop, "tessera terracotta chiara").toBe("rgb(181, 76, 49)");

    // Forza scuro e verifica mappa e marchio scuri.
    await page.goto("/#/info");
    await page.waitForSelector(".info-page");
    await page.getByRole("button", { name: "Scuro", exact: true }).click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark", undefined, { timeout: 8_000 });
    await page.goto("/#/mappa");
    await page.waitForFunction(() => Boolean(window.__fsmMap && window.__fsmMap.loaded()), undefined, { timeout: 35_000 });
    await page.waitForTimeout(1100);
    const mapDark = await readMap(page);
    expect(mapDark.style, "stile scuro dopo la scelta").toBe("Ferrara Study Map - Apple-inspired Dark");
    expect(mapDark.background).toBe("#101820");
    const logoDark = await readPage(page);
    expect(logoDark.stored).toBe("dark");
    expect(logoDark.logoStop, "tessera terracotta schiarita").toBe("rgb(201, 98, 67)");

    // Torna ad Automatico: segue di nuovo il dispositivo (scuro).
    await page.goto("/#/info");
    await page.waitForSelector(".info-page");
    await page.getByRole("button", { name: "Automatico", exact: true }).click();
    await page.waitForTimeout(400);
    const backToAuto = await readPage(page);
    expect(backToAuto.theme, "automatico segue il dispositivo scuro").toBe("dark");
    expect(backToAuto.stored).toBe("auto");
    expect(backToAuto.pressed).toEqual(["Automatico=true", "Chiaro=false", "Scuro=false"]);
    expect(backToAuto.note).toContain("Tema automatico: ora scuro");
  });

  test("contrasto dei token di colore: WCAG AA in entrambi i temi", async ({ page }) => {
    const PAIRS: Array<[string, string, number, string]> = [
      ["--ink", "--paper", 7, "testo principale su carta"],
      ["--ink", "--surface", 7, "testo principale su superficie"],
      ["--ink-soft", "--surface", 4.5, "testo secondario su superficie"],
      ["--ink-soft", "--paper", 4.5, "testo secondario su carta"],
      ["--muted", "--surface", 4.5, "testo terziario su superficie"],
      ["--muted", "--paper", 4.5, "testo terziario su carta"],
      ["--brick", "--surface", 4.5, "accento su superficie"],
      ["--brick", "--paper", 4.5, "accento su carta"],
      ["--brick-dark", "--surface", 4.5, "link su superficie"],
      ["--brick-dark", "--brick-soft", 4.5, "tab attivo su sfondo tenue"],
      ["--open", "--open-bg", 4.5, "stato aperto"],
      ["--soon", "--soon-bg", 4.5, "stato chiude presto"],
      ["--closed", "--closed-bg", 4.5, "stato chiuso"],
      ["--unknown", "--unknown-bg", 4.5, "stato da verificare"],
      ["--chip-on-ink", "--chip-on-bg", 4.5, "chip attivo"],
      ["--banner-ink", "--banner-bg", 4.5, "banner aggiornamento"],
      ["--banner-btn-ink", "--banner-btn-bg", 4.5, "pulsante banner"],
      ["--inverse-ink", "--inverse-bg", 4.5, "pulsante chiaro su avviso scuro"],
      ["--photo-pill-ink", "--photo-pill-bg", 4.5, "pulsante su foto"],
      ["--brand-cream", "--brand-2", 4.5, "simbolo del marchio sulla tessera"],
      ["--brand-cream", "--brand-3", 4.5, "simbolo del marchio sulla tessera (bordo)"],
      ["#ffffff", "--cta-2", 4.5, "testo bianco su CTA terracotta"],
      ["#ffffff", "--cta-3", 4.5, "testo bianco su CTA terracotta (bordo)"],
    ];
    const check = async (scheme: "dark" | "light") => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/#/info");
      await page.waitForSelector(".info-page");
      await page.waitForFunction((expected) => document.documentElement.dataset.theme === expected, scheme, { timeout: 8_000 });
      await page.waitForTimeout(300);
      const values = await page.evaluate((pairs) => {
        const cs = getComputedStyle(document.documentElement);
        const out: Record<string, string> = {};
        for (const [a, b] of pairs) {
          out[a] = a.startsWith("#") ? a : cs.getPropertyValue(a).trim();
          out[b] = b.startsWith("#") ? b : cs.getPropertyValue(b).trim();
        }
        return out;
      }, PAIRS.map(([a, b]) => [a, b] as [string, string]));
      const failures: string[] = [];
      let min = Infinity;
      for (const [fg, bg, need, label] of PAIRS) {
        const fgValue = fg.startsWith("#") ? fg : values[fg] ?? "";
        const bgValue = bg.startsWith("#") ? bg : values[bg] ?? "";
        const ratio = contrast(fgValue, bgValue);
        min = Math.min(min, ratio);
        if (ratio < need - 0.005) failures.push(scheme + " " + label + " (" + fg + "/" + bg + "): " + ratio.toFixed(2) + " < " + need);
      }
      expect(failures, "coppie sotto soglia nel tema " + scheme).toEqual([]);
      expect(min, "contrasto minimo tema " + scheme).toBeGreaterThanOrEqual(4.5);
      return min;
    };
    const darkMin = await check("dark");
    const lightMin = await check("light");
    expect(darkMin).toBeGreaterThanOrEqual(4.5);
    expect(lightMin).toBeGreaterThanOrEqual(4.5);
  });

  test("F1: con bundle JS ritardato e sistema scuro, html e body sono già scuri prima del JS (nessun lampo chiaro)", async ({ page }) => {
    // Scena: primo caricamento su rete lenta; il CSS arriva, il bundle JS no.
    await page.emulateMedia({ colorScheme: "dark" });
    await page.route(/\/assets\/index-[^/]+\.js$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1800));
      await route.continue();
    });
    await page.goto("/#/mappa", { waitUntil: "commit" });
    await page.waitForTimeout(500);
    const before = await page.evaluate(() => {
      const root = document.documentElement;
      const metas = Array.from(document.querySelectorAll('meta[name="theme-color"]')).map((m) => ({ media: m.getAttribute("media"), content: m.getAttribute("content") }));
      return {
        theme: root.dataset.theme ?? null,
        htmlBg: getComputedStyle(root).backgroundColor,
        bodyBg: getComputedStyle(document.body).backgroundColor,
        darkMeta: metas.find((m) => (m.media ?? "").includes("dark"))?.content ?? null,
        rootEmpty: (document.getElementById("root")?.childElementCount ?? 0) === 0,
      };
    });
    expect(before.theme, "data-theme non ancora impostato dal JS").toBeNull();
    expect(before.htmlBg, "html già scuro prima del JS").toBe("rgb(22, 21, 19)");
    expect(before.bodyBg, "body già scuro prima del JS (niente lampo chiaro)").toBe("rgb(22, 21, 19)");
    expect(before.darkMeta, "theme-color scuro già dichiarato via media").toBe("#161513");
    expect(before.rootEmpty, "React non ancora montato").toBe(true);
    // Arrivato il bundle, il tema è applicato e la mappa è scura.
    await page.waitForSelector(".card", { timeout: 30_000 });
    await page.waitForFunction(() => Boolean(window.__fsmMap && window.__fsmMap.loaded()), undefined, { timeout: 35_000 });
    await page.waitForTimeout(900);
    const after = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      metas: Array.from(document.querySelectorAll('meta[name="theme-color"]')).map((m) => m.getAttribute("content")),
      style: window.__fsmMap?.getStyle()?.name ?? null,
    }));
    expect(after.theme).toBe("dark");
    expect(after.bodyBg).toBe("rgb(22, 21, 19)");
    expect(after.metas.every((c) => c === "#161513"), "tutti i meta theme-color portano il colore scuro").toBe(true);
    expect(after.style).toBe("Ferrara Study Map - Apple-inspired Dark");
  });

  test("tema scuro: layout stabile a 6 viewport, prima scheda intera, dettaglio e Info leggibili", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    const VIEWPORTS: Array<{ width: number; height: number }> = [
      { width: 320, height: 568 },
      { width: 360, height: 640 },
      { width: 390, height: 844 },
      { width: 568, height: 320 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ];
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto("/#/mappa");
      await page.waitForSelector(".card");
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      const m = await page.evaluate(() => {
        const select = (selector: string) => document.querySelector(selector);
        const box = (element: Element | null) => { if (!element) return null; const r = element.getBoundingClientRect(); return { y: r.y, bottom: r.bottom }; };
        const body = box(select(".sheet-body"));
        const cards = Array.from(document.querySelectorAll(".card"));
        const firstFull = body ? cards.some((card) => { const r = card.getBoundingClientRect(); return r.bottom <= body.bottom + 1.5 && r.y >= body.y - 1; }) : false;
        const header = box(select(".appbar"));
        const sheet = box(select(".sheet"));
        return {
          theme: document.documentElement.dataset.theme,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          firstFull,
          strip: Boolean(header && sheet) ? Math.round((sheet!.y) - (header!.bottom)) : 0,
          sheetTop: sheet ? Math.round(sheet.y) : 0,
          bodyBg: getComputedStyle(document.body).backgroundColor,
        };
      });
      expect(m.theme, "tema scuro a " + viewport.width + "x" + viewport.height).toBe("dark");
      expect(m.overflow, "nessun overflow orizzontale a " + viewport.width).toBe(0);
      expect(m.firstFull, "prima scheda intera a " + viewport.width + "x" + viewport.height).toBe(true);
      expect(m.bodyBg).toBe("rgb(22, 21, 19)");
      if (viewport.width === 390) {
        expect(m.sheetTop, "foglio a peek a 390").toBe(550);
        expect(m.strip, "mappa visibile a 390 (378 px, testata compatta)").toBe(378);
      }
      if (viewport.width === 320) expect(m.sheetTop, "foglio a peek a 320").toBe(290);
    }

    // Dettaglio nel tema scuro: superficie scura, nessun overflow, testi leggibili.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#/sede/biblioteca-lettere");
    await page.waitForSelector(".detail");
    await page.waitForTimeout(700);
    const detail = await page.evaluate(() => {
      const d = document.querySelector(".detail") as HTMLElement | null;
      const title = document.querySelector(".detail-title") as HTMLElement | null;
      return {
        theme: document.documentElement.dataset.theme,
        bg: d ? getComputedStyle(d).backgroundColor : null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        title: title?.textContent?.trim() ?? null,
        titleColor: title ? getComputedStyle(title).color : null,
      };
    });
    expect(detail.theme).toBe("dark");
    expect(detail.bg, "fondo del dettaglio scuro (carta notturna)").toBe("rgb(22, 21, 19)");
    expect(detail.overflow, "nessun overflow nel dettaglio scuro").toBe(0);
    expect(detail.title).toContain("Biblioteca");
    expect(detail.titleColor, "titolo chiaro su superficie scura").toBe("rgb(243, 237, 227)");

    // Info nel tema scuro: scheda Aspetto presente e leggibile.
    await page.goto("/#/info");
    await page.waitForSelector(".info-page");
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => {
      const card = document.querySelector(".info-card") as HTMLElement | null;
      return {
        bg: card ? getComputedStyle(card).backgroundColor : null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        choices: Array.from(document.querySelectorAll(".theme-choices .chip")).map((el) => el.textContent?.trim()),
        note: document.querySelector(".theme-choices + p")?.textContent?.trim() ?? null,
      };
    });
    expect(info.bg, "scheda Info scura").toBe("rgb(32, 30, 27)");
    expect(info.overflow).toBe(0);
    expect(info.choices).toEqual(["Automatico", "Chiaro", "Scuro"]);
    expect(info.note).toContain("Tema automatico: ora scuro");
  });
});
