import { test } from "@playwright/test";

test("probe-a11y-focus", async ({ page }) => {
  await page.goto("/#/mappa");
  await page.waitForTimeout(4000);
  await page.locator(".card").first().click();
  await page.waitForTimeout(1200);
  console.log("FOCUS_AFTER_OPEN " + JSON.stringify(await page.evaluate(() => ({
    active: document.activeElement?.tagName + "." + ((document.activeElement as HTMLElement)?.className || ""),
    inside: Boolean(document.activeElement?.closest(".detail")),
    detail: document.querySelectorAll(".detail").length,
    docOverflow: getComputedStyle(document.body).overflow,
  }))));

  // tab 20 times, see if focus escapes the dialog
  const outside: string[] = [];
  for (let i = 0; i < 25; i += 1) {
    await page.keyboard.press("Tab");
    const where = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return "BODY";
      return (el.closest(".detail") ? "in:" : "OUT:") + el.tagName + "." + (el.className || "");
    });
    outside.push(where);
  }
  console.log("TAB_ORDER " + JSON.stringify(outside, null, 1));
  console.log("ESCAPES " + outside.filter((x) => x.startsWith("OUT:")).length);

  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  console.log("CLOSED " + JSON.stringify(await page.evaluate(() => ({
    hash: location.hash,
    detail: document.querySelectorAll(".detail").length,
  }))));

  // Esc while focus inside search
  await page.locator('input[type="search"]').click();
  await page.locator(".card").first().click();
  await page.waitForTimeout(900);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  console.log("ESC_SEARCH " + (await page.evaluate(() => location.hash)));
});
