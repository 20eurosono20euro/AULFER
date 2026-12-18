// Audit responsive — parte 4: occlusione reale clip-aware + copertura appbar per stato.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://127.0.0.1:8802/";
const OUT = path.resolve("research/responsive");
const SHOTS = path.join(OUT, "shots");

const probe = () => {
  const vw = innerWidth, vh = innerHeight;
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
  const shown = (el) => { if (!el) return false; const s = getComputedStyle(el); return s.display !== "none" && s.visibility !== "hidden"; };
  const hitInfo = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const chain = [];
    for (let n = el; n && chain.length < 4; n = n.parentElement) chain.push(String(n.className || n.tagName).split(/\s+/)[0]);
    return { tag: el.tagName.toLowerCase(), cls: String(el.className || "").split(/\s+/)[0], chain, inSheet: !!el.closest(".sheet"), inAppbar: !!el.closest(".appbar"), inMapCtrl: !!el.closest(".map-controls"), inTabbar: !!el.closest(".tabbar") };
  };
  const clippedRect = (el) => {
    let r = el.getBoundingClientRect();
    let box = { t: r.top, b: r.bottom, l: r.left, r: r.right };
    for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.overflowX !== "visible" || s.overflowY !== "visible") {
        const a = n.getBoundingClientRect();
        box = { t: Math.max(box.t, a.top), b: Math.min(box.b, a.bottom), l: Math.max(box.l, a.left), r: Math.min(box.r, a.right) };
      }
    }
    return box;
  };

  // chip: considero solo quelli interamente dentro la clip-box dello scroll container
  const chipsEl = document.querySelector(".chips");
  const chipsBox = chipsEl ? rect(chipsEl) : null;
  const chipStats = { total: 0, fullyVisible: 0, scrollClipped: 0, occluded: 0, details: [] };
  if (chipsEl && shown(chipsEl)) {
    for (const chip of chipsEl.querySelectorAll(".chip")) {
      chipStats.total += 1;
      const box = clippedRect(chip);
      const r = chip.getBoundingClientRect();
      const fully = box.r - box.l >= r.width - 1 && box.b - box.t >= r.height - 1;
      if (!fully) { chipStats.scrollClipped += 1; continue; }
      chipStats.fullyVisible += 1;
      const cx = box.l + (box.r - box.l) / 2, cy = box.t + (box.b - box.t) / 2;
      if (cy > vh || cx > vw || cx < 0 || cy < 0) { chipStats.details.push({ text: chip.textContent.trim().slice(0, 16), why: "fuori viewport" }); chipStats.occluded += 1; continue; }
      const h = hitInfo(cx, cy);
      if (!h || (!h.inAppbar && !h.inSheet)) { chipStats.occluded += 1; chipStats.details.push({ text: chip.textContent.trim().slice(0, 16), hit: h }); }
      else if (h.inSheet && !h.inAppbar) { chipStats.occluded += 1; chipStats.details.push({ text: chip.textContent.trim().slice(0, 16), why: "coperto dal foglio", hit: h }); }
    }
  }

  // copertura dei contenuti appbar (search + chips) per stato
  const search = document.querySelector(".search");
  const searchBox = search ? rect(search) : null;
  const searchHit = searchBox && searchBox.b <= vh ? hitInfo(searchBox.l + searchBox.w / 2, searchBox.t + searchBox.h / 2) : null;
  const searchClickable = !!searchHit && (searchHit.tag === "input" || searchHit.tag === "label" || !!document.querySelector(".search")?.contains(document.elementFromPoint(searchBox.l + searchBox.w / 2, searchBox.t + searchBox.h / 2)));

  const appbar = rect(document.querySelector(".appbar"));
  const sheet = rect(document.querySelector(".sheet"));
  const tabbar = rect(document.querySelector(".tabbar"));
  const controls = document.querySelector(".map-controls");
  const controlsRect = controls ? rect(controls) : null;
  const controlsShown = shown(controls);

  // tabbar: ogni tab deve essere cliccabile
  const tabs = [];
  for (const tab of document.querySelectorAll(".tab")) {
    const b = tab.getBoundingClientRect();
    const h = hitInfo(b.left + b.width / 2, b.top + b.height / 2);
    tabs.push({ label: tab.textContent.trim().slice(0, 10), w: Math.round(b.width), h: Math.round(b.height), hit: h ? (h.inTabbar ? "tabbar" : h.cls) : "null" });
  }

  return {
    viewport: { w: vw, h: vh },
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    appbar, sheet, tabbar, controlsRect, controlsShown, chipsBox, searchBox,
    sheetOverAppbarPx: appbar && sheet ? Math.max(0, appbar.b - sheet.t) : 0,
    searchClickable, searchHit,
    chips: chipStats,
    tabs,
    sheetScrollable: (() => { const b = document.querySelector(".sheet-body"); if (!b) return null; return { clientH: b.clientHeight, scrollH: b.scrollHeight, scrollable: b.scrollHeight > b.clientHeight + 1 }; })(),
    cardsVisible: (() => { const body = document.querySelector(".sheet-body"); if (!body) return 0; const br = body.getBoundingClientRect(); let n = 0; for (const c of document.querySelectorAll(".card")) { const r = c.getBoundingClientRect(); if (r.top >= br.top - 1 && r.bottom <= br.bottom + 1) n += 1; } return n; })(),
    cardCount: document.querySelectorAll(".card").length,
  };
};

