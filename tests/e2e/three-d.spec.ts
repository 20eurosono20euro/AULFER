import { test, expect, type Page } from "@playwright/test";

declare global {
  interface Window {
    /** Hook di QA esposto da MapCanvas (vedi docs/QA.md). */
    __fsmMap?: import("maplibre-gl").Map;
  }
}

/**
 * Vista 3D: verifica reale su MapLibre (camera, layer, edifici, gesti) in tutti
 * i layout. I test dipendono dalla rete verso tiles.openfreemap.org per le
 * tessere e gli edifici; se il fornitore non e raggiungibile vengono saltati
 * con motivazione esplicita.
 */

async function waitReady(page: Page): Promise<void> {
  await page.waitForSelector(".card");
  await page.waitForFunction(() => Boolean(window.__fsmMap && window.__fsmMap.loaded()), undefined, { timeout: 35_000 });
  await page.waitForTimeout(1200);
}

async function mapInfo(page: Page) {
  return page.evaluate(() => {
    const m = window.__fsmMap!;
    if (!m) throw new Error("mappa non inizializzata");
    return {
      pitch: Math.round(m.getPitch()),
      bearing: Math.round(m.getBearing()),
      zoom: Number(m.getZoom().toFixed(2)),
      buildings: m.queryRenderedFeatures({ layers: ["building-3d"] }).length,
      visibility: m.getLayoutProperty("building-3d", "visibility") ?? null,
      ramp: m.getPaintProperty("building-3d", "fill-extrusion-color"),
      vertical: m.getPaintProperty("building-3d", "fill-extrusion-vertical-gradient"),
      pressed: document.querySelector(".map-3d-btn")?.getAttribute("aria-pressed"),
      dataPitch: (document.querySelector("#map") as HTMLElement | null)?.dataset.pitch,
      toast: document.querySelector(".toast")?.textContent ?? null,
      style: m.getStyle()?.name ?? null,
    };
  });
}

async function skipIfOffline(page: Page): Promise<void> {
  const res = await page.request.get("https://tiles.openfreemap.org/planet", { timeout: 12_000 }).catch(() => null);
  test.skip(!res || !res.ok(), "tessere OpenFreeMap non raggiungibili: verifica 3D dipendente dalla rete, saltata");
}

type ToastSnap = { text: string; rect: { x: number; y: number; right: number; bottom: number; width: number; height: number } } | null;

/**
 * Attiva il 3D e restituisce il toast di aiuto catturato SUBITO dopo il clic.
 * Il toast dura 2,8 s: su CI lenta la camera puo impiegare piu di quanto duri
 * l avviso, quindi leggerlo dopo l inclinazione lo trova gia sparito (flake
 * visto nei run CI 12-13). Testo e riquadro vengono fotografati all apparizione.
 */
async function activate(page: Page): Promise<ToastSnap> {
  const button = page.locator(".map-3d-btn");
  await expect(button).toBeEnabled({ timeout: 35_000 });
  await button.click();
  let toast: ToastSnap = null;
  try {
    await page.waitForSelector(".toast", { timeout: 2500 });
    toast = await page.evaluate(() => {
      const element = document.querySelector(".toast");
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return { text: element.textContent ?? "", rect: { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height } };
    });
  } catch {
    toast = null;
  }
  await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 0) >= 55, undefined, { timeout: 10_000 });
  await page.waitForTimeout(700);
  return toast;
}

