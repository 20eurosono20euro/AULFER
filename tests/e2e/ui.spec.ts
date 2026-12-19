import { test, expect, type Browser, type Page } from "@playwright/test";

declare global {
  interface Window {
    __fsmMap?: import("maplibre-gl").Map;
  }
}

/**
 * Rifinitura UI (revisione 9): segnaposto più grandi e area di tocco ampia su
 * telefono, transizioni e micro-interazioni, placeholder foto del tema scuro.
 * Le prove misurano DOM, computed style e comportamento reale; ogni prova crea
 * il proprio contesto (touch o mouse) così il risultato non dipende dal profilo.
 */

const ORIGIN = () => String(test.info().project.use.baseURL ?? "http://127.0.0.1:8791");

async function newPage(browser: Browser, options: { width: number; height: number; touch?: boolean; dark?: boolean; reduced?: boolean }): Promise<{ page: Page; close: () => Promise<void> }> {
  const context = await browser.newContext({
    viewport: { width: options.width, height: options.height },
    hasTouch: Boolean(options.touch),
    isMobile: Boolean(options.touch),
    colorScheme: options.dark ? "dark" : "light",
    reducedMotion: options.reduced ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  return { page, close: () => context.close() };
}

async function ready(page: Page): Promise<void> {
  await page.waitForSelector(".card");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => Boolean(window.__fsmMap && window.__fsmMap.loaded()), undefined, { timeout: 35_000 });
  await page.waitForTimeout(1200);
}

type Pt = { x: number; y: number; id: string };

/** Segnaposto visibili nella striscia di mappa, in coordinate pagina (non mappa). */
async function visibleMarkers(page: Page): Promise<Pt[]> {
  return page.evaluate(() => {
    const m = window.__fsmMap!;
    const rect = document.querySelector("#map")!.getBoundingClientRect();
    const sheet = document.querySelector(".sheet")?.getBoundingClientRect();
    const top = sheet ? sheet.top : window.innerHeight;
    const features = m.queryRenderedFeatures({ layers: ["venues-points"] });
    const points = features
      .map((feature) => {
        const coordinates = (feature.geometry as unknown as { coordinates: [number, number] }).coordinates;
        const point = m.project(coordinates);
        return { x: Math.round(rect.left + point.x), y: Math.round(rect.top + point.y), id: String(feature.properties?.id ?? "") };
      })
      .filter((point) => point.y > rect.top + 290 && point.y < top - 36 && point.x > rect.left + 70 && point.x < rect.right - 70);
    const unique: Pt[] = [];
    for (const point of points) if (!unique.some((other) => other.id === point.id)) unique.push(point);
    return unique;
  });
}

/** Segnaposto isolato (nessun altro entro 48 px) in coordinate pagina. */
async function isolatedMarker(page: Page): Promise<Pt | null> {
  return page.evaluate(() => {
    const m = window.__fsmMap!;
    const rect = document.querySelector("#map")!.getBoundingClientRect();
    const features = m.queryRenderedFeatures({ layers: ["venues-points"] });
    const pts = features.map((feature) => {
      const coordinates = (feature.geometry as unknown as { coordinates: [number, number] }).coordinates;
      const p = m.project(coordinates);
      return { x: Math.round(rect.left + p.x), y: Math.round(rect.top + p.y), id: String(feature.properties?.id ?? "") };
    });
    const inside = pts.filter((p) => p.y > rect.top + 310 && p.y < rect.top + 690 && p.x > rect.left + 100 && p.x < rect.right - 100);
    for (const p of inside) {
      const others = pts.filter((q) => q.id !== p.id);
      if (others.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 48)) return p;
    }
    return null;
  });
}

