import { chromium } from "playwright";

const widths = [
  [320, 568],
  [375, 667],
  [390, 844],
  [414, 896],
  [768, 1024],
  [1024, 768],
  [1440, 900],
];

const browser = await chromium.launch();
const report = [];
for (const [width, height] of widths) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:8792/#/mappa", { waitUntil: "networkidle" });
  await page.waitForSelector("#map canvas");
  await page.waitForTimeout(900);
  const data = await page.evaluate(() => {
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
    };
    const sizes = [...document.querySelectorAll("button, a.icon-btn, .chip, .tab")].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }).map((el) => ({
      label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 28),
      cls: el.className.toString().slice(0, 30),
      w: +el.getBoundingClientRect().width.toFixed(1),
      h: +el.getBoundingClientRect().height.toFixed(1),
    }));
    const small = sizes.filter((s) => Math.min(s.w, s.h) < 40);
    return {
      docScrollW: document.documentElement.scrollWidth,
      bodyScrollW: document.body.scrollWidth,
      innerW: window.innerWidth,
      innerH: window.innerHeight,
      appbar: rect(".appbar"),
      sheet: rect(".sheet"),
      tabbar: rect(".tabbar"),
      mapPane: rect(".map-pane"),
      panel: rect(".panel"),
      search: (() => { const el = document.querySelector(".search input"); return el ? { font: getComputedStyle(el).fontSize, h: rect(".search input").h } : null; })(),
      minTargets: sizes.length,
      small: small.slice(0, 12),
      smallCount: small.length,
      statusPill: (() => { const el = document.querySelector(".status-pill"); if (!el) return null; const s = getComputedStyle(el); return { fg: s.color, bg: s.backgroundColor, font: s.fontSize, h: rect(".status-pill").h }; })(),
    };
  });
  report.push({ width, height, ...data });
  await context.close();
}
await browser.close();
console.log(JSON.stringify(report, null, 1));
