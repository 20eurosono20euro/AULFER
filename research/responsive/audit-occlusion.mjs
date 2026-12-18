// Audit responsive — parte 3: occlusione reale dei filtri (chips), visibilità
// dei controlli mappa, controlli nativi MapLibre, target piccoli, zoom testo.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://127.0.0.1:8802/";
const OUT = path.resolve("research/responsive");
const SHOTS = path.join(OUT, "shots");

const VPS = [
  [320, 568], [360, 640], [375, 667], [390, 844], [414, 896], [430, 932],
  [768, 1024], [834, 1112], [1024, 768], [1280, 800], [1440, 900],
  [1920, 1080], [2560, 1440], [568, 320], [667, 375], [844, 390], [896, 414], [932, 430],
];

const probe = () => {
  const vw = innerWidth, vh = innerHeight;
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
  const shown = (el) => { if (!el) return false; const s = getComputedStyle(el); return s.display !== "none" && s.visibility !== "hidden"; };
  const hit = (x, y) => { const el = document.elementFromPoint(x, y); return el ? { tag: el.tagName.toLowerCase(), cls: String(el.className || "").split(/\s+/)[0], inChips: !!el.closest(".chips"), inSheet: !!el.closest(".sheet"), inAppbar: !!el.closest(".appbar"), inMapCtrl: !!el.closest(".map-controls") || !!el.closest(".maplibregl-ctrl") } : null; };

  const chips = document.querySelector(".chips");
  const chipsRect = rect(chips);
  const sheetRect = rect(document.querySelector(".sheet"));
  const appbarRect = rect(document.querySelector(".appbar"));
  const chipsVisible = shown(chips);
  const sheetShown = shown(document.querySelector(".sheet"));

  // quanti chip sono cliccabili davvero (hit test al centro di ciascuno)
  let chipsTotal = 0, chipsOccluded = 0, chipsBelowFold = 0;
  const chipDetail = [];
  if (chips) {
    for (const chip of chips.querySelectorAll(".chip")) {
      const b = chip.getBoundingClientRect();
      chipsTotal += 1;
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      if (cy > vh) { chipsBelowFold += 1; continue; }
      if (cx < 0 || cx > vw) { chipsBelowFold += 1; continue; } // fuori, raggiungibile via scroll orizzontale
      const h = hit(cx, cy);
      const ok = h && (h.inChips || h.tag === "button");
      if (!ok) { chipsOccluded += 1; chipDetail.push({ text: chip.textContent.trim().slice(0, 18), hit: h }); }
    }
  }

  const mapControls = document.querySelector(".map-controls");
  const mapControlsDisplay = mapControls ? getComputedStyle(mapControls).display : null;
  const mapControlsRect = rect(mapControls);
  const navCtrl = rect(document.querySelector(".maplibregl-ctrl-top-right"));
  const attrib = rect(document.querySelector(".maplibregl-ctrl-bottom-left"));

  // target tattili < 44
  const small = [];
  for (const el of document.querySelectorAll("button, a[href], [role='button']")) {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden" || el.closest(".sr-only")) continue;
    const b = el.getBoundingClientRect();
    if (b.width <= 0 || b.height <= 0) continue;
    if (b.width * b.height < 44 * 44) small.push({ cls: String(el.className || "").split(/\s+/)[0], w: Math.round(b.width), h: Math.round(b.height), aria: el.getAttribute("aria-label") });
  }
  const smallKey = {};
  for (const t of small) { const k = t.cls + "|" + t.w + "x" + t.h; smallKey[k] = (smallKey[k] || 0) + 1; }

  return {
    viewport: { w: vw, h: vh },
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    appbar: appbarRect, chips: chipsRect, sheet: sheetRect,
    chipsVisible, chipsTotal, chipsOccluded, chipsBelowFold, chipDetail: chipDetail.slice(0, 4),
    chipsOverlappedBySheet: !!(chipsRect && sheetRect && chipsRect.b > sheetRect.t + 1 && sheeRect(chipsRect, sheetRect)),
    mapControlsDisplay, mapControlsRect, navCtrl, attrib,
    navCtrlOverlapsAppbar: !!(navCtrl && appbarRect && navCtrl.t < appbarRect.b),
    navCtrlOverlapsChips: !!(navCtrl && chipsRect && overlap(navCtrl, chipsRect) > 0),
    smallTargets: smallKey,
    smallTargetCount: small.length,
    layoutMode: getComputedStyle(document.querySelector(".app")).display === "grid" ? "desktop-2col" : "mobile-sheet",
    panelWidth: rect(document.querySelector(".panel"))?.w ?? null,
    canvas: rect(document.querySelector("#map canvas")),
    truncated: (() => { const l = []; for (const el of document.querySelectorAll("*")) { const s = getComputedStyle(el); if (s.display === "none") continue; if (s.overflowX === "auto" || s.overflowX === "scroll") continue; if (!(s.whiteSpace === "nowrap" || s.textOverflow === "ellipsis")) continue; if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) l.push({ cls: String(el.className || "").split(/\s+/)[0], over: el.scrollWidth - el.clientWidth }); } return l.sort((a, b) => b.over - a.over).slice(0, 5); })(),
  };
  function overlap(a, b) { return Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)); }
  function sheeRect(a, b) { return overlap(a, b) > 0; }
};

const browser = await chromium.launch();
const out = [];

async function run(w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, serviceWorkers: "block", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (opts.rootFont) await page.addInitScript((px) => { addEventListener("DOMContentLoaded", () => { document.documentElement.style.fontSize = px + "px"; }); }, opts.rootFont);
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#map canvas", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1600);
  const d = await page.evaluate(probe);
  const tag = opts.rootFont ? `textzoom200-${w}x${h}` : `${w}x${h}`;
  await page.screenshot({ path: path.join(SHOTS, `probe-${tag}.png`) });
  out.push({ w, h, kind: opts.rootFont ? "textzoom200" : "normal", ...d });
  console.log(`${tag.padEnd(22)} layout=${(d.layoutMode || "").padEnd(11)} ctrls=${String(d.mapControlsDisplay).padEnd(5)} chips ${d.chipsOccluded}/${d.chipsTotal} nascosti-sotto-foglio=${d.chipsBelowFold} small=${d.smallTargetCount} ovf=${d.overflowX}`);
  await ctx.close();
}

for (const [w, h] of VPS) await run(w, h);
for (const [w, h] of [[375, 667], [390, 844], [768, 1024], [1280, 800], [320, 568]]) await run(w, h, { rootFont: 32 });

await browser.close();
fs.writeFileSync(path.join(OUT, "metrics-occlusion.json"), JSON.stringify({
  generatedAt: new Date().toISOString(),
  method: {
    chips: "Hit-test (elementFromPoint) al centro di ogni chip: se il punto colpisce un elemento che non è un chip/button, il filtro è occluso e non cliccabile.",
    layout: "desktop-2col se .app ha display:grid (breakpoint CSS min-width:900px), altrimenti mobile-sheet.",
  },
  results: out,
}, null, 2));
console.log("\nScritto metrics-occlusion.json —", out.length, "misure");
