import { test } from "@playwright/test";

test("probe", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200));
  });
  await page.goto("/#/mappa");
  await page.waitForTimeout(8000);
  const info = await page.evaluate(() => {
    const canvas = document.querySelector("#map canvas") as HTMLCanvasElement | null;
    const box = canvas?.getBoundingClientRect();
    const three = document.querySelector(
      '.map-controls button[aria-label="Vista 3D degli edifici"]',
    ) as HTMLButtonElement | null;
    const fit = document.querySelector(
      '.map-controls button[aria-label="Inquadra tutte le sedi"]',
    ) as HTMLButtonElement | null;
    const locate = document.querySelector(
      '.map-controls button[aria-label="Mostra la mia posizione"]',
    ) as HTMLButtonElement | null;
    const mapStatus = document.querySelector(".map-status")?.textContent ?? null;
    return {
      canvas: canvas ? { w: box!.width, h: box!.height } : null,
      three: three ? { pressed: three.getAttribute("aria-pressed"), disabled: three.disabled } : null,
      fit: fit ? { disabled: fit.disabled } : null,
      locate: locate ? { disabled: locate.disabled } : null,
      mapStatus,
      cards: document.querySelectorAll(".card").length,
      sheet: document.querySelector(".sheet")?.getBoundingClientRect().toJSON() ?? null,
      tabbar: document.querySelector(".tabbar")?.getBoundingClientRect().toJSON() ?? null,
      title: document.querySelector(".sheet-head h2")?.textContent ?? null,
      sheetCount: document.querySelector(".sheet-count")?.textContent ?? null,
      hash: location.hash,
    };
  });
  console.log("PROBE " + JSON.stringify(info, null, 2));
  console.log("ERRORS " + JSON.stringify(errors, null, 2));
});