test.describe("Rifinitura UI: segnaposto, transizioni, placeholder", () => {
  test("telefono: segnaposto più grandi e area di tocco ampia; su desktop restano compatti", async ({ browser }) => {
    // ---- telefono (touch, 390×844) ----
    const mobile = await newPage(browser, { width: 390, height: 844, touch: true, reduced: true });
    try {
      await mobile.page.goto(ORIGIN() + "/#/mappa");
      await ready(mobile.page);
      const geometry = await mobile.page.evaluate(() => {
        const m = window.__fsmMap!;
        return {
          radius: JSON.stringify(m.getPaintProperty("venues-points", "circle-radius")),
          halo: JSON.stringify(m.getPaintProperty("venues-halo", "circle-radius")),
          stroke: m.getPaintProperty("venues-points", "circle-stroke-width"),
          labelSize: JSON.stringify(m.getLayoutProperty("venues-labels", "text-size")),
          poiRadius: m.getPaintProperty("pois-points", "circle-radius"),
        };
      });
      expect(geometry.radius, "segnaposto da 10,5 px (13 selezionato) su telefono").toContain("10.5");
      expect(geometry.radius, "selezione più evidente").toContain("13");
      expect(geometry.halo, "alone più ampio su telefono").toContain("16");
      expect(geometry.stroke, "bordo più marcato su telefono").toBe(2.8);
      expect(geometry.labelSize, "etichette più leggibili su telefono").toContain("11.5");
      expect(geometry.poiRadius, "POI più grandi su telefono").toBe(6);

      // Tocco a ~25 px dal centro del segnaposto: fuori dal vecchio raggio utile
      // (~17 px = bbox 9 + raggio 7 + bordo), dentro la nuova area di tocco (~38 px).
      const markers = await visibleMarkers(mobile.page);
      expect(markers.length, "almeno un segnaposto visibile sopra il foglio").toBeGreaterThan(0);
      const target = markers[0]!;
      await mobile.page.mouse.click(target.x + 22, target.y + 12);
      await expect(mobile.page.locator(".detail")).toBeVisible({ timeout: 8_000 });
      await expect(mobile.page.locator(".detail-title")).not.toBeEmpty();
    } finally {
      await mobile.close();
    }

    // ---- desktop (mouse, 1440×900): segnaposto compatti e tocco preciso ----
    const desktop = await newPage(browser, { width: 1440, height: 900, touch: false, reduced: true });
    try {
      await desktop.page.goto(ORIGIN() + "/#/mappa");
      await ready(desktop.page);
      const geometry = await desktop.page.evaluate(() => {
        const m = window.__fsmMap!;
        return {
          radius: JSON.stringify(m.getPaintProperty("venues-points", "circle-radius")),
          stroke: m.getPaintProperty("venues-points", "circle-stroke-width"),
        };
      });
      expect(geometry.radius, "segnaposto compatti su desktop").toContain("7");
      expect(geometry.radius).not.toContain("10.5");
      expect(geometry.stroke).toBe(2);

      const target = (await isolatedMarker(desktop.page)) ?? (await visibleMarkers(desktop.page))[0];
      expect(target, "segnaposto desktop visibile").toBeTruthy();
      const dt = target!;
      await desktop.page.mouse.click(dt.x + 26, dt.y + 14);
      await desktop.page.waitForTimeout(700);
      expect(await desktop.page.locator(".detail").count(), "su desktop il clic a ~30 px non apre la scheda").toBe(0);
      await desktop.page.mouse.click(dt.x, dt.y);
      await expect(desktop.page.locator(".detail")).toBeVisible({ timeout: 8_000 });
    } finally {
      await desktop.close();
    }
  });

  test("transizioni: segmentato scorrevole, tab animata, ingresso scheda, hover schede; riduci-movimento azzera", async ({ browser }) => {
    const desktop = await newPage(browser, { width: 1440, height: 900, touch: false, reduced: false });
    try {
      const page = desktop.page;
      await page.goto(ORIGIN() + "/#/sede/biblioteca-lettere");
      await page.waitForSelector(".detail");
      await page.waitForTimeout(1100);

      const open = await page.evaluate(() => {
        const g = (selector: string, pseudo: string | null = null) => {
          const element = document.querySelector(selector);
          return element ? getComputedStyle(element, pseudo) : null;
        };
        return {
          titleAnimation: g(".detail-title")?.animationName,
          heroAnimation: g(".hero img")?.animationName,
          heroRadius: g(".hero")?.borderBottomLeftRadius,
          segThumb: g(".segmented", "::before")?.transform,
          segThumbWidth: g(".segmented", "::before")?.width,
          tabPill: g(".tab[aria-current]", "::before")?.animationName,
          tabPillDisplay: g(".tab[aria-current]", "::before")?.display,
          tabActiveBg: g(".tab[aria-current]")?.backgroundColor,
        };
      });
      expect(open.titleAnimation, "ingresso progressivo del titolo").toBe("rise-in");
      expect(open.heroAnimation, "zoom leggero della foto hero").toBe("hero-in");
      expect(open.heroRadius, "hero con angoli inferiori arrotondati").toBe("22px");
      // In colonna la tab attiva e una superficie tenue (niente pillola animata).
      expect(open.tabPillDisplay, "in colonna niente barretta animata").toBe("none");
      expect(open.tabActiveBg, "tab attiva in colonna con sfondo tenue").toBe("rgb(243, 237, 228)");
      expect(open.segThumb, "cursore del segmentato presente").not.toBeNull();
      expect(open.segThumbWidth).not.toBe("auto");

      const before = open.segThumb;
      await page.getByRole("tab", { name: "Valutazione" }).click();
      await page.waitForTimeout(650);
      const after = await page.evaluate(() => {
        const seg = document.querySelector(".segmented");
        return seg ? getComputedStyle(seg, "::before").transform : null;
      });
      expect(after, "il cursore del segmentato scorre sulla seconda voce").not.toBe(before);
      expect(after ?? "", "traslazione orizzontale del cursore (diversi px)").toMatch(/matrix\(1, 0, 0, 1, [1-9][0-9]{1,3}/);

      // Hover sulle schede (solo desktop): sollevamento di 2 px.
      await page.goto(ORIGIN() + "/#/mappa");
      await ready(page);
      const card = page.locator(".card").first();
      const cardStyle = () => card.evaluate((element) => { const cs = getComputedStyle(element); return { transform: cs.transform, border: cs.borderTopColor, bg: cs.backgroundColor }; });
      const beforeHover = await cardStyle();
      await card.hover();
      await page.waitForTimeout(450);
      const afterHover = await cardStyle();
      expect(beforeHover.transform, "scheda a riposo senza trasformazione").toBe("none");
      expect(beforeHover.border, "bordo a riposo").toBe("rgb(233, 224, 213)");
      expect(afterHover.border, "hover: bordo piu marcato").toBe("rgb(217, 204, 188)");
      expect(afterHover.bg, "hover: superficie tenue").toBe("rgb(243, 237, 228)");
      expect(afterHover.transform, "niente sollevamento (hover sobrio)").toBe("none");

      // Riduci-movimento: animazioni e transizioni azzerate.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(ORIGIN() + "/#/sede/biblioteca-lettere");
      await page.waitForSelector(".detail");
      await page.waitForTimeout(600);
      const reduced = await page.evaluate(() => {
        const title = document.querySelector(".detail-title");
        const seg = document.querySelector(".segmented");
        return {
          animationDuration: title ? getComputedStyle(title).animationDuration : null,
          transitionDuration: seg ? getComputedStyle(seg, "::before").transitionDuration : null,
        };
      });
      expect(parseFloat(reduced.animationDuration ?? "1"), "animazione praticamente istantanea con riduci-movimento").toBeLessThan(0.01);
      expect(reduced.transitionDuration, "nessuna transizione con riduci-movimento").toBe("0s");
    } finally {
      await desktop.close();
    }
  });

  test("tema scuro: placeholder foto leggibile (non più chiaro su scuro) e vetro del foglio", async ({ browser }) => {
    const dark = await newPage(browser, { width: 390, height: 844, touch: true, dark: true, reduced: true });
    try {
      const page = dark.page;
      await page.route((url) => url.hostname.endsWith("openfreemap.org"), (route) => route.abort());
      await page.goto(ORIGIN() + "/#/mappa");
      await page.waitForSelector(".card");
      await page.waitForTimeout(500);

      const placeholder = await page.evaluate(() => {
        const element = document.querySelector(".card-photo-empty");
        if (!element) return null;
        const style = getComputedStyle(element);
        return { color: style.color, background: style.backgroundColor, backgroundImage: style.backgroundImage, theme: document.documentElement.dataset.theme };
      });
      expect(placeholder, "almeno una scheda senza foto (placeholder)").not.toBeNull();
      expect(placeholder!.theme).toBe("dark");
      // Placeholder piatto (niente gradiente): superficie tenue + icona in --muted.
      expect(placeholder!.backgroundImage, "placeholder piatto, senza gradiente").toBe("none");
      expect(placeholder!.color, "icona del placeholder in --muted").toBe("rgb(169, 158, 144)");
      expect(placeholder!.background, "sfondo del placeholder in --surface-2").toBe("rgb(40, 37, 32)");

      // Contrasto icona/fondo del placeholder (gradiente scuro ~#33251e → #3a241c).
      const parse = (value: string): [number, number, number] => {
        const match = value.match(/rgba?\(([^)]+)\)/);
        const parts = (match?.[1] ?? "0,0,0").split(",").map((x) => parseFloat(x.trim()));
        return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
      };
      const luminance = (rgb: [number, number, number]): number => {
        const f = (v: number) => { const n = v / 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
      };
      const fg = parse(placeholder!.color);
      const bg = parse(placeholder!.background);
      const ratio = (Math.max(luminance(fg), luminance(bg)) + 0.05) / (Math.min(luminance(fg), luminance(bg)) + 0.05);
      expect(ratio, "contrasto icona del placeholder nel tema scuro (>= 4,5)").toBeGreaterThanOrEqual(4.5);

      // Foglio solido (design v3): niente vetro ne blur, superficie --surface.
      const sheet = await page.evaluate(() => {
        const element = document.querySelector(".sheet");
        if (!element) return null;
        const style = getComputedStyle(element) as CSSStyleDeclaration & { webkitBackdropFilter?: string };
        return { background: style.backgroundColor, backdrop: style.backdropFilter || style.webkitBackdropFilter || "", border: style.borderTopColor };
      });
      expect(sheet?.background, "foglio solido in --surface (dark)").toBe("rgb(32, 30, 27)");
      expect(sheet?.backdrop, "niente blur sul foglio").toBe("none");
      expect(sheet?.border, "hairline superiore").toBe("rgb(58, 53, 46)");

      // Tab attiva in overlay: barretta terracotta animata (dark: --brick #e08a6c).
      const tabActive = await page.evaluate(() => {
        const element = document.querySelector(".tab[aria-current]");
        if (!element) return null;
        const cs = getComputedStyle(element, "::before");
        return { anim: cs.animationName, bg: cs.backgroundColor };
      });
      expect(tabActive?.anim, "barretta della tab attiva animata").toBe("tab-pop");
      expect(tabActive?.bg, "barretta in terracotta (dark)").toBe("rgb(224, 138, 108)");
    } finally {
      await dark.close();
    }
  });
});
