import { test } from "@playwright/test";

test("probe-3d", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text().slice(0, 160));
  });
  await page.goto("/#/mappa");
  await page.waitForTimeout(6000);

  const three = page.locator('.map-controls button[aria-label="Vista 3D degli edifici"]');
  const fit = page.locator('.map-controls button[aria-label="Inquadra tutte le sedi"]');
  console.log("BEFORE " + JSON.stringify({
    pressed: await three.getAttribute("aria-pressed"),
    disabled: await three.isDisabled(),
    label: await three.getAttribute("aria-label"),
  }));

  await three.click();
  await page.waitForTimeout(2000);
  console.log("AFTER_ON " + JSON.stringify({
    pressed: await three.getAttribute("aria-pressed"),
    disabled: await three.isDisabled(),
  }));

  await three.click();
  await page.waitForTimeout(2000);
  console.log("AFTER_OFF " + JSON.stringify({
    pressed: await three.getAttribute("aria-pressed"),
  }));

  await fit.click();
  await page.waitForTimeout(2500);
  console.log("AFTER_FIT " + JSON.stringify({
    hash: await page.evaluate(() => location.hash),
    mapStatus: await page.locator(".map-status").count(),
    canvas: await page.locator("#map canvas").count(),
  }));

  // hash nav + back
  await page.getByRole("button", { name: "Aperto" }).click();
  await page.waitForTimeout(800);
  const afterAperto = await page.evaluate(() => ({
    hash: location.hash,
    title: document.querySelector(".sheet-head h2")?.textContent,
  }));
  console.log("APERTO " + JSON.stringify(afterAperto));

  await page.goBack();
  await page.waitForTimeout(800);
  console.log("BACK " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    title: document.querySelector(".sheet-head h2")?.textContent,
    current: document.querySelector('.tab[aria-current="page"]')?.textContent,
  }))));

  // info route
  await page.getByRole("button", { name: "Info" }).click();
  await page.waitForTimeout(1000);
  console.log("INFO " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    info: document.querySelectorAll(".info-page").length,
    h1: document.querySelectorAll("h1").length,
  }))));

  // direct hash load of detail
  await page.goto("/#/sede/biblioteca-lettere");
  await page.waitForTimeout(2000);
  console.log("DIRECT_DETAIL " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    detail: document.querySelectorAll(".detail").length,
    title: document.querySelector("#detail-title")?.textContent,
  }))));
  console.log("ERRORS " + JSON.stringify(errors));
});
