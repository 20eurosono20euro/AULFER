// Audit responsive — parte 2: stati (sheet full, dettaglio, info), occlusione
// con hit-testing, e proxy dello zoom solo-testo (WCAG 1.4.4).
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://127.0.0.1:8802/";
const OUT = path.resolve("research/responsive");
const SHOTS = path.join(OUT, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

const VPS = [
  [320, 568], [375, 667], [390, 844], [414, 896], [768, 1024], [834, 1112],
  [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440],
  [568, 320], [667, 375], [844, 390], [896, 414],
];

const probe = () => {
  const vw = innerWidth, vh = innerHeight;
  const docEl = document.documentElement;
  const vis = (el) => {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const r = (sel) => {
    const el = document.querySelector(sel);
    if (!el || !vis(el)) return null;
    const b = el.getBoundingClientRect();
    return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) };
  };
  const area = (a, b) => (!a || !b ? 0 : Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)));

  // Hit-test: chi riceve davvero il click al centro del grip e della testa del foglio?
  const hitAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/)[0] : "";
    return { tag: el.tagName.toLowerCase(), cls, inAppbar: !!el.closest(".appbar"), inSheet: !!el.closest(".sheet") };
  };
  const grip = document.querySelector(".sheet-grip");
  const head = document.querySelector(".sheet-head");
  let gripHit = null, headHit = null, gripCovered = null, headCovered = null;
  if (grip && vis(grip)) {
    const b = grip.getBoundingClientRect();
    gripHit = hitAt(b.left + b.width / 2, b.top + b.height / 2);
    gripCovered = !!gripHit && !gripHit.inSheet;
  }
  if (head && vis(head)) {
    const b = head.getBoundingClientRect();
    headHit = hitAt(b.left + b.width / 2, b.top + b.height / 2);
    headCovered = !!headHit && !headHit.inSheet;
  }

  const appbar = r(".appbar"), sheet = r(".sheet"), controls = r(".map-controls"), tabbar = r(".tabbar"), search = r(".search");
  const cardCount = document.querySelectorAll(".card").length;
  const chipCount = document.querySelectorAll(".chip").length;

  // elementi fuori viewport non ritagliati da scroll container
  const clippedBy = (el) => {
    let n = el.parentElement;
    while (n && n !== docEl) {
      const s = getComputedStyle(n);
      if (s.overflowX !== "visible" || s.overflowY !== "visible") {
        const a = n.getBoundingClientRect(), b = el.getBoundingClientRect();
        if (b.right > a.right + 1 || b.left < a.left - 1) return n;
      }
      n = n.parentElement;
    }
    return null;
  };
  const out = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (!vis(el) || el.closest(".sr-only")) continue;
    const b = el.getBoundingClientRect();
    if (b.right > vw + 1 || b.left < -1) {
      if (clippedBy(el)) continue;
      out.push({ tag: el.tagName.toLowerCase(), cls: String(el.className || "").split(/\s+/)[0], over: Math.round(Math.max(b.right - vw, -b.left)) });
    }
  }
  out.sort((a, b) => b.over - a.over);

  return {
    viewport: { w: vw, h: vh },
    overflowX: docEl.scrollWidth - docEl.clientWidth,
    outCount: out.length, outWorst: out.slice(0, 5),
    cardCount, chipCount,
    rects: { appbar, sheet, controls, tabbar, search },
    overlapAppbarSheet: area(appbar, sheet),
    overlapControlsSheet: area(controls, sheet),
    overlapControlsAppbar: area(controls, appbar),
    gripHit, headHit, gripCovered, headCovered,
    mapCanvas: (() => { const c = document.querySelector("#map canvas"); if (!c) return null; const b = c.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; })(),
    controlsDisplay: (() => { const c = document.querySelector(".map-controls"); return c ? getComputedStyle(c).display : null; })(),
    // testo troncato con overflow ellipsis/nowrap
    truncated: (() => {
      const list = [];
      for (const el of document.querySelectorAll("*")) {
        if (!vis(el)) continue;
        const s = getComputedStyle(el);
        if (s.overflowX === "auto" || s.overflowX === "scroll") continue;
        if (!(s.whiteSpace === "nowrap" || s.textOverflow === "ellipsis")) continue;
        if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) list.push({ cls: String(el.className || "").split(/\s+/)[0], over: el.scrollWidth - el.clientWidth });
      }
      return list.sort((a, b) => b.over - a.over).slice(0, 5);
    })(),
  };
};

