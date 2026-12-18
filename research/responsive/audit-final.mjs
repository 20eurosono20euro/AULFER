// Audit responsive — misura finale consolidata.
// Produce metrics.json con TUTTE le metriche richieste per ogni viewport/stato.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://127.0.0.1:8802/";
const OUT = path.resolve("research/responsive");
const SHOTS = path.join(OUT, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

const SIZES = [
  [320, 568], [360, 640], [375, 667], [390, 844], [414, 896], [430, 932],
  [768, 1024], [834, 1112], [1024, 768], [1280, 800], [1440, 900],
  [1920, 1080], [2560, 1440],
];

// matrice: ritratto + orizzontale per ogni misura
const MATRIX = [];
for (const [w, h] of SIZES) {
  MATRIX.push({ w, h, orientation: h >= w ? "ritratto" : "orizzontale", rot: false });
  MATRIX.push({ w: h, h: w, orientation: h >= w ? "orizzontale" : "ritratto", rot: true });
}

const probe = () => {
  const vw = innerWidth, vh = innerHeight;
  const docEl = document.documentElement;
  const vis = (el) => {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden" || s.visibility === "collapse") return false;
    if (parseFloat(s.opacity) === 0) return false;
    if (el.closest(".sr-only")) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0;
  };
  const rect = (sel) => {
    const el = document.querySelector(sel);
    if (!el || !vis(el)) return null;
    const b = el.getBoundingClientRect();
    return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) };
  };
  const area = (a, b) => (!a || !b ? 0 : Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)));
  const clipBox = (el) => {
    const r = el.getBoundingClientRect();
    let box = { t: r.top, b: r.bottom, l: r.left, r: r.right };
    for (let n = el.parentElement; n && n !== docEl; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.overflowX !== "visible" || s.overflowY !== "visible") {
        const a = n.getBoundingClientRect();
        box = { t: Math.max(box.t, a.top), b: Math.min(box.b, a.bottom), l: Math.max(box.l, a.left), r: Math.min(box.r, a.right) };
      }
    }
    return { box, clipped: box.r - box.l < r.width - 1 || box.b - box.t < r.height - 1 };
  };
  const name = (el) => ({ tag: el.tagName.toLowerCase(), cls: String(el.className || "").split(/\s+/).slice(0, 2).join("."), text: (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 32) });

  // 1. overflow orizzontale
  const overflowX = docEl.scrollWidth - docEl.clientWidth;
  const bodyOverflowX = document.body.scrollWidth - document.body.clientWidth;

  // 2. elementi fuori viewport (esclusi quelli ritagliati da uno scroll container)
  const out = [];
  let clipped = 0;
  for (const el of document.body.querySelectorAll("*")) {
    if (!vis(el)) continue;
    const b = el.getBoundingClientRect();
    if (!(b.right > vw + 1 || b.left < -1)) continue;
    if (clipBox(el).clipped) { clipped += 1; continue; }
    out.push({ ...name(el), left: Math.round(b.left), right: Math.round(b.right), over: Math.round(Math.max(b.right - vw, -b.left)) });
  }
  out.sort((a, b) => b.over - a.over);

  // 3. sovrapposizioni
  const R = { appbar: rect(".appbar"), controls: rect(".map-controls"), sheet: rect(".sheet"), tabbar: rect(".tabbar"), search: rect(".search"), chips: rect(".chips") };
  const overlaps = {
    appbar_controls: area(R.appbar, R.controls),
    appbar_sheet: area(R.appbar, R.sheet),
    controls_sheet: area(R.controls, R.sheet),
    tabbar_sheet: area(R.sheet, R.tabbar),
    controls_search: area(R.controls, R.search),
    sheetTop_over_appbarBottom: R.appbar && R.sheet ? Math.max(0, R.appbar.b - R.sheet.t) : 0,
  };
  const rects = R;

  // 4. target tattili
  const small = [];
  for (const el of document.querySelectorAll("button, a[href], [role='button'], input:not([type='hidden']), select, textarea")) {
    if (!vis(el)) continue;
    const b = el.getBoundingClientRect();
    const w = Math.round(b.width), h = Math.round(b.height);
    if (w * h < 44 * 44) small.push({ ...name(el), w, h, area: w * h, aria: el.getAttribute("aria-label") });
  }
  small.sort((a, b) => a.area - b.area);
  const agg = {};
  for (const t of small) { const k = t.cls + " " + t.w + "x" + t.h; agg[k] = (agg[k] || 0) + 1; }

  // 5. testo troncato
  const trunc = [];
  for (const el of document.querySelectorAll("*")) {
    if (!vis(el)) continue;
    const s = getComputedStyle(el);
    if (s.overflowX === "auto" || s.overflowX === "scroll") continue;
    if (!(s.whiteSpace === "nowrap" || s.textOverflow === "ellipsis")) continue;
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) trunc.push({ ...name(el), over: el.scrollWidth - el.clientWidth, cw: el.clientWidth, sw: el.scrollWidth });
  }
  trunc.sort((a, b) => b.over - a.over);

  // 6. canvas
  const canvas = document.querySelector("#map canvas");
  const mapBox = rect("#map");
  const canvasBox = canvas ? (() => { const b = canvas.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; })() : null;

  // extra: hit test search/chips
  const hitAt = (x, y) => { const el = document.elementFromPoint(x, y); return el ? { tag: el.tagName.toLowerCase(), cls: String(el.className || "").split(/\s+/)[0], inAppbar: !!el.closest(".appbar"), inSheet: !!el.closest(".sheet") } : null; };
  const search = document.querySelector(".search");
  let searchClickable = null;
  if (search && vis(search)) {
    const b = search.getBoundingClientRect();
    if (b.bottom <= vh) { const h = hitAt(b.left + b.width / 2, b.top + b.height / 2); searchClickable = !!h && h.inAppbar; }
  }
  const chipsEl = document.querySelector(".chips");
  let chipsTotal = 0, chipsClipped = 0, chipsOccluded = 0;
  if (chipsEl && vis(chipsEl)) {
    for (const chip of chipsEl.querySelectorAll(".chip")) {
      chipsTotal += 1;
      const cb = clipBox(chip);
      if (cb.clipped) { chipsClipped += 1; continue; }
      const cx = (cb.box.l + cb.box.r) / 2, cy = (cb.box.t + cb.box.b) / 2;
      if (cy > vh || cx > vw || cx < 0) { chipsOccluded += 1; continue; }
      const h = hitAt(cx, cy);
      if (!h || (!h.inAppbar && !h.inSheet) || (h.inSheet && !h.inAppbar)) chipsOccluded += 1;
    }
  }

  const body = document.querySelector(".sheet-body");
  let cardsFullyVisible = 0;
  if (body && vis(body)) {
    const bb = body.getBoundingClientRect();
    for (const c of document.querySelectorAll(".card")) {
      const r = c.getBoundingClientRect();
      if (r.top >= bb.top - 1 && r.bottom <= bb.bottom + 1 && r.bottom <= vh) cardsFullyVisible += 1;
    }
  }

  return {
    viewport: { w: vw, h: vh, dpr: devicePixelRatio },
    overflowX, bodyOverflowX,
    outOfViewportCount: out.length, outOfViewport: out.slice(0, 5),
    clippedByScrollContainer: clipped,
    rects, overlaps,
    smallTargetsCount: small.length, smallTargetsWorst: small.slice(0, 5), smallTargetsAgg: agg,
    truncatedCount: trunc.length, truncatedWorst: trunc.slice(0, 5),
    map: { present: !!canvas, container: mapBox, canvas: canvasBox },
    interaction: { searchClickable, chipsTotal, chipsClipped, chipsOccluded, cardsFullyVisible, cardCount: document.querySelectorAll(".card").length },
    sheetVar: getComputedStyle(docEl).getPropertyValue("--sheet-h").trim() || null,
    layoutMode: document.querySelector(".app") && getComputedStyle(document.querySelector(".app")).display === "grid" ? "desktop-2col" : "mobile-sheet",
    controlsDisplay: getComputedStyle(document.querySelector(".map-controls")).display,
    statusText: document.querySelector(".map-status")?.textContent?.trim() ?? null,
  };
};

