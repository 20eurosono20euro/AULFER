// Audit responsive — misurazioni oggettive via DOM.
// Uso: node research/responsive/audit.mjs
// Richiede il preview attivo su http://127.0.0.1:8802 (vite preview --bypass-lock).
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://127.0.0.1:8802/";
const OUT = path.resolve("research/responsive");
const SHOTS = path.join(OUT, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

// Matrice richiesta: ogni misura vale sia in ritratto sia in orizzontale,
// quindi per ogni coppia proviamo (w,h) e (h,w) quando diversa.
const BASE_SIZES = [
  [320, 568], [360, 640], [375, 667], [390, 844], [414, 896], [430, 932],
  [768, 1024], [834, 1112], [1024, 768], [1280, 800], [1440, 900],
  [1920, 1080], [2560, 1440],
];

const matrix = [];
for (const [w, h] of BASE_SIZES) {
  matrix.push({ w, h, label: `${w}x${h}`, orientation: h >= w ? "ritratto" : "orizzontale" });
  if (w !== h) matrix.push({ w: h, h: w, label: `${h}x${w}`, orientation: h >= w ? "orizzontale" : "ritratto", rotated: true });
}

// Proxy dello zoom testo 200%: il viewport CSS si dimezza (187x333 ≈ 375x667/2),
// con deviceScaleFactor 2 per mantenere la densità. Metodo dichiarato nel report.
const zoomProxies = [
  { w: 187, h: 333, label: "187x333 (zoom 200% su 375x667)", zoom: "200%", deviceScaleFactor: 2 },
  { w: 640, h: 400, label: "640x400 (zoom 200% su 1280x800)", zoom: "200%", deviceScaleFactor: 1 },
];

function measureInPage() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const docEl = document.documentElement;

  const styleCache = new Map();
  const cs = (el) => {
    let s = styleCache.get(el);
    if (!s) { s = getComputedStyle(el); styleCache.set(el, s); }
    return s;
  };

  const isVisible = (el) => {
    const s = cs(el);
    if (s.display === "none" || s.visibility === "hidden" || s.visibility === "collapse") return false;
    if (parseFloat(s.opacity) === 0) return false;
    if (el.closest(".sr-only")) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  // Un elemento è "ritagliato" se un antenato con overflow non-visible lo taglia:
  // in quel caso lo sbordare è contenuto in uno scroll container (intenzionale).
  const clippedByAncestor = (el) => {
    let node = el.parentElement;
    while (node && node !== document.documentElement) {
      const s = cs(node);
      const ox = s.overflowX, oy = s.overflowY;
      if (ox !== "visible" || oy !== "visible") {
        const a = node.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        if (r.right > a.right + 1 || r.left < a.left - 1 || r.bottom > a.bottom + 1 || r.top < a.top - 1) return node;
      }
      node = node.parentElement;
    }
    return null;
  };

  const describe = (el) => {
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).slice(0, 3).join(".") : "";
    const txt = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return { tag: el.tagName.toLowerCase(), cls, text: txt, id: el.id || null };
  };

  // 1) overflow orizzontale del documento
  const overflowX = docEl.scrollWidth - docEl.clientWidth;
  const bodyOverflowX = document.body.scrollWidth - document.body.clientWidth;

  // 2) elementi fuori dal viewport
  const outOfViewport = [];
  const clippedCount = { n: 0, sample: [] };
  for (const el of document.body.querySelectorAll("*")) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    const bad = r.right > vw + 1 || r.left < -1;
    if (!bad) continue;
    const clipper = clippedByAncestor(el);
    if (clipper) {
      clippedCount.n += 1;
      if (clippedCount.sample.length < 5) clippedCount.sample.push({ ...describe(el), clipper: describe(clipper) });
      continue;
    }
    outOfViewport.push({
      ...describe(el),
      left: Math.round(r.left), right: Math.round(r.right),
      overRight: Math.round(r.right - vw), overLeft: Math.round(-r.left),
      w: Math.round(r.width), h: Math.round(r.height),
    });
  }
  outOfViewport.sort((a, b) => Math.max(b.overRight, b.overLeft) - Math.max(a.overRight, a.overLeft));

  // 3) sovrapposizioni fra appbar / map-controls / sheet / tabbar
  const rectOf = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden") return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return null;
    return { el, rect: r };
  };
  const named = {
    appbar: rectOf(".appbar"),
    mapControls: rectOf(".map-controls"),
    sheet: rectOf(".sheet"),
    tabbar: rectOf(".tabbar"),
    sheetHead: rectOf(".sheet-head"),
    search: rectOf(".search"),
  };
  const inter = (a, b) => {
    if (!a || !b) return 0;
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? Math.round(w * h) : 0;
  };
  const R = (x) => (x ? { top: Math.round(x.rect.top), bottom: Math.round(x.rect.bottom), left: Math.round(x.rect.left), right: Math.round(x.rect.right), w: Math.round(x.rect.width), h: Math.round(x.rect.height) } : null);
  const overlaps = {
    appbar_mapControls: inter(named.appbar?.rect, named.mapControls?.rect),
    appbar_sheet: inter(named.appbar?.rect, named.sheet?.rect),
    mapControls_sheet: inter(named.mapControls?.rect, named.sheet?.rect),
    tabbar_sheet: inter(named.tabbar?.rect, named.sheet?.rect),
    mapControls_search: inter(named.mapControls?.rect, named.search?.rect),
    rects: {
      appbar: R(named.appbar), mapControls: R(named.mapControls), sheet: R(named.sheet),
      tabbar: R(named.tabbar), sheetHead: R(named.sheetHead), search: R(named.search),
    },
  };

  // 4) target tattili
  const targets = [];
  for (const el of document.querySelectorAll("button, a[href], [role='button'], input:not([type='hidden']), select, textarea")) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    const w = Math.round(r.width), h = Math.round(r.height);
    if (w * h < 44 * 44) {
      targets.push({ ...describe(el), w, h, area: w * h, aria: el.getAttribute("aria-label") });
    }
  }
  targets.sort((a, b) => a.area - b.area);

  // 5) testo troncato
  const truncated = [];
  for (const el of document.querySelectorAll("*")) {
    if (!isVisible(el)) continue;
    const s = cs(el);
    if (s.overflowX === "auto" || s.overflowX === "scroll") continue; // scroll container, non troncamento
    const singleLine = s.whiteSpace === "nowrap" || s.whiteSpace === "pre" || s.textOverflow === "ellipsis";
    if (!singleLine) continue;
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
      const own = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ").trim();
      truncated.push({ ...describe(el), scrollW: el.scrollWidth, clientW: el.clientWidth, overflowPx: el.scrollWidth - el.clientWidth, text: own.slice(0, 40) });
    }
  }
  truncated.sort((a, b) => b.overflowPx - a.overflowPx);

  // 6) canvas mappa
  const canvas = document.querySelector("#map canvas");
  const mapEl = document.querySelector("#map");
  const mapRect = mapEl ? mapEl.getBoundingClientRect() : null;
  const canvasRect = canvas ? canvas.getBoundingClientRect() : null;

  return {
    viewport: { w: vw, h: vh, dpr: window.devicePixelRatio },
    docScrollWidth: docEl.scrollWidth, docClientWidth: docEl.clientWidth,
    overflowX, bodyOverflowX,
    outOfViewportCount: outOfViewport.length,
    outOfViewport: outOfViewport.slice(0, 5),
    clippedOverflowCount: clippedCount.n,
    clippedOverflowSample: clippedCount.sample,
    overlaps,
    targetsUnder44: targets.length,
    targetsUnder44Worst: targets.slice(0, 6),
    targetsUnder24: targets.filter((t) => t.w < 24 || t.h < 24).length,
    targetCount: document.querySelectorAll("button, a[href], [role='button']").length,
    truncatedCount: truncated.length,
    truncatedWorst: truncated.slice(0, 5),
    map: {
      present: !!canvas,
      container: mapRect ? { w: Math.round(mapRect.width), h: Math.round(mapRect.height) } : null,
      canvas: canvasRect ? { w: Math.round(canvasRect.width), h: Math.round(canvasRect.height) } : null,
      cssW: canvas ? canvas.style.width || null : null,
    },
    sheetVar: getComputedStyle(document.documentElement).getPropertyValue("--sheet-h").trim() || null,
    snap: document.querySelector(".app")?.getAttribute("data-snap") ?? null,
  };
}

