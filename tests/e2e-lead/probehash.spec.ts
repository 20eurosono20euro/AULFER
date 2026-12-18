import { test } from "@playwright/test";

test("probe-hash", async ({ page }) => {
  await page.goto("/#/mappa");
  await page.waitForTimeout(4000);

  await page.locator(".card").first().click();
  await page.waitForTimeout(1000);
  console.log("CARD_CLICK_HASH " + (await page.evaluate(() => location.hash)));

  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  console.log("ESC_HASH " + (await page.evaluate(() => location.hash)));

  await page.locator(".tabbar .tab").nth(1).click();
  await page.waitForTimeout(800);
  console.log("TAB2 " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    title: document.querySelector(".sheet-head h2")?.textContent,
    current: document.querySelector('.tab[aria-current="page"]')?.textContent,
    cards: document.querySelectorAll(".card").length,
    h3: Array.from(document.querySelectorAll(".section-title")).map((e) => e.textContent),
  }))));

  await page.goBack();
  await page.waitForTimeout(1200);
  console.log("BACK1 " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    title: document.querySelector(".sheet-head h2")?.textContent,
    current: document.querySelector('.tab[aria-current="page"]')?.textContent,
  }))));

  await page.goBack();
  await page.waitForTimeout(1200);
  console.log("BACK2 " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    detail: document.querySelectorAll(".detail").length,
    current: document.querySelector('.tab[aria-current="page"]')?.textContent,
  }))));

  await page.goto("/#/sede/biblioteca-lettere");
  await page.waitForTimeout(2500);
  console.log("DEEP " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    detail: document.querySelectorAll(".detail").length,
    title: document.querySelector("#detail-title")?.textContent,
    canvas: document.querySelectorAll("#map canvas").length,
    closeBtn: document.querySelectorAll('[aria-label="Torna alla mappa"]').length,
  }))));

  await page.goto("/#/info");
  await page.waitForTimeout(1500);
  console.log("INFO " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    info: document.querySelectorAll(".info-page").length,
    h1: document.querySelectorAll("h1").length,
    canvas: document.querySelectorAll("#map canvas").length,
  }))));

  await page.goto("/#/aperto");
  await page.waitForTimeout(2500);
  console.log("APERTO " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    title: document.querySelector(".sheet-head h2")?.textContent,
    cards: document.querySelectorAll(".card").length,
  }))));

  // unknown hash
  await page.goto("/#/nonesiste");
  await page.waitForTimeout(2000);
  console.log("UNKNOWN " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    title: document.querySelector(".sheet-head h2")?.textContent,
    current: document.querySelector('.tab[aria-current="page"]')?.textContent,
  }))));

  // singular count check
  await page.goto("/#/mappa");
  await page.waitForTimeout(2500);
  await page.locator('input[type="search"]').fill("lettere");
  await page.waitForTimeout(500);
  console.log("SINGLE " + JSON.stringify(await page.evaluate(() => ({
    count: document.querySelector(".sheet-count")?.textContent,
  }))));
});