const browser = await chromium.launch();
const results = [];

async function measure(w, h, state, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dsf ?? 1, serviceWorkers: "block", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(BASE + (opts.hash || ""), { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#map canvas", { timeout: 15000 }).catch(() => {});
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue("--sheet-h") !== "", { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1600);
  if (state === "full") {
    const btn = page.locator(".sheet-head .chip").first();
    if (await btn.count()) { await btn.click().catch(() => {}); await page.waitForTimeout(500); }
  }
  const d = await page.evaluate(probe);
  const slug = `${w}x${h}-${state}${opts.zoom ? "-zoom200" : ""}`;
  await page.screenshot({ path: path.join(SHOTS, `${slug}.png`), fullPage: false });
  await ctx.close();

  const defects = [];
  if (d.overflowX > 1) defects.push(`overflow orizzontale ${d.overflowX}px`);
  if (d.outOfViewportCount > 0) defects.push(`${d.outOfViewportCount} elementi fuori viewport (max ${d.outOfViewport[0].over}px)`);
  if (d.overlaps.appbar_sheet > 0) defects.push(`appbar/foglio sovrapposti ${d.overlaps.appbar_sheet}px² (${d.overlaps.sheetTop_over_appbarBottom}px)`);
  if (d.overlaps.controls_sheet > 0) defects.push(`controlli mappa/foglio sovrapposti ${d.overlaps.controls_sheet}px²`);
  if (d.overlaps.controls_search > 0) defects.push(`controlli mappa/ricerca sovrapposti ${d.overlaps.controls_search}px²`);
  if (d.interaction.searchClickable === false) defects.push("campo di ricerca coperto (non cliccabile)");
  if (d.interaction.chipsOccluded > 0) defects.push(`${d.interaction.chipsOccluded} filtri non cliccabili`);
  if (d.controlsDisplay === "none") defects.push("controlli mappa nascosti (display:none)");
  if (!d.map.present) defects.push("canvas mappa assente");
  if (d.smallTargetsCount > 0) defects.push(`${d.smallTargetsCount} target < 44x44`);
  if (d.truncatedCount > 0) defects.push(`${d.truncatedCount} testi troncati`);

  return { ...d, ...opts.meta, state, defects, verdict: defects.length ? "FAIL" : "PASS", shot: path.join("shots", `${slug}.png`) };
}

for (const vp of MATRIX) {
  for (const state of ["default", "full"]) {
    try {
      const r = await measure(vp.w, vp.h, state, { meta: { label: `${vp.w}x${vp.h}`, orientation: vp.orientation, rotated: vp.rot } });
      results.push(r);
      console.log(`${(vp.w + "x" + vp.h).padEnd(10)} ${vp.orientation.padEnd(10)} ${state.padEnd(7)} ${r.verdict} | ${r.defects.slice(0, 3).join("; ")}`);
    } catch (e) { console.log(vp.w + "x" + vp.h, state, "ERR", String(e).slice(0, 120)); }
  }
}

// proxy zoom 200% (viewport dimezzato) su 375x667 e 1280x800
for (const [w, h, src] of [[187, 333, "375x667"], [640, 400, "1280x800"]]) {
  try {
    const r = await measure(w, h, "default", { dsf: 2, zoom: "200%", hash: "", meta: { label: `${w}x${h} (zoom 200% di ${src})`, orientation: w < h ? "ritratto" : "orizzontale", rotated: false } });
    results.push(r);
    console.log(`${(w + "x" + h).padEnd(10)} zoom200%   default ${r.verdict} | ${r.defects.slice(0, 3).join("; ")}`);
  } catch (e) { console.log(w + "x" + h, "zoom ERR", String(e).slice(0, 120)); }
}

// pagine extra: info e dettaglio sede
for (const [w, h] of [[320, 568], [375, 667], [768, 1024], [1280, 800]]) {
  for (const [hash, tag] of [["#/info", "info"], ["#/sede/biblioteca-ariostea", "dettaglio"]]) {
    try {
      const r = await measure(w, h, "default", { hash, meta: { label: `${w}x${h}`, orientation: h >= w ? "ritratto" : "orizzontale", rotated: false, page: tag } });
      results.push(r);
      console.log(`${(w + "x" + h).padEnd(10)} ${tag.padEnd(10)} ${r.verdict} | ${r.defects.slice(0, 3).join("; ")}`);
    } catch (e) { console.log(w + "x" + h, tag, "ERR", String(e).slice(0, 100)); }
  }
}

await browser.close();
fs.writeFileSync(path.join(OUT, "metrics.json"), JSON.stringify({
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  build: ".artifacts/build-responsive",
  method: {
    build: "npx vite build --outDir .artifacts/build-responsive --emptyOutDir",
    server: "npx vite preview --outDir .artifacts/build-responsive --port 8802 --host 127.0.0.1 --bypass-lock",
    zoom200: "Proxy: viewport CSS dimezzato (187x333 = 375x667/2, 640x400 = 1280x800/2) con deviceScaleFactor 2. Non è lo zoom nativo del browser (che scala la pagina intera e non crea reflow).",
    states: ["default (snap 'half')", "full (tap su 'Espandi')"],
    thresholds: {
      touch: "44x44 px (WCAG 2.5.5 / Apple HIG). Minimo assoluto WCAG 2.5.8: 24x24.",
      truncation: "scrollWidth > clientWidth + 2 su white-space:nowrap o text-overflow:ellipsis",
      overlap: "area di intersezione > 0 px²",
      overflow: "documentElement.scrollWidth - clientWidth > 1",
    },
    notes: "Elementi che sbordano ma sono ritagliati da uno scroll container (es. .chips) sono contati a parte e non come difetto di layout.",
    serviceWorkers: "bloccati per determinismo",
  },
  summary: {
    total: results.length,
    pass: results.filter((r) => r.verdict === "PASS").length,
    fail: results.filter((r) => r.verdict === "FAIL").length,
  },
  results,
}, null, 2));
console.log(`\nmetrics.json: ${results.length} misure, ${results.filter((r) => r.verdict === "PASS").length} PASS / ${results.filter((r) => r.verdict === "FAIL").length} FAIL`);
