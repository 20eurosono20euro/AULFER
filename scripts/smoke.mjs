import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync(".artifacts", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("requestfailed", (r) => errors.push("reqfail: " + r.url().slice(0, 120) + " " + (r.failure()?.errorText ?? "")));
await page.goto("http://127.0.0.1:8787/", { waitUntil: "networkidle", timeout: 45000 });
await page.waitForTimeout(2500);
const info = await page.evaluate(() => ({
  title: document.title,
  cards: document.querySelectorAll(".card").length,
  chips: document.querySelectorAll(".chip").length,
  tabs: [...document.querySelectorAll(".tab")].map((t) => t.textContent.trim()),
  mapCanvas: !!document.querySelector("#map canvas"),
  canvasSize: (() => { const c = document.querySelector("#map canvas"); return c ? [c.width, c.height] : null; })(),
  sheetH: getComputedStyle(document.documentElement).getPropertyValue("--sheet-h"),
  scrollW: document.documentElement.scrollWidth,
  innerW: window.innerWidth,
  bodyText: document.body.innerText.slice(0, 300),
}));
await page.screenshot({ path: ".artifacts/home-mobile.png", fullPage: false });
console.log(JSON.stringify(info, null, 1));
console.log("ERRORI:", errors.length ? errors.join("\n") : "(nessuno)");
await browser.close();
