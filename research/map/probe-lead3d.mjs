import { chromium } from "playwright";
const base = process.argv[2] || "http://127.0.0.1:8795/";
const browser = await chromium.launch({ args: ["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on("pageerror", e => errs.push(String(e).slice(0,160)));
page.on("console", m => { if (m.type()==="error") errs.push(m.text().slice(0,160)); });
await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForSelector("#map canvas", { timeout: 30000 });
await page.waitForTimeout(9000);
const before = await page.evaluate(() => {
  const b = document.querySelector('.map-controls .icon-btn[aria-label*="3D"]');
  return { pressed: b?.getAttribute("aria-pressed"), disabled: b?.disabled };
});
await page.screenshot({ path: "research/map/lead-2d.png" });
await page.click('.map-controls .icon-btn[aria-label*="3D"]');
await page.waitForTimeout(3500);
const after = await page.evaluate(() => {
  const b = document.querySelector('.map-controls .icon-btn[aria-label*="3D"]');
  return { pressed: b?.getAttribute("aria-pressed"), disabled: b?.disabled };
});
await page.screenshot({ path: "research/map/lead-3d.png" });
console.log(JSON.stringify({ before, after, errs: errs.slice(0,4) }, null, 2));
await browser.close();
