import { test, expect, type Browser, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

/**
 * Monumenti 3D (revisione 11): modelli GLB modellati con Blender 4.2 LTS da
 * footprint e altezze OpenStreetMap, disegnati con un custom layer
 * MapLibre + Three.js.
 *
 * Le prove verificano: il layer esiste solo in 3D; i 5 modelli vengono
 * caricati e resi nella posizione geografica reale (differenza a pixel tra
 * "visibili" e "nascosti" centrata sui punti proiettati dei monumenti);
 * i GLB sono validi e coerenti con altezze/footprint; in caso di errore di
 * rete la mappa resta funzionante (fallback).
 */

const ORIGIN = () => String(test.info().project.use.baseURL ?? "http://127.0.0.1:8791");

interface LandmarksHookShape {
  ready: boolean;
  count: number;
  layerId: string;
  error: string | null;
  ids: string[];
  visible: boolean;
  setVisible: (visible: boolean) => void;
}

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
  await page.waitForFunction(() => Boolean(window.__fsmMap && window.__fsmMap.loaded()), undefined, { timeout: 35_000 });
  await page.waitForTimeout(1400);
  return { page, close: () => context.close() };
}

const hook = (page: Page) =>
  page.evaluate(() => {
    const h = (window as unknown as { __fsmLandmarks?: LandmarksHookShape }).__fsmLandmarks;
    const m = window.__fsmMap;
    return {
      hook: h ? { ready: h.ready, count: h.count, error: h.error, ids: h.ids, visible: h.visible } : null,
      layer: Boolean(m?.getLayer("landmarks-3d")),
    };
  });

const landmarksScreen = (page: Page) =>
  page.evaluate(() => {
    const m = window.__fsmMap!;
    const rect = m.getCanvas().getBoundingClientRect();
    const coords: Record<string, [number, number]> = {
      castello: [11.6194228, 44.8375617],
      duomo: [11.6203964, 44.8355676],
      diamanti: [11.6210704, 44.8421585],
      ragione: [11.619504, 44.835166],
      municipale: [11.6188716, 44.8363856],
    };
    const out: Record<string, [number, number]> = {};
    for (const [id, c] of Object.entries(coords)) {
      const p = m.project(c);
      out[id] = [rect.left + p.x, rect.top + p.y];
    }
    return out;
  });

interface DiffStats {
  pixels: number;
  centroid: [number, number];
  nearExpected: number;
  castelloRegion: number;
  noise: number;
}

/** Conta i pixel che differiscono in modo netto tra due PNG (somma RGB > 40). */
async function countDiff(a: Buffer, b: Buffer): Promise<number> {
  const pa = await sharp(a).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pb = await sharp(b).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const ch = pa.info.channels;
  let count = 0;
  for (let i = 0; i + ch <= pa.data.length; i += ch) {
    const delta = Math.abs((pa.data[i] ?? 0) - (pb.data[i] ?? 0)) + Math.abs((pa.data[i + 1] ?? 0) - (pb.data[i + 1] ?? 0)) + Math.abs((pa.data[i + 2] ?? 0) - (pb.data[i + 2] ?? 0));
    if (delta > 40) count += 1;
  }
  return count;
}

/**
 * Scatta finche due frame consecutivi non sono stabili (le tessere della mappa
 * possono ancora caricare su CI lenta): restituisce i due frame e il rumore
 * residuo. Il rumore viene poi escluso dal conteggio dei modelli.
 */
async function stableFrames(page: Page): Promise<{ a: Buffer; b: Buffer; noise: number }> {
  let a = await page.screenshot();
  let noise = Number.POSITIVE_INFINITY;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await page.waitForTimeout(600);
    const b = await page.screenshot();
    noise = await countDiff(a, b);
    if (noise <= 120) return { a, b, noise };
    a = b;
  }
  return { a, b: a, noise };
}

/**
 * Pixel dei modelli = differenza "visibili vs nascosti" (on/off) escludendo i
 * pixel in movimento tra i due frame stabili (maschera di rumore): così il
 * conteggio, il centroide e la copertura non risentono del caricamento tessere.
 */