const browser = await chromium.launch();
const out = [];

const VPS = [
  [320, 568], [360, 640], [375, 667], [390, 844], [414, 896], [430, 932],
  [768, 1024], [834, 1112], [1024, 768], [1280, 800], [1440, 900],
  [1920, 1080], [2560, 1440], [568, 320], [667, 375], [844, 390], [896, 414], [932, 430],
];

async function run(w, h, state, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, serviceWorkers: "block", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (opts.rootFont) await page.addInitScript((px) => { addEventListener("DOMContentLoaded", () => { document.documentElement.style.fontSize = px + "px"; }); }, opts.rootFont);
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#map canvas", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1500);
  if (state === "full") {
    const btn = page.locator(".sheet-head .chip").first();
    if (await btn.count()) await btn.click().catch(() => {});
    await page.waitForTimeout(500);
  }
  if (state === "peek") {
    const grip = page.locator(".sheet-grip");
    if (await grip.count()) { await grip.click().catch(() => {}); await page.waitForTimeout(450); }
    const grip2 = page.locator(".sheet-grip");
    if (await grip2.count()) { await grip2.click().catch(() => {}); await page.waitForTimeout(450); }
  }
  const d = await page.evaluate(probe);
  const tag = `${state}-${w}x${h}${opts.rootFont ? "-tz" : ""}`;
  await page.screenshot({ path: path.join(SHOTS, `cov-${tag}.png`) });
  out.push({ w, h, state, textzoom: !!opts.rootFont, ...d });
  console.log(`${tag.padEnd(26)} sheetOverAppbar=${String(d.sheetOverAppbarPx).padStart(3)} searchClick=${d.searchClickable} chips ${d.chips.occluded}occ/${d.chips.fullyVisible}vis/${d.chips.scrollClipped}clip tabs=${d.tabs.map((t) => t.hit).join(",")} cardsVis=${d.cardsVisible}/${d.cardCount} ctrls=${d.controlsShown}`);
  await ctx.close();
}

for (const [w, h] of VPS) {
  for (const state of ["default", "full", "peek"]) {
    try { await run(w, h, state); } catch (e) { console.log(w + "x" + h, state, "ERR", String(e).slice(0, 100)); }
  }
}
for (const [w, h] of [[375, 667], [390, 844], [1280, 800], [320, 568]]) {
  for (const state of ["default", "full"]) {
    try { await run(w, h, state, { rootFont: 32 }); } catch (e) { console.log(w + "x" + h, state, "ERR", String(e).slice(0, 100)); }
  }
}

await browser.close();
fs.writeFileSync(path.join(OUT, "metrics-coverage.json"), JSON.stringify({
  generatedAt: new Date().toISOString(),
  method: {
    chips: "Un chip è occluso se, dopo il ritaglio dello scroll container (.chips, overflow-x:auto), il suo centro colpisce qualcosa che non appartiene a .appbar/.sheet oppure appartiene al foglio.",
    states: "default (snap half), full (tap su Espandi), peek (due tap sul grip)",
    textzoom: "font-size radice 32px = 200% (zoom solo testo, WCAG 1.4.4)",
  },
  results: out,
}, null, 2));
console.log("\nScritto metrics-coverage.json —", out.length, "misure");
