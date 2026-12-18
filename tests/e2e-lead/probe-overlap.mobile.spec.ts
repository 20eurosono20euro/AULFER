import { test } from "@playwright/test";

test("probe-overlap", async ({ page }) => {
  await page.goto("/#/mappa");
  await page.waitForTimeout(5000);
  const measure = async (label: string) => {
    const info = await page.evaluate(() => {
      const btn = document.querySelector('.map-controls button[aria-label="Inquadra tutte le sedi"]') as HTMLElement;
      const r = btn.getBoundingClientRect();
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      const top = document.elementFromPoint(cx, cy) as HTMLElement | null;
      return {
        rect: { x: r.x, y: r.y, w: r.width, h: r.height },
        topTag: top?.tagName,
        topClass: top?.className,
        hitsButton: Boolean(top?.closest(".map-controls")),
        sheetRect: (() => {
          const s = document.querySelector(".sheet")?.getBoundingClientRect();
          return s ? { y: s.y, h: s.height } : null;
        })(),
      };
    });
    console.log(label + " " + JSON.stringify(info));
  };
  await measure("HALF");
  await page.locator(".sheet-head .chip").click(); // Espandi
  await page.waitForTimeout(1000);
  await measure("FULL");
  await page.locator(".sheet-head .chip").click(); // Riduci
  await page.waitForTimeout(1000);
  await measure("BACK_HALF");
});
