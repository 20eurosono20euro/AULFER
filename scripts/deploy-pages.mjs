/**
 * Deploy su Cloudflare Pages con preflight non distruttivo.
 *
 *   npm run deploy:preflight   solo controlli (nessuna credenziale richiesta per i controlli locali)
 *   npm run deploy:pages       build + controlli + wrangler pages deploy
 *
 * Controlla: notice aggiornate, build verde, database_id D1 impostato in wrangler.toml,
 * autenticazione wrangler (login o CLOUDFLARE_API_TOKEN), poi ricorda i segreti da
 * impostare (ADMIN_TOKEN, TURNSTILE_SECRET_KEY, VITE_TURNSTILE_SITE_KEY) e le
 * verifiche post-deploy (docs/PUBLICATION.md §6).
 * Non crea account, non stampa né salva segreti.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK_ONLY = process.argv.includes("--check");
const env = { ...process.env, CI: "1" };

function run(cmd, args, quiet = false) {
  return spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8", env, stdio: quiet ? ["ignore", "pipe", "pipe"] : "inherit", timeout: 180000 });
}

const log = (line) => console.log(line);
function fail(lines) {
  console.error("");
  for (const line of lines) console.error(line);
  console.error("");
  process.exit(1);
}

log("Ferrara Study Map — preflight deploy Cloudflare Pages" + (CHECK_ONLY ? " (solo controlli)" : ""));
log("");

const toml = readFileSync(join(ROOT, "wrangler.toml"), "utf8");
const name = /name\s*=\s*"([^"]+)"/.exec(toml)?.[1] ?? "ferrara-study-map";
const dbId = /database_id\s*=\s*"([^"]+)"/.exec(toml)?.[1] ?? "";
const placeholder = !dbId || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(dbId);

// 1. notice aggiornate
const notices = run("node", ["scripts/build-third-party-notices.mjs", "--check"], true);
if (notices.status !== 0) {
  fail([
    "[1/4] Notice di terze parti non aggiornate.",
    "      Esegui: npm run notices   (e ricommitta THIRD_PARTY_NOTICES.txt e public/THIRD_PARTY_NOTICES.txt)",
  ]);
}
log("[1/4] notice aggiornate");

// 2. build
log("[2/4] build di produzione...");
const build = run("npm", ["run", "build"], true);
if (build.status !== 0) {
  console.error(build.stdout?.slice(-2000));
  console.error(build.stderr?.slice(-2000));
  fail(["[2/4] Build fallita: correggere gli errori prima del deploy."]);
}
log("[2/4] build verde (dist/ pronta)");

// 3. database_id D1 reale
if (placeholder) {
  fail([
    "[3/4] database_id D1 non impostato in wrangler.toml (valore attuale: " + (dbId || "assente") + ").",
    "      Passi:",
    "        1) npx wrangler login            (oppure: esporta CLOUDFLARE_API_TOKEN)",
    "        2) npx wrangler d1 create " + name,
    "        3) incolla il database_id restituito in wrangler.toml (sostituisci gli zeri)",
    "        4) npm run db:migrate:remote     (applica migrations/0001_init.sql al D1 remoto)",
    "        5) npm run deploy:pages",
    "",
    "      In alternativa puoi collegare il repository a Cloudflare Pages dal dashboard",
    "      e impostare il binding D1 DB da Settings -> Functions -> D1 database bindings.",
  ]);
}
log("[3/4] database_id D1 impostato (" + dbId.slice(0, 8) + "…): verificare di aver eseguito npm run db:migrate:remote");

// 4. autenticazione wrangler
const hasToken = Boolean(process.env.CLOUDFLARE_API_TOKEN);
if (!hasToken) {
  const who = run("npx", ["wrangler", "whoami"], true);
  if (who.status !== 0) {
    fail([
      "[4/4] wrangler non autenticato.",
      "      Esegui: npx wrangler login   (apre il browser e salva la sessione su questa macchina)",
      "      oppure esporta CLOUDFLARE_API_TOKEN con un token minimale (Workers Scripts: Edit, Pages: Edit, D1: Edit).",
    ]);
  }
}
log("[4/4] autenticazione wrangler ok" + (hasToken ? " (CLOUDFLARE_API_TOKEN)" : " (login locale)"));

log("");
log("Segreti e variabili da impostare sul progetto Pages (dashboard -> Settings -> Variables and Secrets):");
log("  - ADMIN_TOKEN           segreto, >= 16 caratteri (es. openssl rand -hex 32)");
log("  - TURNSTILE_SECRET_KEY  segreto (Turnstile -> widget -> Secret Key)");
log("  - VITE_TURNSTILE_SITE_KEY  variabile di BUILD (Turnstile -> widget -> Site Key)");
log("  oppure, con wrangler: npx wrangler pages secret put ADMIN_TOKEN  (e TURNSTILE_SECRET_KEY)");
log("");

if (CHECK_ONLY) {
  log("Preflight OK: pronto per il deploy. Passi successivi:");
  log("  npm run db:migrate:remote   (se non gia' fatto)");
  log("  npm run deploy:pages");
  log("  verifiche post-deploy: docs/PUBLICATION.md §6");
  process.exit(0);
}

log("Deploy su Cloudflare Pages (progetto " + name + ")...");
const deploy = run("npx", ["wrangler", "pages", "deploy", "dist", "--project-name", name, "--branch", "main"]);
if (deploy.status !== 0) {
  fail([
    "Deploy non riuscito.",
    "      Se il progetto Pages non esiste, crealo prima dal dashboard (Workers & Pages -> Create -> Pages -> Connect to Git)",
    "      oppure con: npx wrangler pages project create " + name + " --production-branch main",
    "      Poi rilancia: npm run deploy:pages",
  ]);
}
log("");
log("Deploy completato. Verifiche post-deploy (docs/PUBLICATION.md §6):");
log("  - GET /api/health -> ok:true");
log("  - /THIRD_PARTY_NOTICES.txt raggiungibile e linkato in Info");
log("  - mappa (chiara e scura), 3D, scheda sede, voto, segnalazione con Turnstile, moderazione admin");
log("  - retention: dopo un POST report, le segnalazioni oltre 180 giorni non compaiono in admin");
