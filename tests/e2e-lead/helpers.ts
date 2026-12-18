import { expect, type Page } from "@playwright/test";

/** Errori JavaScript non gestiti: ogni test deve poterli far fallire. */
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });
  return errors;
}

/**
 * Attende che la mappa sia pronta: canvas presente e overlay di caricamento
 * rimosso (App monta `.map-status` finché lo stato non è "ready").
 */
export async function waitForMapReady(page: Page): Promise<void> {
  await expect(page.locator("#map canvas")).toBeVisible();
  await expect(page.locator(".map-status")).toHaveCount(0);
}

/** Apre una rotta hash e attende il marker della vista. */
export async function gotoRoute(page: Page, hash: string, ready: string): Promise<void> {
  await page.goto("/#" + hash);
  await expect(page.locator(ready)).toBeVisible();
}