async function diffStats(on: Buffer, off: Buffer, stableA: Buffer, stableB: Buffer, points: Record<string, [number, number]>, castelloRegion: { x0: number; y0: number; x1: number; y1: number }): Promise<DiffStats> {
  const a = await sharp(on).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const b = await sharp(off).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const na = await sharp(stableA).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const nb = await sharp(stableB).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const ch = a.info.channels;
  const w = a.info.width;
  let count = 0, sx = 0, sy = 0, near = 0, region = 0, noise = 0;
  const pts = Object.values(points);
  const sum = (buf: Buffer, i: number) => Math.abs((buf[i] ?? 0) - (buf[i + 1] ?? 0)) + Math.abs((buf[i + 1] ?? 0) - (buf[i + 2] ?? 0));
  for (let i = 0, p = 0; i + ch <= a.data.length; i += ch, p += 1) {
    // rumore: differenza tra i due frame stabili (tessere/animazioni)
    const n0 = na.data[i] ?? 0, n1 = na.data[i + 1] ?? 0, n2 = na.data[i + 2] ?? 0;
    const m0 = nb.data[i] ?? 0, m1 = nb.data[i + 1] ?? 0, m2 = nb.data[i + 2] ?? 0;
    const dnoise = Math.abs(n0 - m0) + Math.abs(n1 - m1) + Math.abs(n2 - m2);
    if (dnoise > 40) noise += 1;
    const delta = Math.abs((a.data[i] ?? 0) - (b.data[i] ?? 0)) + Math.abs((a.data[i + 1] ?? 0) - (b.data[i + 1] ?? 0)) + Math.abs((a.data[i + 2] ?? 0) - (b.data[i + 2] ?? 0));
    if (delta <= 40) continue;
    if (dnoise > 30) continue; // pixel in movimento: non e un modello
    void sum;
    const x = p % w;
    const y = Math.floor(p / w);
    count += 1;
    sx += x;
    sy += y;
    if (pts.some(([px, py]) => Math.hypot(px - x, py - y) <= 220)) near += 1;
    if (x >= castelloRegion.x0 && x <= castelloRegion.x1 && y >= castelloRegion.y0 && y <= castelloRegion.y1) region += 1;
  }
  return { pixels: count, centroid: [count ? sx / count : 0, count ? sy / count : 0], nearExpected: count ? near / count : 0, castelloRegion: region, noise };
}

