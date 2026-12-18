// Genera le icone PWA e l immagine Open Graph dal marchio SVG.
// Uso: node scripts/generate-icons.mjs (richiede Playwright con Chromium installato).
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FAVICON = resolve(ROOT, "public/favicon.svg");

function tileSvg({ rounded = true, scale = 1 }) {
  const svg = readFileSync(FAVICON, "utf8");
  const body = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const transform = scale === 1 ? "" : ` transform="translate(32 32) scale(${scale}) translate(-32 -32)"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">` +
    (rounded ? body : body.replace(/rx="15"/, "rx=\"0\"").replace(/<rect x="1.1"[^>]*\/>/, "").replace(/mask="url\(#c\)"/, `mask="url(#c)"`).replace("</defs>", `</defs><rect width="64" height="64" fill="url(#g)"/>`).replace(/<g mask/, `<g${transform} mask`)) +
    `</svg>`;
}

async function main() {
  mkdirSync(resolve(ROOT, "public/icons"), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const render = async (svg, size, out, opaque = false) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>html,body{margin:0;background:${opaque ? "#9a3b26" : "transparent"}}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    await page.screenshot({ path: resolve(ROOT, out), omitBackground: !opaque, clip: { x: 0, y: 0, width: size, height: size } });
    console.log("scritto", out, size + "x" + size);
  };
  const tile = tileSvg({ rounded: true, scale: 1 });
  const full = tileSvg({ rounded: false, scale: 1 });
  const maskable = tileSvg({ rounded: false, scale: 0.76 });
  await render(tile, 32, "public/favicon-32.png");
  await render(tile, 192, "public/icons/icon-192.png");
  await render(tile, 512, "public/icons/icon-512.png");
  await render(maskable, 512, "public/icons/icon-maskable-512.png");
  await render(full, 180, "public/apple-touch-icon.png", true);
  await browser.close();
}
main().catch((error) => { console.error(error); process.exit(1); });
