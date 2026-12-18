import sharp from "sharp";
import { readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

// Miniature 160 px per le schede (slot 62 px): generate dalle versioni 640 px
// gia presenti in public/photos. Le immagini grandi (640/1200) restano per
// dettaglio, hero e lightbox. Uso: npm run photos:thumbs
const dir = "public/photos";
let made = 0;
let skipped = 0;
for (const name of readdirSync(dir)) {
  if (!name.endsWith("-640.webp")) continue;
  const src = join(dir, name);
  const out = join(dir, name.replace("-640.webp", "-160.webp"));
  if (existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs) {
    skipped += 1;
    continue;
  }
  await sharp(src).resize({ width: 160, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out);
  made += 1;
}
console.log("Miniature 160 px: " + made + " generate, " + skipped + " gia aggiornate.");