test.describe("Monumenti 3D: modelli Blender nella mappa", () => {
  test("layer attivo solo in 3D, 5 modelli caricati e resi sui monumenti reali (pixel)", async ({ browser }) => {
    // ---- 1440×900 chiaro ----
    const desktop = await openMap(browser, { width: 1440, height: 900 });
    try {
      const page = desktop.page;
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });

      // Cache-busting dei modelli: i GLB devono essere chiesti con ?v=<sha1>,
      // altrimenti HTTP/SW (30 giorni) continuerebbero a servire il modello vecchio.
      const modelRequests: string[] = [];
      page.on("request", (request) => {
        const url = request.url();
        if (/\/models\/landmarks\/[^/]+\.glb/.test(url)) modelRequests.push(url);
      });

      const before = await hook(page);
      expect(before.hook, "in 2D non c e nessun modello 3D").toBeNull();
      expect(before.layer, "layer landmarks-3d assente in 2D").toBe(false);

      await page.locator(".map-3d-btn").click();
      await page.waitForFunction(() => {
        const h = (window as unknown as { __fsmLandmarks?: LandmarksHookShape }).__fsmLandmarks;
        return Boolean(h && h.ready);
      }, undefined, { timeout: 25_000 });
      await page.waitForTimeout(2600);
      // Il suggerimento 3D (6 s) non deve finire nei frame del test pixel:
      // su CI lenta puo essere ancora visibile quando si scatta.
      await expect(page.locator(".toast"), "suggerimento 3D sparito prima dei frame").toHaveCount(0, { timeout: 16_000 });

      const after = await hook(page);
      expect(after.hook?.ready, "hook dei monumenti pronto").toBe(true);
      expect(after.hook?.count, "5 modelli caricati").toBe(5);
      expect(after.hook?.ids).toEqual(["castello-estense", "cattedrale-san-giorgio", "palazzo-diamanti", "palazzo-della-ragione", "palazzo-municipale"]);
      expect(after.hook?.error, "nessun errore di caricamento").toBeNull();
      expect(modelRequests.length, "GLB richiesti con URL versionato").toBeGreaterThanOrEqual(5);
      for (const url of modelRequests) {
        expect(url, "cache-busting ?v=<sha1> sul GLB: " + url).toMatch(/\.glb\?v=[0-9a-f]{12}$/);
      }
      expect(after.layer, "layer landmarks-3d presente in 3D").toBe(true);
      const styleLayer = await page.evaluate(() => {
        const l = window.__fsmMap!.getLayer("landmarks-3d") as { type?: string; renderingMode?: string; implementation?: { renderingMode?: string } } | undefined;
        return l ? { type: l.type, renderingMode: l.implementation?.renderingMode ?? l.renderingMode } : null;
      });
      expect(styleLayer?.type, "custom layer MapLibre").toBe("custom");
      expect(styleLayer?.renderingMode, "renderingMode 3d").toBe("3d");

      const points = await landmarksScreen(page);
      // Attende tessere ferme e scatta due frame stabili: il rumore residuo
      // viene escluso dal conteggio dei modelli (robusto su CI lenta).
      await page.waitForFunction(() => { const m = window.__fsmMap; return Boolean(m && m.loaded() && m.areTilesLoaded()); }, undefined, { timeout: 15_000 }).catch(() => undefined);
      const frames = await stableFrames(page);
      const on = frames.b;
      await page.evaluate(() => (window as unknown as { __fsmLandmarks: LandmarksHookShape }).__fsmLandmarks.setVisible(false));
      await page.waitForTimeout(800);
      const off = await page.screenshot();
      await page.evaluate(() => (window as unknown as { __fsmLandmarks: LandmarksHookShape }).__fsmLandmarks.setVisible(true));
      await page.waitForTimeout(400);

      const castello = points.castello!;
      const stats = await diffStats(on, off, frames.a, frames.b, points, { x0: castello[0] - 110, y0: castello[1] - 100, x1: castello[0] + 110, y1: castello[1] + 80 });
      const mean: [number, number] = [
        Object.values(points).reduce((s, p) => s + p[0], 0) / 5,
        Object.values(points).reduce((s, p) => s + p[1], 0) / 5,
      ];
      expect(frames.noise, "frame stabili prima dello scatto (rumore residuo)").toBeLessThanOrEqual(240);
      expect(stats.pixels, "i modelli aggiungono molti pixel visibili (1440)").toBeGreaterThanOrEqual(1600);
      expect(Math.hypot(stats.centroid[0] - mean[0], stats.centroid[1] - mean[1]), "i pixel dei modelli sono centrati sui monumenti proiettati").toBeLessThan(120);
      expect(stats.nearExpected, "almeno il 75% dei pixel dei modelli e entro 220 px da un monumento").toBeGreaterThanOrEqual(0.75);
      expect(stats.castelloRegion, "il Castello aggiunge pixel nella sua area").toBeGreaterThanOrEqual(200);

      // Tornando in pianta il layer viene rimosso.
      await page.locator(".map-3d-btn").click();
      await page.waitForTimeout(900);
      const afterOff = await hook(page);
      expect(afterOff.hook, "in 2D l hook dei monumenti viene rimosso").toBeNull();
      expect(afterOff.layer, "in 2D il layer viene rimosso").toBe(false);
      const pitch = await page.evaluate(() => Math.round(window.__fsmMap!.getPitch()));
      expect(pitch).toBe(0);
      expect(errors, "nessun errore console").toEqual([]);
    } finally {
      await desktop.close();
    }

    // ---- 390×844 scuro ----
    const mobile = await openMap(browser, { width: 390, height: 844, touch: true, dark: true });
    try {
      const page = mobile.page;
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
      await page.locator(".map-3d-btn").click();
      await page.waitForFunction(() => {
        const h = (window as unknown as { __fsmLandmarks?: LandmarksHookShape }).__fsmLandmarks;
        return Boolean(h && h.ready);
      }, undefined, { timeout: 25_000 });
      await page.waitForTimeout(2600);
      // Il suggerimento 3D (6 s) non deve finire nei frame del test pixel:
      // su CI lenta puo essere ancora visibile quando si scatta.
      await expect(page.locator(".toast"), "suggerimento 3D sparito prima dei frame").toHaveCount(0, { timeout: 16_000 });
      const state = await hook(page);
      expect(state.hook?.count).toBe(5);
      expect(state.layer).toBe(true);
      const points = await landmarksScreen(page);
      await page.waitForFunction(() => { const m = window.__fsmMap; return Boolean(m && m.loaded() && m.areTilesLoaded()); }, undefined, { timeout: 15_000 }).catch(() => undefined);
      const frames = await stableFrames(page);
      const on = frames.b;
      await page.evaluate(() => (window as unknown as { __fsmLandmarks: LandmarksHookShape }).__fsmLandmarks.setVisible(false));
      await page.waitForTimeout(800);
      const off = await page.screenshot();
      const mean: [number, number] = [
        Object.values(points).reduce((s, p) => s + p[0], 0) / 5,
        Object.values(points).reduce((s, p) => s + p[1], 0) / 5,
      ];
      const stats = await diffStats(on, off, frames.a, frames.b, points, { x0: 0, y0: 0, x1: 1, y1: 1 });
      expect(frames.noise, "frame stabili a 390 (rumore residuo)").toBeLessThanOrEqual(240);
      expect(stats.pixels, "modelli visibili anche a 390 scuro").toBeGreaterThanOrEqual(800);
      expect(Math.hypot(stats.centroid[0] - mean[0], stats.centroid[1] - mean[1]), "centrati sui monumenti anche a 390").toBeLessThan(150);
      expect(stats.nearExpected).toBeGreaterThanOrEqual(0.75);
      expect(errors, "nessun errore console a 390").toEqual([]);
    } finally {
      await mobile.close();
    }
  });

  test("modelli precisi: GLB da Blender validi, altezze/footprint coerenti; fallback se i modelli non caricano", async ({ browser }) => {
    // ---- dati e file: modelli, manifest, sorgenti Blender ----
    const root = process.cwd();
    const manifest = JSON.parse(readFileSync(join(root, "public/models/landmarks/manifest.json"), "utf8")) as {
      totalTris: number; totalBytes: number;
      landmarks: Array<{ id: string; name: string; file: string; sha1?: string; origin: [number, number]; height: number; kind: string; tris: number; verts: number; glbBytes: number; bounds: { x: [number, number]; y: [number, number]; z: [number, number] }; osm: string[]; sources: { height: string; footprint: string } }>;
    };
    const data = JSON.parse(readFileSync(join(root, "data/landmarks.json"), "utf8")) as { landmarks: Array<{ id: string; origin: [number, number]; towers?: Array<{ name: string; height: number }>; moat?: unknown[] }> };
    expect(manifest.landmarks).toHaveLength(5);
    expect(manifest.landmarks.map((l) => l.id)).toEqual(["castello-estense", "cattedrale-san-giorgio", "palazzo-diamanti", "palazzo-della-ragione", "palazzo-municipale"]);

    const byId = Object.fromEntries(manifest.landmarks.map((l) => [l.id, l]));
    expect(byId["castello-estense"]!.height, "mura del Castello 19 m").toBe(19);
    expect(byId["cattedrale-san-giorgio"]!.height, "Duomo 21 m (OSM)").toBe(21);
    expect(byId["palazzo-diamanti"]!.height, "Diamanti 23 m (OSM)").toBe(23);
    expect(byId["palazzo-della-ragione"]!.height, "Ragione 16 m (stima dichiarata)").toBe(16);
    expect(byId["palazzo-municipale"]!.height, "Municipale 18 m (OSM)").toBe(18);

    // Torri e fossato da OSM: 4 torri a 34 m per il Castello, 2 per il Municipale, 1 per la Ragione.
    for (const id of ["castello-estense", "palazzo-municipale", "palazzo-della-ragione"]) {
      expect(byId[id]!.osm.join(" "), "riferimenti OSM per " + id).toContain("way/");
    }
    const castleData = data.landmarks.find((l) => l.id === "castello-estense")!;
    expect(castleData.towers?.map((t) => t.name)).toEqual(["Torre Marchesana", "Torre dei Leoni", "Torre di Santa Caterina", "Torre di San Paolo"]);
    expect(castleData.towers?.every((t) => t.height === 34)).toBe(true);
    expect(castleData.moat?.length, "fossato del Castello da OSM").toBe(1);
    expect(data.landmarks.find((l) => l.id === "palazzo-municipale")!.towers?.length).toBe(2);
    expect(data.landmarks.find((l) => l.id === "palazzo-della-ragione")!.towers?.length).toBe(1);

    // Geometria: altezze massime coerenti (torri 34 m + merlature, ecc.).
    expect(byId["castello-estense"]!.bounds.z[1], "torri 34 m + merlature").toBeGreaterThanOrEqual(34);
    expect(byId["castello-estense"]!.bounds.z[1]).toBeLessThanOrEqual(36);
    expect(byId["cattedrale-san-giorgio"]!.bounds.z[1]).toBeGreaterThanOrEqual(20.5);
    expect(byId["cattedrale-san-giorgio"]!.bounds.z[1]).toBeLessThanOrEqual(22);
    expect(byId["palazzo-diamanti"]!.bounds.z[1]).toBeGreaterThanOrEqual(22.5);
    expect(byId["palazzo-diamanti"]!.bounds.z[1]).toBeLessThanOrEqual(24);
    expect(byId["palazzo-della-ragione"]!.bounds.z[1], "Torre dei Ribelli 26 m + merlature").toBeGreaterThanOrEqual(26);
    expect(byId["palazzo-municipale"]!.bounds.z[1], "Torre della Vittoria 30 m + merlature").toBeGreaterThanOrEqual(30);
    // Dimensioni planimetriche plausibili (metri): Castello ~120 m, Duomo ~130 m, Diamanti ~65 m.
    const span = (b: { x: [number, number]; y: [number, number] }) => [b.x[1] - b.x[0], b.y[1] - b.y[0]];
    const [cw, ch] = span(byId["castello-estense"]!.bounds);
    expect(cw, "larghezza Castello (m)").toBeGreaterThan(90);
    expect(cw).toBeLessThan(150);
    expect(ch).toBeGreaterThan(90);
    expect(ch).toBeLessThan(170);
    // Origini dentro il centro storico di Ferrara.
    for (const l of manifest.landmarks) {
      expect(l.origin[0], "lat " + l.id).toBeGreaterThan(44.83);
      expect(l.origin[0]).toBeLessThan(44.846);
      expect(l.origin[1], "lon " + l.id).toBeGreaterThan(11.615);
      expect(l.origin[1]).toBeLessThan(11.626);
    }

    // Cache-busting: ogni modello ha lo sha1 (12 hex) del proprio GLB nel manifest.
    for (const l of manifest.landmarks) {
      expect(l.sha1, "sha1 (12 hex) nel manifest per " + l.id).toMatch(/^[0-9a-f]{12}$/);
    }

    // GLB: magic, JSON chunk, mesh/materiali, accessor POSITION; somma triangoli e byte.
    let tris = 0;
    let bytes = 0;
    for (const l of manifest.landmarks) {
      const file = join(root, "public", l.file);
      expect(existsSync(file), "GLB presente: " + l.file).toBe(true);
      const buf = readFileSync(file);
      expect(buf.subarray(0, 4).toString("ascii"), "magic glTF").toBe("glTF");
      expect(buf.readUInt32LE(4), "versione GLB 2").toBe(2);
      const jsonLength = buf.readUInt32LE(12);
      expect(buf.subarray(16, 20).toString("ascii"), "chunk JSON").toBe("JSON");
      const gltf = JSON.parse(buf.subarray(20, 20 + jsonLength).toString("utf8")) as { asset?: { version?: string }; meshes?: unknown[]; materials?: unknown[]; accessors?: Array<{ type?: string; componentType?: number; count?: number }>; nodes?: unknown[] };
      expect(gltf.asset?.version, "glTF 2.0: " + l.id).toBe("2.0");
      expect(gltf.meshes?.length, "mesh presenti: " + l.id).toBeGreaterThanOrEqual(1);
      expect(gltf.materials?.length, "materiali presenti: " + l.id).toBeGreaterThanOrEqual(3);
      const position = (gltf.accessors ?? []).find((a) => a.type === "VEC3" && (a.count ?? 0) > 0);
      expect(position, "accessor POSITION: " + l.id).toBeTruthy();
      expect(l.tris, "triangoli " + l.id).toBeGreaterThan(500);
      expect(l.tris, "triangoli " + l.id).toBeLessThan(14000);
      expect(l.glbBytes, "byte GLB " + l.id).toBe(buf.length);
      const sha1 = createHash("sha1").update(buf).digest("hex").slice(0, 12);
      expect(l.sha1, "sha1 del GLB combacia col manifest: " + l.id).toBe(sha1);
      tris += l.tris;
      bytes += l.glbBytes;
    }
    expect(manifest.totalTris, "totale triangoli").toBe(tris);
    expect(manifest.totalBytes, "totale byte").toBe(bytes);
    expect(manifest.totalTris, "complessita contenuta per il web").toBeGreaterThan(10000);
    expect(manifest.totalTris).toBeLessThan(40000);
    // Sorgenti Blender: script + .blend per ogni monumento.
    expect(existsSync(join(root, "scripts/blender/build_landmarks.py")), "script Blender versionato").toBe(true);
    for (const l of manifest.landmarks) {
      const blend = join(root, "models-src", l.id + ".blend");
      expect(existsSync(blend), ".blend sorgente: " + l.id).toBe(true);
      expect(statSync(blend).size, "dimensione .blend " + l.id).toBeGreaterThan(100_000);
    }

    // ---- fallback: modelli non raggiungibili -> la mappa resta viva ----
    // serviceWorkers bloccati: cosi il route di Playwright intercetta anche
    // manifest e GLB (con l SW attivo le richieste del worker non sono
    // intercettabili e i modelli arriverebbero dalla cache runtime).
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: "reduce", serviceWorkers: "block" });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
    await page.route("**/models/landmarks/**", (route) => route.abort());
    try {
      await page.goto(ORIGIN() + "/#/mappa");
      await page.waitForSelector(".card");
      await page.waitForFunction(() => Boolean(window.__fsmMap && window.__fsmMap.loaded()), undefined, { timeout: 35_000 });
      await page.waitForTimeout(1200);
      await page.locator(".map-3d-btn").click();
      await page.waitForFunction(() => {
        const h = (window as unknown as { __fsmLandmarks?: LandmarksHookShape }).__fsmLandmarks;
        return Boolean(h);
      }, undefined, { timeout: 20_000 });
      // Attende che la camera e le tessere 3D siano arrivate prima di contare gli edifici.
      await page.waitForFunction(() => {
        const m = window.__fsmMap;
        return Boolean(m && m.loaded() && m.areTilesLoaded() && Math.round(m.getPitch()) >= 55);
      }, undefined, { timeout: 15_000 }).catch(() => undefined);
      await page.waitForTimeout(900);
      const fallback = await page.evaluate(() => {
        const h = (window as unknown as { __fsmLandmarks?: LandmarksHookShape }).__fsmLandmarks;
        const m = window.__fsmMap!;
        return { ready: h?.ready, count: h?.count, error: h?.error, layer: Boolean(m.getLayer("landmarks-3d")), pitch: Math.round(m.getPitch()), buildings: m.queryRenderedFeatures({ layers: ["building-3d"] }).length };
      });
      expect(fallback.ready, "fallback: hook non pronto").toBe(false);
      expect(fallback.count).toBe(0);
      expect(fallback.error, "errore riportato nell hook").toBeTruthy();
      expect(fallback.layer, "nessun layer monumenti in fallback").toBe(false);
      expect(fallback.pitch, "la vista 3D funziona comunque").toBeGreaterThanOrEqual(56);
      expect(fallback.buildings, "edifici della mappa comunque estrusi").toBeGreaterThanOrEqual(120);
      expect(errors, "nessun errore JavaScript non gestito").toEqual([]);
    } finally {
      await context.close();
    }
  });
});