const results = [];
const consoleIssues = [];

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 375, height: 667 },
  deviceScaleFactor: 1,
  serviceWorkers: "block",
  reducedMotion: "reduce",
});
const page = await context.newPage();
page.on("console", (msg) => {
  if (msg.type() === "error") consoleIssues.push({ url: page.url(), text: msg.text().slice(0, 200) });
});
page.on("pageerror", (err) => consoleIssues.push({ url: page.url(), text: "pageerror: " + String(err).slice(0, 200) }));

async function run({ w, h, label, orientation, rotated, zoom, deviceScaleFactor, contextRef }) {
  const p = contextRef.page;
  await p.setViewportSize({ width: w, height: h });
  await p.goto(BASE, { waitUntil: "domcontentloaded" });
  // attesa mappa + foglio posizionato
  await p.waitForSelector("#map canvas", { timeout: 15000 }).catch(() => {});
  await p.waitForFunction(() => {
    const s = document.querySelector(".sheet");
    return !!s && getComputedStyle(s).height !== "auto" && document.documentElement.style.getPropertyValue("--sheet-h") !== "";
  }, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(2200); // tile + layout stabile

  const data = await p.evaluate(measureInPage);
  const shot = path.join(SHOTS, `${w}x${h}${zoom ? "-zoom200" : ""}.png`);
  await p.screenshot({ path: shot });

  const fail = [];
  if (data.overflowX > 1) fail.push(`overflow-x ${data.overflowX}px`);
  if (data.outOfViewportCount > 0) fail.push(`${data.outOfViewportCount} elementi fuori viewport`);
  if (data.overlaps.appbar_mapControls > 0) fail.push(`appbar/map-controls sovrapposti ${data.overlaps.appbar_mapControls}px²`);
  if (data.overlaps.mapControls_sheet > 0) fail.push(`map-controls/sheet sovrapposti ${data.overlaps.mapControls_sheet}px²`);
  if (data.overlaps.appbar_sheet > 0) fail.push(`appbar/sheet sovrapposti ${data.overlaps.appbar_sheet}px²`);
  if (!data.map.present) fail.push("canvas mappa assente");
  if (data.map.container && data.map.container.w < 100) fail.push(`mappa troppo stretta ${data.map.container.w}px`);

  results.push({ label, w, h, orientation, rotated: !!rotated, zoom: zoom ?? null, deviceScaleFactor: deviceScaleFactor ?? 1, shot: path.relative(OUT, shot), verdict: fail.length ? "FAIL" : "PASS", fail, ...data });
  console.log(`${label.padEnd(12)} ${fail.length ? "FAIL" : "PASS"}  ovf=${data.overflowX} out=${data.outOfViewportCount} t<44=${data.targetsUnder44} trunc=${data.truncatedCount} map=${data.map.canvas ? data.map.canvas.w + "x" + data.map.canvas.h : "-"}`);
}

for (const vp of matrix) {
  try { await run({ ...vp, contextRef: { page } }); }
  catch (e) { results.push({ ...vp, verdict: "ERROR", fail: [String(e).slice(0, 300)] }); console.log(vp.label, "ERROR", String(e).slice(0, 200)); }
}

// proxy zoom 200%
for (const zp of zoomProxies) {
  const zctx = await browser.newContext({ viewport: { width: zp.w, height: zp.h }, deviceScaleFactor: zp.deviceScaleFactor, serviceWorkers: "block", reducedMotion: "reduce" });
  const zpPage = await zctx.newPage();
  try { await run({ ...zp, contextRef: { page: zpPage } }); }
  catch (e) { results.push({ ...zp, verdict: "ERROR", fail: [String(e).slice(0, 300)] }); console.log(zp.label, "ERROR", String(e).slice(0, 200)); }
  await zctx.close();
}

await context.close();
await browser.close();

fs.writeFileSync(path.join(OUT, "metrics.json"), JSON.stringify({
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  method: {
    zoom: "Proxy dello zoom testo 200%: viewport CSS dimezzato (187x333 ≈ 375x667/2, 640x400 ≈ 1280x800/2) con deviceScaleFactor 2/1. Non è uno zoom nativo del browser.",
    orientation: "Per ogni misura della matrice è stata provata anche la rotazione (w/h scambiati).",
    thresholds: { touch: "44x44 px (WCAG 2.5.5 AAA / Apple HIG), minimo assoluto 24x24 (WCAG 2.5.8 AA)", truncation: "scrollWidth > clientWidth + 2 su testo nowrap/ellipsis", overlap: "area di intersezione > 0" },
    serviceWorkers: "bloccati per determinismo",
  },
  results,
  consoleIssues: consoleIssues.slice(0, 40),
}, null, 2));
console.log("\nScritto research/responsive/metrics.json —", results.length, "misure");
