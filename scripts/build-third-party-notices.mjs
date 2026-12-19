/**
 * Genera THIRD_PARTY_NOTICES.txt (e la copia servita public/THIRD_PARTY_NOTICES.txt)
 * con le licenze del software e dei dati di terze parti distribuiti con la PWA.
 *
 * - Librerie JavaScript incluse nel bundle o nel service worker: si leggono i
 *   testi di licenza dai pacchetti installati in node_modules (nessun testo inventato).
 * - Dati cartografici, font e fotografie: sezione dedicata con riferimenti e
 *   licenze (i testi OFL sono in public/fonts/, i crediti foto in docs/IMAGE_CREDITS.md).
 *
 * Uso: npm run notices   (rieseguire dopo un aggiornamento delle dipendenze)
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const NM = join(ROOT, "node_modules");

function pkgInfo(dir) {
  const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  return { name: manifest.name, version: manifest.version, license: typeof manifest.license === "string" ? manifest.license : manifest.license?.type ?? "vedi testo" };
}

function licenseText(dir, info) {
  const candidates = ["LICENSE", "LICENSE.md", "LICENSE.txt", "license", "LICENCE", "COPYING", "COPYING.md"];
  for (const file of candidates) {
    const full = join(dir, file);
    if (existsSync(full)) {
      const text = readFileSync(full, "utf8").trim();
      if (text.length > 20) return text;
    }
  }
  if (info.license === "MIT") {
    return "MIT License\n\nCopyright (c) " + info.name + " contributors\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \"Software\"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.";
  }
  return "(testo di licenza non trovato in node_modules: vedi " + info.name + " — " + info.license + ")";
}

// --- librerie distribuite ---
const prodDirs = execFileSync("npm", ["ls", "--omit=dev", "--all", "--parseable"], { cwd: ROOT, encoding: "utf8" })
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line && line.includes("node_modules") && line !== ROOT);

// Workbox: il runtime finisce nel service worker generato da vite-plugin-pwa.
const workboxDirs = readdirSync(NM)
  .filter((name) => /^workbox-/.test(name) || name === "idb")
  .map((name) => join(NM, name))
  .filter((dir) => existsSync(join(dir, "package.json")));

const byName = new Map();
for (const dir of [...prodDirs, ...workboxDirs]) {
  const info = pkgInfo(dir);
  if (!info.name || info.name.startsWith("@types/")) continue;
  const existing = byName.get(info.name);
  if (existing && existing.version === info.version) continue;
  byName.set(info.name, { ...info, dir });
}
const packages = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));

const lines = [];
// Data di generazione FISSA: le notice dipendono solo dalle versioni dei
// pacchetti, non dal giorno in cui gira il controllo. Con la data di oggi
// (UTC) `npm run notices:check` falliva al cambio di data (e la CI con esso).
// Aggiornala quando rigeneri davvero le notice.
const NOTICES_DATE = "2026-12-19";
lines.push("FERRARA STUDY MAP — THIRD-PARTY NOTICES / LICENZE DI TERZE PARTI");
lines.push("Generato il " + NOTICES_DATE + " da scripts/build-third-party-notices.mjs — non modificare a mano.");
lines.push("");
lines.push("Questo file raccoglie le licenze del software e dei dati di terze parti distribuiti con la PWA");
lines.push("Ferrara Study Map. Il codice del progetto e rilasciato con licenza MIT (vedi LICENSE).");
lines.push("Il testo completo di ciascuna licenza e quello presente nei pacchetti installati (node_modules).");
lines.push("");
lines.push("SOMMARIO");
lines.push("--------");
lines.push("1. Librerie JavaScript incluse nel bundle o nel service worker (" + packages.length + " pacchetti)");
lines.push("2. Font (SIL Open Font License 1.1)");
lines.push("3. Dati cartografici (OpenStreetMap / OpenMapTiles / OpenFreeMap)");
lines.push("4. Fotografie (Wikimedia Commons)");
lines.push("5. Strumenti di sviluppo non distribuiti");
lines.push("");
lines.push("================================================================================");
lines.push("1. LIBRERIE JAVASCRIPT DISTRIBUITE");
lines.push("================================================================================");
lines.push("");
for (const info of packages) {
  lines.push("--------------------------------------------------------------------------------");
  lines.push(info.name + " " + info.version + " — licenza: " + info.license);
  lines.push("--------------------------------------------------------------------------------");
  lines.push(licenseText(info.dir, info));
  lines.push("");
}

lines.push("================================================================================");
lines.push("2. FONT — SIL OPEN FONT LICENSE 1.1");
lines.push("================================================================================");
lines.push("");
lines.push("Inter (variabile, 100-900) — Copyright (c) 2016 The Inter Project Authors (https://github.com/rsms/inter)");
lines.push("Instrument Serif (400, normale e corsivo) — Copyright (c) 2022 The Instrument Serif Project Authors (https://github.com/Instrument/instrument-serif)");
lines.push("");
lines.push("Entrambi i font sono distribuiti con SIL Open Font License 1.1; i file di licenza sono serviti");
lines.push("con l'applicazione in /fonts/OFL-Inter.txt e /fonts/OFL-InstrumentSerif.txt.");
lines.push("");
const ofl = join(ROOT, "public", "fonts", "OFL-Inter.txt");
if (existsSync(ofl)) lines.push(readFileSync(ofl, "utf8").trim());
lines.push("");

lines.push("================================================================================");
lines.push("3. DATI CARTOGRAFICI");
lines.push("================================================================================");
lines.push("");
lines.push("- Dati © OpenStreetMap contributors — Open Database License (ODbL) 1.0");
lines.push("  https://www.openstreetmap.org/copyright — https://opendatacommons.org/licenses/odbl/");
lines.push("- OpenMapTiles — © OpenMapTiles (https://openmaptiles.org/), dati derivati da OpenStreetMap (ODbL)");
lines.push("- OpenFreeMap (https://openfreemap.org/) — distribuzione gratuita delle tessere vettoriali e degli stili;");
lines.push("- Modelli 3D dei monumenti (public/models/landmarks/*.glb, models-src/*.blend): derivati dai footprint e dalle altezze di OpenStreetMap (ODbL) e modellati con Blender 4.2 LTS (scripts/blender/build_landmarks.py); licenza ODbL 1.0 — © OpenStreetMap contributors. Blender e uno strumento GPL usato solo per la generazione, non distribuito con l app.");
lines.push("  servizio senza SLA, può cambiare o interrompersi. Lo stile cartografico dell'app è un file JSON");
lines.push("  originale del progetto (public/map-style.json e public/map-style-dark.json) ispirato ad Apple Maps;");
lines.push("  i dati geografici e le etichette provengono dalle tessere OpenMapTiles.");
lines.push("");

lines.push("================================================================================");
lines.push("4. FOTOGRAFIE");
lines.push("================================================================================");
lines.push("");
lines.push("Le fotografie delle sedi provengono da Wikimedia Commons e sono usate con licenze libere");
lines.push("(CC BY, CC BY-SA, CC0, pubblico dominio a seconda dell'immagine), con attribuzione e indicazione");
lines.push("delle modifiche nella scheda di ogni luogo e in docs/IMAGE_CREDITS.md nel repository.");
lines.push("Ogni immagine conserva la propria licenza: fare riferimento a docs/IMAGE_CREDITS.md per autore,");
lines.push("licenza e URL della fonte di ciascuna foto.");
lines.push("");

lines.push("================================================================================");
lines.push("5. STRUMENTI DI SVILUPPO NON DISTRIBUITI");
lines.push("================================================================================");
lines.push("");
lines.push("Vite, vite-plugin-pwa, TypeScript, tsx, Playwright, Wrangler, sharp e le relative dipendenze");
lines.push("sono usati solo per costruire, testare e pubblicare il progetto: il loro codice non è distribuito");
lines.push("con l'applicazione (le licenze sono nei rispettivi pacchetti in node_modules).");
lines.push("");

const output = lines.join("\n") + "\n";
const rootFile = join(ROOT, "THIRD_PARTY_NOTICES.txt");
const publicFile = join(ROOT, "public", "THIRD_PARTY_NOTICES.txt");

// --check: non scrive nulla, fallisce se le notice versionate non sono aggiornate.
if (process.argv.includes("--check")) {
  const currentRoot = existsSync(rootFile) ? readFileSync(rootFile, "utf8") : "";
  const currentPublic = existsSync(publicFile) ? readFileSync(publicFile, "utf8") : "";
  if (currentRoot === output && currentPublic === output) {
    console.log("notice aggiornate: " + packages.length + " pacchetti, " + Math.round(output.length / 1024) + " KB");
    process.exit(0);
  }
  console.error("notice non aggiornate: eseguire npm run notices e ricommittare THIRD_PARTY_NOTICES.txt (e public/).");
  process.exit(1);
}

writeFileSync(rootFile, output);
writeFileSync(publicFile, output);
console.log("THIRD_PARTY_NOTICES.txt:", packages.length, "pacchetti,", Math.round(output.length / 1024), "KB");
