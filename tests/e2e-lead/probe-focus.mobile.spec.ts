import { test } from "@playwright/test";

test("probe-focus-mobile", async ({ page }) => {
  await page.goto("/#/mappa");
  await page.waitForTimeout(5000);

  const sheetBefore = await page.evaluate(() => {
    const r = document.querySelector(".sheet")?.getBoundingClientRect();
    return r ? { y: r.y, h: r.height } : null;
  });
  await page.locator(".sheet-grip").click();
  await page.waitForTimeout(900);
  const sheetAfter = await page.evaluate(() => {
    const r = document.querySelector(".sheet")?.getBoundingClientRect();
    return {
      y: r?.y,
      h: r?.height,
      grip: document.querySelector(".sheet-grip")?.getAttribute("aria-label"),
      bodyScroll: document.querySelector(".sheet-body")?.scrollHeight,
      bodyClient: document.querySelector(".sheet-body")?.clientHeight,
      controls: (() => {
        const c = document.querySelector(".map-controls");
        return c ? getComputedStyle(c).visibility : null;
      })(),
    };
  });
  console.log("SHEET " + JSON.stringify({ sheetBefore, sheetAfter }, null, 2));

  await page.locator(".sheet-head .chip").click();
  await page.waitForTimeout(900);
  console.log("SHEET_FULL " + JSON.stringify(await page.evaluate(() => {
    const r = document.querySelector(".sheet")?.getBoundingClientRect();
    return { y: r?.y, h: r?.height, btn: document.querySelector(".sheet-head .chip")?.textContent };
  })));

  // focus behaviour on detail
  await page.locator(".sheet-head .chip").click();
  await page.waitForTimeout(700);
  await page.locator(".card").first().click();
  await page.waitForTimeout(1200);
  console.log("FOCUS " + JSON.stringify(await page.evaluate(() => ({
    active: document.activeElement?.tagName + "." + (document.activeElement as HTMLElement)?.className,
    insideDetail: Boolean(document.activeElement?.closest(".detail")),
    detailScrollable: (() => {
      const d = document.querySelector(".detail-scroll");
      return d ? { sh: d.scrollHeight, ch: d.clientHeight } : null;
    })(),
  }))));
});