const browser = await chromium.launch();
const report = [];

async function openPage(w, h, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, serviceWorkers: "block", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (extra.rootFontPx) {
    await page.addInitScript((px) => {
      document.addEventListener("DOMContentLoaded", () => {
        document.documentElement.style.fontSize = px + "px";
      });
    }, extra.rootFontPx);
  }
  await page.goto(BASE + (extra.hash || ""), { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#map canvas", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(extra.wait ?? 1800);
  return { ctx, page };
}

for (const [w, h] of VPS) {
  for (const state of ["default", "full", "detail"]) {
    const { ctx, page } = await openPage(w, h);
    try {
      if (state === "full") {
        const btn = page.locator(".sheet-head .chip").first();
        if (await btn.count()) await btn.click().catch(() => {});
        await page.waitForTimeout(500);
      }
      if (state === "detail") {
        await page.locator(".card").first().click().catch(() => {});
        await page.waitForTimeout(700);
      }
      const data = await page.evaluate(probe);
      await page.screenshot({ path: path.join(SHOTS, `state-${state}-${w}x${h}.png`) });
      report.push({ w, h, state, ...data });
      console.log(`${state.padEnd(7)} ${(w + "x" + h).padEnd(10)} ovf=${data.overflowX} out=${data.outCount} a/s=${data.overlapAppbarSheet} gripCovered=${data.gripCovered} headCovered=${data.headCovered} cards=${data.cardCount} trunc=${data.truncated.length} ctrls=${data.controlsDisplay}`);
    } catch (e) {
      report.push({ w, h, state, error: String(e).slice(0, 200) });
      console.log(state, w + "x" + h, "ERROR", String(e).slice(0, 120));
    }
    await ctx.close();
  }
}

// zoom solo-testo: root font 32px (=200%) su viewport mobile/desktop
for (const [w, h] of [[375, 667], [390, 844], [768, 1024], [1280, 800]]) {
  const { ctx, page } = await openPage(w, h, { rootFontPx: 32, wait: 1600 });
  const data = await page.evaluate(probe);
  await page.screenshot({ path: path.join(SHOTS, `textzoom200-${w}x${h}.png`) });
  report.push({ w, h, state: "textzoom200", ...data });
  console.log(`textzoom ${(w + "x" + h).padEnd(10)} ovf=${data.overflowX} out=${data.outCount} a/s=${data.overlapAppbarSheet} trunc=${data.truncated.length} chips=${data.chipCount}`);
  await ctx.close();
}

await browser.close();
fs.writeFileSync(path.join(OUT, "metrics-states.json"), JSON.stringify({
  generatedAt: new Date().toISOString(),
  method: {
    states: "default = snap 'half'; full = tap su 'Espandi'; detail = tap sulla prima card",
    hitTest: "document.elementFromPoint al centro del grip e della testa del foglio: se l'elemento non appartiene a .sheet, il foglio è coperto (anche se l'appbar è un gradiente semitrasparente, intercetta i click).",
    textZoom: "Zoom solo-testo 200% emulato con font-size radice 32px (le dimensioni dei componenti sono in rem/em). Diverso dallo zoom di pagina completo (già coperto dal proxy 187x333).",
  },
  report,
}, null, 2));
console.log("\nScritto metrics-states.json —", report.length, "misure");
