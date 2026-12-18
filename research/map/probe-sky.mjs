import { chromium } from "playwright";
const base = process.argv[2] || "http://127.0.0.1:8795/";
const browser = await chromium.launch({ args: ["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base, { waitUntil: "domcontentloaded" });
await page.waitForSelector("#map canvas");
await page.waitForTimeout(8000);
// flusso reale: inquadra tutte le sedi (zoom ampio) poi 3D
await page.click('.map-controls .icon-btn[aria-label*="Inquadra"]');
await page.waitForTimeout(4000);
await page.click('.map-controls .icon-btn[aria-label*="3D"]');
await page.waitForTimeout(4500);
await page.screenshot({ path: "research/map/sky-fit3d.png" });
console.log("ok");
await browser.close();