test.describe("Vista 3D reale: camera, edifici e gesti", () => {
  test("desktop 1440x900: inclinazione 57 gradi, edifici estrusi con rampa per altezza, ritorno in pianta", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto("/#/mappa");
    await skipIfOffline(page);
    await waitReady(page);

    const button = page.locator(".map-3d-btn");
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await expect(button).toHaveAttribute("aria-label", "Vista 3D degli edifici");
    await expect(button).toContainText("3D");
    await expect(page.locator("#map")).toHaveAttribute("data-pitch", "0");

    const hint = await activate(page);
    const on = await mapInfo(page);
    expect(on.pitch, "pitch 57 gradi").toBeGreaterThanOrEqual(56);
    expect(on.pitch, "pitch 57 gradi").toBeLessThanOrEqual(58);
    expect(on.bearing, "bearing -21 gradi").toBeGreaterThanOrEqual(-23);
    expect(on.bearing, "bearing -21 gradi").toBeLessThanOrEqual(-19);
    expect(on.zoom, "zoom 3D almeno 15.2").toBeGreaterThanOrEqual(15.2);
    expect(String(on.visibility), "layer building-3d visibile").toBe("visible");
    expect(on.buildings, "edifici estrusi renderizzati a 1440x900").toBeGreaterThanOrEqual(250);
    expect(on.pressed).toBe("true");
    expect(on.dataPitch).toBe("57");
    // Rampa legata all'altezza reale e gradiente verticale: niente colore piatto.
    expect(JSON.stringify(on.ramp), "rampa per altezza (render_height)").toContain("render_height");
    expect(JSON.stringify(on.ramp), "rampa con interpolazione lineare").toContain("interpolate");
    expect(on.vertical, "gradiente verticale attivo").toBe(true);
    // Il toast (catturato all apparizione) cita il gesto giusto per il mouse.
    expect(hint?.text ?? "", "toast di aiuto 3D con il gesto mouse").toContain("Ctrl + trascina");
    expect(hint?.text ?? "").not.toContain("Maiusc + trascina");

    await button.click();
    await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 99) === 0, undefined, { timeout: 10_000 });
    await page.waitForTimeout(500);
    const off = await mapInfo(page);
    expect(off.pitch, "ritorno in pianta: pitch 0").toBe(0);
    expect(off.bearing, "ritorno in pianta: bearing 0").toBe(0);
    expect(String(off.visibility), "layer building-3d nascosto in 2D").toBe("none");
    expect(off.pressed).toBe("false");
    expect(off.dataPitch).toBe("0");
    expect(errors, "nessun errore console").toEqual([]);
  });

  test("rotazione: tasto destro trascina, Maiusc + frecce ruotano e inclinano, il secondo tocco azzera", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/#/mappa");
    await skipIfOffline(page);
    await waitReady(page);
    await activate(page);
    expect(await page.evaluate(() => window.__fsmMap!.dragRotate.isEnabled()), "dragRotate attivo in 3D").toBe(true);

    // Tasto destro trascinato: cambia il bearing, il pitch resta inclinato.
    await page.mouse.move(760, 470);
    await page.mouse.down({ button: "right" });
    for (let i = 1; i <= 6; i += 1) {
      await page.mouse.move(760 + i * 22, 470 + i * 2);
      await page.waitForTimeout(15);
    }
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(500);
    const rotated = await mapInfo(page);
    expect(Math.abs(rotated.bearing), "bearing cambiato dal trascinamento col tasto destro").toBeGreaterThan(25);
    expect(rotated.pitch, "pitch invariato durante la rotazione").toBeGreaterThanOrEqual(55);

    // Reset col pulsante, poi rotazione da tastiera: Maiusc + frecce.
    await page.locator(".map-3d-btn").click();
    await page.waitForFunction(() => Math.round(window.__fsmMap?.getBearing() ?? 99) === 0, undefined, { timeout: 10_000 });
    await page.locator(".map-3d-btn").click();
    await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 0) >= 55, undefined, { timeout: 10_000 });
    await page.waitForTimeout(700);
    await page.locator("#map canvas").click({ position: { x: 880, y: 500 } });
    await page.keyboard.press("Shift+ArrowLeft");
    await page.keyboard.press("Shift+ArrowLeft");
    await page.waitForTimeout(400);
    const keyBearing = await mapInfo(page);
    expect(keyBearing.bearing, "Maiusc + freccia sinistra ruota la camera").not.toBe(-21);
    await page.keyboard.press("Shift+ArrowDown");
    await page.waitForTimeout(400);
    const keyPitch = await mapInfo(page);
    expect(keyPitch.pitch, "Maiusc + freccia giu riduce l inclinazione").toBeLessThan(55);
    await page.locator(".map-3d-btn").click();
    await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 99) === 0, undefined, { timeout: 10_000 });
    await page.waitForTimeout(400);
    const reset = await mapInfo(page);
    expect(reset.pitch).toBe(0);
    expect(reset.bearing).toBe(0);
  });

  test("telefono 390x844: il 3D lascia 378 px di mappa, toast sopra il foglio, nessuna sovrapposizione", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#/mappa");
    await skipIfOffline(page);
    await waitReady(page);
    await expect(page.locator(".app")).toHaveAttribute("data-snap", "peek");
    const hint = await activate(page);

    const m = await page.evaluate(() => {
      const box = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const r = element.getBoundingClientRect();
        return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };
      const controls = box(".map-controls");
      const sheet = box(".sheet");
      // In overlay, durante il toast 3D il credito lascia il posto al messaggio
      // (display:none): quindi qui attrib e null e non puo sovrapporsi.
      const attrib = box(".map-credit");
      const header = box(".appbar");
      return { controls, sheet, attrib, header };
    });
    const map = await mapInfo(page);
    // Riquadro del toast fotografato all apparizione; overlap calcolato qui.
    const toast = hint?.rect ?? null;
    const overlap = (a: { x: number; y: number; right: number; bottom: number } | null, b: { x: number; y: number; right: number; bottom: number } | null) =>
      Boolean(a && b && a.x < b.right - 0.5 && b.x < a.right - 0.5 && a.y < b.bottom - 0.5 && b.y < a.bottom - 0.5);
    expect(map.pitch, "pitch 57").toBeGreaterThanOrEqual(56);
    expect(map.buildings, "edifici estrusi a 390x844").toBeGreaterThanOrEqual(150);
    expect(toast, "toast 3D presente").not.toBeNull();
    expect(hint?.text ?? "", "testo del toast 3D").toContain("Vista 3D attiva");
    expect(hint?.text ?? "", "testo del toast 3D").toContain("due dita");
    expect(overlap(toast, m.sheet), "il toast non copre il foglio").toBe(false);
    expect(overlap(toast, m.controls), "il toast non copre i controlli").toBe(false);
    expect(overlap(toast, m.attrib), "il toast non copre l attribuzione").toBe(false);
    expect(m.sheet?.y, "foglio a peek: sheetTop 550").toBeGreaterThanOrEqual(548);
    expect(m.sheet?.y, "foglio a peek: sheetTop 550").toBeLessThanOrEqual(552);
    expect((m.sheet?.y ?? 0) - (m.header?.bottom ?? 0), "mappa visibile in 3D (378 px)").toBeGreaterThanOrEqual(360);
    await expect(page.locator(".app")).toHaveAttribute("data-snap", "peek");
    await expect(page.locator(".map-3d-btn")).toHaveAttribute("aria-pressed", "true");

    // Secondo tocco: si torna in pianta, il foglio resta a peek.
    await page.locator(".map-3d-btn").click();
    await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 99) === 0, undefined, { timeout: 10_000 });
    expect((await mapInfo(page)).pressed).toBe("false");
  });

  test("telefono 390x844: un marker toccato in 3D apre la scheda; chiusa, la vista 3D resta attiva", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#/mappa");
    await skipIfOffline(page);
    await waitReady(page);
    await activate(page);
    // Lascia sparire il toast (2,8 s) per non cliccare sopra l avviso.
    await page.waitForTimeout(3400);
    await expect(page.locator(".toast")).toHaveCount(0);
    const target = await page.evaluate(() => {
      const m = window.__fsmMap!;
      const sheet = document.querySelector(".sheet")?.getBoundingClientRect();
      const features = m.queryRenderedFeatures({ layers: ["venues-points"] });
      for (const feature of features) {
        const coordinates = (feature.geometry as unknown as { coordinates: [number, number] }).coordinates;
        const point = m.project([coordinates[0], coordinates[1]]);
        if (point.y > 310 && point.y < (sheet?.top ?? 550) - 14 && point.x > 70 && point.x < 330) {
          return { x: Math.round(point.x), y: Math.round(point.y), id: String(feature.properties?.id ?? "") };
        }
      }
      return null;
    });
    expect(target, "almeno un marker visibile nella striscia di mappa").not.toBeNull();
    if (!target) return;
    await page.mouse.click(target.x, target.y);
    await expect(page.locator(".detail")).toBeVisible({ timeout: 8_000 });
    await expect(page.locator(".detail-title")).not.toBeEmpty();
    await page.locator(".detail-head .icon-btn").first().click();
    await expect(page.locator(".detail")).toHaveCount(0);
    await page.waitForTimeout(900);
    const after = await mapInfo(page);
    expect(after.pitch, "la vista 3D resta inclinata dopo la scheda").toBeGreaterThanOrEqual(55);
    expect(after.pressed, "pulsante 3D ancora premuto").toBe("true");
    expect(after.buildings, "edifici ancora renderizzati").toBeGreaterThan(20);
  });

  test("colonna: tablet 768x1024 e orizzontale 568x320 gestiscono il 3D senza overflow", async ({ page }) => {
    await page.goto("/#/mappa");
    await skipIfOffline(page);
    await waitReady(page);

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(1100);
    await activate(page);
    const rects = () => page.evaluate(() => {
      const r = (selector: string) => { const el = document.querySelector(selector); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, right: b.right, bottom: b.bottom }; };
      const overlap = (a: { x: number; y: number; right: number; bottom: number } | null, b: { x: number; y: number; right: number; bottom: number } | null) => Boolean(a && b && a.x < b.right - 0.5 && b.x < a.right - 0.5 && a.y < b.bottom - 0.5 && b.y < a.bottom - 0.5);
      const toast = r(".toast"); const attrib = r(".map-credit"); const controls = r(".map-controls");
      return { toast, attrib, controls, overlapAttrib: overlap(toast, attrib), overlapControls: overlap(toast, controls) };
    });
    const tablet = await page.evaluate(() => {
      const m = window.__fsmMap!;
      const panel = document.querySelector(".panel")?.getBoundingClientRect();
      const toast = document.querySelector(".toast")?.getBoundingClientRect();
      const attrib = document.querySelector(".map-credit")?.getBoundingClientRect();
      return {
        pitch: Math.round(m.getPitch()),
        buildings: m.queryRenderedFeatures({ layers: ["building-3d"] }).length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        toastInsideMap: Boolean(panel && toast && toast.left >= panel.right - 1),
        attribVisible: Boolean(attrib && attrib.width >= 80),
      };
    });
    expect(tablet.pitch).toBeGreaterThanOrEqual(56);
    expect(tablet.buildings, "edifici a 768x1024").toBeGreaterThanOrEqual(120);
    expect(tablet.overflow, "nessun overflow orizzontale a 768").toBe(0);
    expect(tablet.toastInsideMap, "toast dentro l area mappa in colonna").toBe(true);
    expect(tablet.attribVisible, "attribuzione visibile in colonna").toBe(true);
    const tabletRects = await rects();
    expect(tabletRects.overlapAttrib, "tablet: il toast non copre l attribuzione").toBe(false);
    expect(tabletRects.overlapControls, "tablet: il toast non copre i controlli").toBe(false);
    await page.locator(".map-3d-btn").click();
    await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 99) === 0, undefined, { timeout: 10_000 });

    await page.setViewportSize({ width: 568, height: 320 });
    await page.waitForTimeout(1200);
    await activate(page);
    const landscape = await page.evaluate(() => {
      const m = window.__fsmMap!;
      const panel = document.querySelector(".panel")?.getBoundingClientRect();
      const toast = document.querySelector(".toast")?.getBoundingClientRect();
      const button = document.querySelector(".map-3d-btn")?.getBoundingClientRect();
      return {
        pitch: Math.round(m.getPitch()),
        buildings: m.queryRenderedFeatures({ layers: ["building-3d"] }).length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        toastInsideMap: Boolean(panel && toast && toast.left >= panel.right - 1 && toast.bottom <= window.innerHeight + 1),
        buttonVisible: Boolean(button && button.top >= 0 && button.bottom <= window.innerHeight),
      };
    });
    expect(landscape.pitch).toBeGreaterThanOrEqual(56);
    expect(landscape.buildings, "edifici a 568x320").toBeGreaterThanOrEqual(30);
    expect(landscape.overflow, "nessun overflow orizzontale a 568").toBe(0);
    expect(landscape.toastInsideMap, "toast dentro la mappa in orizzontale").toBe(true);
    expect(landscape.buttonVisible, "pulsante 3D visibile in orizzontale").toBe(true);
    const landscapeRects = await rects();
    expect(landscapeRects.attrib, "attribuzione presente in orizzontale").not.toBeNull();
    expect(landscapeRects.overlapAttrib, "orizzontale: il toast non copre l attribuzione").toBe(false);
    expect(landscapeRects.overlapControls, "orizzontale: il toast non copre i controlli").toBe(false);
  });

  test("tastiera e riduci-movimento: Invio/Spazio attivano il 3D e la camera va a 57 gradi senza animazione", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#/mappa");
    await skipIfOffline(page);
    await waitReady(page);
    const button = page.locator(".map-3d-btn");
    await expect(button).toBeEnabled({ timeout: 35_000 });
    await button.focus();
    expect(await page.evaluate(() => document.activeElement?.classList.contains("map-3d-btn")), "focus sul pulsante 3D").toBe(true);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 0) >= 55, undefined, { timeout: 2_500 });
    const on = await mapInfo(page);
    expect(on.pitch).toBeGreaterThanOrEqual(56);
    expect(on.pressed).toBe("true");
    await page.keyboard.press("Space");
    await page.waitForFunction(() => Math.round(window.__fsmMap?.getPitch() ?? 99) === 0, undefined, { timeout: 2_500 });
    const off = await mapInfo(page);
    expect(off.pitch).toBe(0);
    expect(off.pressed).toBe("false");
  });
});
