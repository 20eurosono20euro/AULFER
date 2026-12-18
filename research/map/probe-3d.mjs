import { chromium } from "playwright";
const base = process.argv[2] || "http://127.0.0.1:8794/";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0,200)); });
await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForSelector("#map canvas", { timeout: 30000 });
await page.waitForTimeout(6000);
const info = await page.evaluate(() => {
  const canvas = document.querySelector("#map canvas");
  const btns = [...document.querySelectorAll(".map-controls .icon-btn")].map((b) => ({
    label: b.getAttribute("aria-label"), pressed: b.getAttribute("aria-pressed"), disabled: b.disabled,
  }));
  const gl = (() => { try { return canvas.getContext("webgl2") ? "webgl2" : canvas.getContext("webgl") ? "webgl" : "none"; } catch { return "ctx-busy"; } })();
  return { canvas: canvas ? `${canvas.width}x${canvas.height}` : null, buttons: btns, gl, title: document.title };
});
console.log(JSON.stringify({ ...info, errors: errors.slice(0,5) }, null, 2));
await page.screenshot({ path: "research/map/state-initial.png" });
const btn3d = await page.$('.map-controls .icon-btn[aria-label*="3D"]');
if (btn3d) {
  const dis = await btn3d.isDisabled();
  console.log("3D button disabled:", dis);
  if (!dis) {
    await btn3d.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "research/map/state-after-3d.png" });
    console.log("clicked 3D");
  }
}
await browser.close();
