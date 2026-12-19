import { test, expect, type Browser, type Page } from "@playwright/test";
import sharp from "sharp";

declare global {
  interface Window {
    __fsmMap?: import("maplibre-gl").Map;
  }
}

/**
 * Mappa colorata e 3D visibile (revisione 10).
 *
 * - Palette: acqua azzurra, parchi verdi, tetti terracotta, strade ambra,
 *   punti di interesse colorati per categoria, etichette con contrasto >= 4,5:1.
 * - 3D: edifici più alti (render_height x 1,4, minimo 7 m), pieni e terracotta,
 *   con verifica a PIXEL che in 3D compaiano molti più pixel di tetto rispetto
 *   al 2D (dove il layer building-3d e nascosto).
 * Le prove creano i propri contesti (chiaro/scuro, 390/1440) per non dipendere
 * dal profilo; ogni pixel viene letto dallo screenshot reale della pagina.
 */

const ORIGIN = () => String(test.info().project.use.baseURL ?? "http://127.0.0.1:8791");

type RGB = [number, number, number];

const hex = (value: string): RGB => {
  const v = value.replace("#", "");
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};

const hsv = ([r, g, b]: RGB): { h: number; s: number; v: number } => {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
};

const luminance = (value: string): number => {
  const [r, g, b] = hex(value).map((c) => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (fg: string, bg: string): number => {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

async function openMap(browser: Browser, options: { width: number; height: number; touch?: boolean; dark?: boolean }): Promise<{ page: Page; close: () => Promise<void> }> {
  const context = await browser.newContext({
    viewport: { width: options.width, height: options.height },
    deviceScaleFactor: 1,
    hasTouch: Boolean(options.touch),
    isMobile: Boolean(options.touch),
    colorScheme: options.dark ? "dark" : "light",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(ORIGIN() + "/#/mappa");
  await page.waitForSelector(".card");
  await page.waitForFunction(() => {
    const m = window.__fsmMap;
    return Boolean(m && m.loaded() && m.areTilesLoaded());
  }, undefined, { timeout: 35_000 });
  await page.waitForTimeout(1300);
  return { page, close: () => context.close() };
}

interface RegionStats {
  sat: number;
  terra: number;
}

/** Saturazione media e quota di pixel "terracotta" (hue 8-42, sat >= 0.30, v >= vMin) in una regione. */
async function regionStats(png: Buffer, box: { left: number; top: number; width: number; height: number }, vMin: number): Promise<RegionStats> {
  const { data, info } = await sharp(png).extract(box).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const channels = info.channels;
  let satSum = 0, terra = 0, total = 0;
  for (let i = 0; i + channels <= data.length; i += channels) {
    const r = data[i] ?? 0, g = data[i + 1] ?? 0, b = data[i + 2] ?? 0;
    const c = hsv([r, g, b]);
    satSum += c.s;
    if (c.h >= 8 && c.h <= 42 && c.s >= 0.3 && c.v >= vMin) terra += 1;
    total += 1;
  }
  return { sat: satSum / total, terra: (100 * terra) / total };
}

test.describe("Mappa colorata e 3D visibile", () => {
  test("palette colorata: acqua azzurra, parchi verdi, tetti terracotta, strade ambra, POI per categoria; etichette leggibili", async ({ browser }) => {
    const expected = {
      light: {
        bg: "#f7f0e2", water: "#9fd0ec", park: "#c3e0ad", building: "#f0d6b4", roadMajor: "#f9d38f", roadPrimary: "#ffedc2",
        hospital: "#f8dde1", school: "#f7e7bd", poi: ["#c0563a", "#2f7f93", "#4f9440", "#cc5a70"],
        labels: { water: ["#1f6285", "#eaf6fc"], park: ["#33682f", "#eef7e6"], roadMajor: ["#5b452e", "#fff9ea"], roadMinor: ["#6a543c", "#fff9ea"], suburb: ["#6a5238", "#fff9ea"], city: ["#3d2f21", "#fff9ea"], poi: ["#6a5846", "#fff9ea"] },
        minSat: 0.11, satWater: 0.28, satPark: 0.2, satRoad: 0.35,
      },
      dark: {
        bg: "#101820", water: "#12465f", park: "#1a3a27", building: "#3d3229", roadMajor: "#8a6a36", roadPrimary: "#5f5138",
        hospital: "#33222d", school: "#322b1c", poi: ["#f08a5f", "#5fc3dd", "#7fd06a", "#f08aa0"],
        labels: { water: ["#a6d8ee", "#0b1c26"], park: ["#a9d49a", "#10251a"], roadMajor: ["#e6dccb", "#1a1916"], roadMinor: ["#d2c8b6", "#1a1916"], suburb: ["#d6ccbd", "#1a1916"], city: ["#f2ecdf", "#1a1916"], poi: ["#d6ccbd", "#1a1916"] },
        minSat: 0.18, satWater: 0.6, satPark: 0.45, satRoad: 0.5,
      },
    };

    for (const dark of [false, true]) {
      const exp = dark ? expected.dark : expected.light;
      const view = dark ? "scuro" : "chiaro";
      const { page, close } = await openMap(browser, { width: 390, height: 844, touch: true, dark });
      try {
        const map = await page.evaluate(() => {
          const m = window.__fsmMap!;
          const gp = m as unknown as { getPaintProperty: (layer: string, prop: string) => unknown };
          const p = (layer: string, prop: string): unknown => gp.getPaintProperty(layer, prop);
          return {
            bg: p("background", "background-color"),
            water: p("water", "fill-color"),
            park: p("park", "fill-color"),
            building: p("building", "fill-color"),
            roadMajor: p("road_major", "line-color"),
            roadPrimary: p("road_primary", "line-color"),
            hospital: p("landuse_hospital", "fill-color"),
            school: p("landuse_school", "fill-color"),
            poi: JSON.stringify(p("poi-dot", "circle-color")),
            labels: {
              water: [p("water_name_label", "text-color"), p("water_name_label", "text-halo-color")],
              park: [p("park_label", "text-color"), p("park_label", "text-halo-color")],
              roadMajor: [p("road_label_major", "text-color"), p("road_label_major", "text-halo-color")],
              roadMinor: [p("road_label_minor", "text-color"), p("road_label_minor", "text-halo-color")],
              suburb: [p("place_suburb", "text-color"), p("place_suburb", "text-halo-color")],
              city: [p("place_city", "text-color"), p("place_city", "text-halo-color")],
              poi: [p("poi-label", "text-color"), p("poi-label", "text-halo-color")],
            },
          };
        });

        // Colori esatti della tavolozza (documentati in docs/QA.md §15).
        expect(map.bg, "fondo mappa " + view).toBe(exp.bg);
        expect(map.water, "acqua " + view).toBe(exp.water);
        expect(map.park, "parchi " + view).toBe(exp.park);
        expect(map.building, "edifici 2D " + view).toBe(exp.building);
        expect(map.roadMajor, "strade principali " + view).toBe(exp.roadMajor);
        expect(map.roadPrimary, "strade primarie " + view).toBe(exp.roadPrimary);
        expect(map.hospital, "ospedale " + view).toBe(exp.hospital);
        expect(map.school, "scuole " + view).toBe(exp.school);

        // Colori davvero colorati (non grigi) e con tonalità distinte.
        const w = hsv(hex(exp.water)), p = hsv(hex(exp.park)), r = hsv(hex(exp.roadMajor));
        expect(w.s, "saturazione acqua " + view).toBeGreaterThanOrEqual(exp.satWater);
        expect(p.s, "saturazione parchi " + view).toBeGreaterThanOrEqual(exp.satPark);
        expect(r.s, "saturazione strade principali " + view).toBeGreaterThanOrEqual(exp.satRoad);
        expect(Math.abs(w.h - p.h), "acqua e parchi hanno tonalità diverse (" + view + ")").toBeGreaterThan(45);
        expect(Math.abs(w.h - r.h), "acqua e strade hanno tonalità diverse (" + view + ")").toBeGreaterThan(60);

        // POI colorati per categoria (match su class).
        expect(map.poi).toContain('"match"');
        for (const cls of ["school", "university", "library", "park", "hospital", "railway", "museum"]) expect(map.poi, "classe POI " + cls).toContain('"' + cls + '"');
        for (const color of exp.poi) expect(map.poi, "colore POI " + color + " (" + view + ")").toContain(color);

        // Etichette: testo su alone >= 4,5:1 in entrambi i temi.
        for (const [name, pair] of Object.entries(map.labels)) {
          const ratio = contrast(pair[0] as string, pair[1] as string);
          expect(ratio, "contrasto etichetta " + name + " (" + view + ")").toBeGreaterThanOrEqual(4.5);
        }

        // Pixel: la mappa 2D è più colorata (saturazione media reale).
        const shot = await page.screenshot();
        const stats = await regionStats(shot, { left: 10, top: 240, width: 310, height: 300 }, dark ? 0.35 : 0.45);
        expect(stats.sat, "saturazione media della mappa 2D " + view).toBeGreaterThanOrEqual(exp.minSat);
        expect(stats.terra, "in 2D non ci sono tetti 3D terracotta (" + view + ")").toBeLessThanOrEqual(1.2);
      } finally {
        await close();
      }
    }
  });

  test("3D: edifici terracotta, alti (render_height x 1,4, min 7 m) e pieni; i pixel di tetto crescono di almeno 10x rispetto al 2D", async ({ browser }) => {
    const cases = [
      { name: "390 chiaro", width: 390, height: 844, touch: true, dark: false, box: { left: 10, top: 240, width: 310, height: 300 }, minBuildings: 150, minTerra: 5, minSat: 0.22, ramp: ["#fbe7c8", "#e9ab6f", "#bb5f2e"] },
      { name: "1440 chiaro", width: 1440, height: 900, touch: false, dark: false, box: { left: 430, top: 20, width: 950, height: 860 }, minBuildings: 250, minTerra: 4, minSat: 0.18, ramp: ["#fbe7c8", "#e9ab6f", "#bb5f2e"] },
      { name: "390 scuro", width: 390, height: 844, touch: true, dark: true, box: { left: 10, top: 240, width: 310, height: 300 }, minBuildings: 150, minTerra: 20, minSat: 0.4, ramp: ["#7a5236", "#c67c46", "#f5b273"] },
      { name: "1440 scuro", width: 1440, height: 900, touch: false, dark: true, box: { left: 430, top: 20, width: 950, height: 860 }, minBuildings: 250, minTerra: 20, minSat: 0.4, ramp: ["#7a5236", "#c67c46", "#f5b273"] },
    ];

    for (const c of cases) {
      const { page, close } = await openMap(browser, c);
      try {
        const vMin = c.dark ? 0.35 : 0.45;
        const before = await regionStats(await page.screenshot(), c.box, vMin);
        expect(before.terra, "in 2D il layer 3D è nascosto: niente pixel terracotta (" + c.name + ")").toBeLessThanOrEqual(1.2);

        await page.locator(".map-3d-btn").click();
        await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 0) >= 55, undefined, { timeout: 10_000 });
        await page.waitForFunction(() => {
          const m = window.__fsmMap;
          return Boolean(m && m.loaded() && m.areTilesLoaded());
        }, undefined, { timeout: 15_000 }).catch(() => {});
        await page.waitForTimeout(1100);
        // Il suggerimento 3D (6 s) non deve finire nello scatto: su CI lenta puo
        // essere ancora visibile quando si fotografa la mappa inclinata.
        await expect(page.locator(".toast")).toHaveCount(0, { timeout: 16_000 });

        const state = await page.evaluate(() => {
          const m = window.__fsmMap!;
          return {
            pitch: Math.round(m.getPitch()),
            zoom: Number(m.getZoom().toFixed(2)),
            buildings: m.queryRenderedFeatures({ layers: ["building-3d"] }).length,
            visible: m.getLayoutProperty("building-3d", "visibility"),
            height: JSON.stringify(m.getPaintProperty("building-3d", "fill-extrusion-height")),
            opacity: m.getPaintProperty("building-3d", "fill-extrusion-opacity"),
            vertical: m.getPaintProperty("building-3d", "fill-extrusion-vertical-gradient"),
            ramp: JSON.stringify(m.getPaintProperty("building-3d", "fill-extrusion-color")),
          };
        });
        expect(state.pitch, "pitch 57 (" + c.name + ")").toBeGreaterThanOrEqual(56);
        expect(state.zoom, "zoom 3D >= 15,2 (" + c.name + ")").toBeGreaterThanOrEqual(15.2);
        expect(state.visible, "layer building-3d visibile (" + c.name + ")").toBe("visible");
        expect(state.buildings, "edifici estrusi (" + c.name + ")").toBeGreaterThanOrEqual(c.minBuildings);
        expect(state.height, "altezza da render_height, esagerata 1,4x, minimo 7 m (" + c.name + ")").toContain("render_height");
        expect(state.height).toContain('"max",7');
        expect(state.height).toContain("1.4");
        expect(state.opacity, "edifici pieni, non trasparenti (" + c.name + ")").toBe(1);
        expect(state.vertical, "gradiente verticale (" + c.name + ")").toBe(true);
        for (const stop of c.ramp) expect(state.ramp, "rampa terracotta " + stop + " (" + c.name + ")").toContain(stop);

        const after = await regionStats(await page.screenshot(), c.box, vMin);
        expect(after.terra, "tetti terracotta visibili in 3D, % della mappa (" + c.name + ")").toBeGreaterThanOrEqual(c.minTerra);
        expect(after.terra, "il 3D aggiunge almeno 10x i pixel di tetto rispetto al 2D (" + c.name + ")").toBeGreaterThan(Math.max(1.5, before.terra * 10));
        expect(after.sat, "saturazione in 3D (" + c.name + ")").toBeGreaterThanOrEqual(c.minSat);
      } finally {
        await close();
      }
    }
  });
});
