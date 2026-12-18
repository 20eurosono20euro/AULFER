import { test } from "@playwright/test";

test("probe-mobile", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  await page.goto("/#/mappa");
  await page.waitForTimeout(6000);
  const base = await page.evaluate(() => {
    const box = (sel: string) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { x: r.x, y: r.y, w: r.width, h: r.height, pos: cs.position, display: cs.display, vis: cs.visibility };
    };
    return {
      vw: innerWidth,
      vh: innerHeight,
      sheet: box(".sheet"),
      sheetHead: document.querySelector(".sheet-head h2")?.textContent ?? null,
      sheetCount: document.querySelector(".sheet-count")?.textContent ?? null,
      sheetBody: box(".sheet-body"),
      cards: document.querySelectorAll(".card").length,
      firstCard: document.querySelector(".card")?.getAttribute("aria-label") ?? null,
      map: box("#map"),
      canvas: box("#map canvas"),
      controls: box(".map-controls"),
      grip: document.querySelector(".sheet-grip")?.getAttribute("aria-label") ?? null,
      expandBtn: Array.from(document.querySelectorAll(".sheet-head .chip")).map((e) => e.textContent),
      tabbar: box(".tabbar"),
      search: box("input[type=search]"),
      chips: Array.from(document.querySelectorAll(".chips .chip")).map((e) => e.textContent),
    };
  });
  console.log("MOBILE " + JSON.stringify(base, null, 2));

  // detail via card click
  await page.locator(".card").first().click();
  await page.waitForTimeout(1500);
  const detail = await page.evaluate(() => {
    const d = document.querySelector(".detail");
    const r = d?.getBoundingClientRect();
    return {
      hash: location.hash,
      exists: Boolean(d),
      box: r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null,
      title: document.querySelector("#detail-title")?.textContent ?? null,
      role: d?.getAttribute("role") ?? null,
      label: d?.getAttribute("aria-labelledby") ?? null,
    };
  });
  console.log("DETAIL " + JSON.stringify(detail, null, 2));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  console.log("AFTER_ESC " + JSON.stringify({ hash: await page.evaluate(() => location.hash), detail: await page.locator(".detail").count() }));

  // search
  await page.locator('input[type="search"]').fill("lettere");
  await page.waitForTimeout(600);
  const search = await page.evaluate(() => ({
    cards: document.querySelectorAll(".card").length,
    labels: Array.from(document.querySelectorAll(".card")).map((e) => e.getAttribute("aria-label")),
    count: document.querySelector(".sheet-count")?.textContent ?? null,
  }));
  console.log("SEARCH " + JSON.stringify(search, null, 2));

  await page.locator('input[type="search"]').fill("zzzznope");
  await page.waitForTimeout(600);
  const empty = await page.evaluate(() => ({
    cards: document.querySelectorAll(".card").length,
    emptyTitle: document.querySelector(".empty strong")?.textContent ?? null,
  }));
  console.log("EMPTY " + JSON.stringify(empty, null, 2));
  console.log("ERRORS " + JSON.stringify(errors));
});
