#!/usr/bin/env node
/**
 * Pubblicazione Cloudflare one-shot per Ferrara Study Map.
 *
 *   npm run publish:dry      piano e precondizioni locali, nessuna modifica (funziona senza auth)
 *   npm run publish:check    preflight con auth: verifica lo stato senza modificare nulla
 *   npm run publish          autorizzazione → D1 → migrazioni → Pages → Turnstile → segreti → build → deploy → verifica
 *
 * Cosa fa (idempotente: riusa ciò che esiste):
 *   1. verifica l autorizzazione Cloudflare (wrangler whoami; in alternativa token in ~/.config/fsm/cloudflare-token) e risolve l Account ID;
 *   2. crea/riusa il database D1 ferrara-study-map, scrive database_id in wrangler.toml se è il placeholder (mostra il diff),
 *      applica le migrazioni remote (wrangler d1 migrations apply ferrara-study-map --remote);
 *   3. crea/riusa il progetto Pages ferrara-study-map (production branch main);
 *   4. crea/riusa il widget Turnstile "Ferrara Study Map" (hostname del progetto, modalità managed);
 *   5. imposta i segreti Pages TURNSTILE_SECRET_KEY e ADMIN_TOKEN (32 hex casuali se assente) via `wrangler pages secret put` (stdin);
 *      i segreti sono salvati SOLO in .tmp/deploy-secrets.json (permessi 600, .tmp/ è in .gitignore) e mai stampati in chiaro;
 *   6. esegue `npm run build` con VITE_TURNSTILE_SITE_KEY=<sitekey>;
 *   7. esegue `wrangler pages deploy dist --project-name ferrara-study-map --branch <branch>`;
 *   8. attende /api/health e lancia scripts/verify-deploy.mjs sull URL pubblico (--skip-verify per saltarlo).
 *
 * Non fa: login (va fatto dall utente), commit/push, dominio custom, creazione account, stampa di segreti.
 * Vedi docs/PUBLISH_RUNBOOK.md.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PROJECT_NAME = "ferrara-study-map";
const DEFAULT_DOMAIN = "ferrara-study-map.pages.dev";
const DB_NAME = "ferrara-study-map";
const WIDGET_NAME = "Ferrara Study Map";
const ACCOUNT_ID_RE = /^[a-f0-9]{32}$/i;
const PLACEHOLDER_RE = /^0{8}-0{4}-0{4}-0{4}-0{12}$/;
const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const TOML_PATH = join(ROOT, "wrangler.toml");
const DEPLOY_SECRETS_PATH = join(ROOT, ".tmp", "deploy-secrets.json");
const API_BASE = "https://api.cloudflare.com/client/v4";
const BASE_ENV = { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false", NO_COLOR: "1" };

// ---------- argomenti e output ----------

let opts = null;
let AUTH = null;
const SECRETS = new Set();

function usage() {
  console.log([
    "Uso: node scripts/cloudflare-publish.mjs [--dry-run | --check] [--yes] [--skip-verify] [--account-id <id>] [--domain <host>]",
    "",
    "  --dry-run        piano e precondizioni locali; nessuna modifica; funziona senza autorizzazione Cloudflare",
    "  --check          preflight con autorizzazione: verifica lo stato (D1, migrazioni, Pages, Turnstile, segreti) senza modifiche;",
    "                   exit 0 se `npm run publish` può procedere, 1 se c e un blocco",
    "  --yes, -y        non chiede conferma prima di procedere (utile in sessioni non interattive)",
    "  --skip-verify    non esegue scripts/verify-deploy.mjs al termine del deploy",
    "  --account-id     forza l Account ID Cloudflare (32 hex); altrimenti env CLOUDFLARE_ACCOUNT_ID, ~/.config/fsm/cloudflare-account, whoami",
    "  --domain <host>  forza l hostname del widget Turnstile (default: dominio .pages.dev del progetto)",
    "  --help, -h       questo aiuto",
    "",
    "Autorizzazione (una volta sola, a carico dell utente):",
    "  npx wrangler login   |   npx wrangler login --device",
    "  oppure API token in ~/.config/fsm/cloudflare-token (chmod 600) + Account ID in ~/.config/fsm/cloudflare-account",
    "  (permessi token: Account Settings Read, D1 Edit, Cloudflare Pages Edit, Account Turnstile Edit).",
    "",
    "Variabili: ADMIN_TOKEN (>= 16 car.), TURNSTILE_SITE_KEY / TURNSTILE_SECRET_KEY (widget creato a mano),",
    "  CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, FSM_CONFIG_DIR (default ~/.config/fsm).",
  ].join("\n"));
}

function parseArgs(argv) {
  const o = { dryRun: false, check: false, yes: false, skipVerify: false, help: false, accountId: "", domain: "" };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") o.dryRun = true;
    else if (arg === "--check") o.check = true;
    else if (arg === "--yes" || arg === "-y") o.yes = true;
    else if (arg === "--skip-verify" || arg === "--no-verify") o.skipVerify = true;
    else if (arg === "--help" || arg === "-h") o.help = true;
    else if (arg === "--account-id" || arg === "--domain") {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) throw new Error("Manca il valore per " + arg);
      i += 1;
      if (arg === "--account-id") o.accountId = value;
      else o.domain = value;
    } else if (arg.startsWith("--account-id=")) o.accountId = arg.slice(13);
    else if (arg.startsWith("--domain=")) o.domain = arg.slice(9);
    else throw new Error("Argomento non riconosciuto: " + arg);
  }
  if (o.dryRun && o.check) throw new Error("--dry-run e --check sono alternativi: --dry-run non richiede auth, --check sì.");
  return o;
}

function redact(text) {
  let out = String(text ?? "");
  for (const secret of SECRETS) if (secret && secret.length >= 8) out = out.split(secret).join("***");
  return out;
}
function addSecret(value) { if (typeof value === "string" && value.length >= 8) SECRETS.add(value); }
function maskEnd(value) { const text = String(value ?? ""); return text.length <= 4 ? "…" : "…" + text.slice(-4); }
function say(line = "") { console.log(redact(line)); }
function note(line) { console.warn(redact(line)); }

class PublishError extends Error {
  constructor(message, hints = []) { super(message); this.name = "PublishError"; this.hints = hints; }
}
class ApiError extends Error {
  constructor(status, message) { super(message); this.name = "ApiError"; this.status = status; }
}

function authHelp() {
  return [
    "Autorizza Cloudflare in uno di questi modi (una volta sola):",
    "  a) npx wrangler login            (apre il browser; la sessione resta su questa macchina)",
    "  b) npx wrangler login --device   (codice dispositivo, senza browser)",
    "  c) salva un API token minimale in ~/.config/fsm/cloudflare-token (chmod 600) e l Account ID in ~/.config/fsm/cloudflare-account",
    "     permessi token: Account Settings Read, D1 Edit, Cloudflare Pages Edit, Account Turnstile Edit",
    "Poi rilancia: npm run publish",
  ];
}

function printHeader(mode) {
  say("Ferrara Study Map — pubblicazione Cloudflare Pages + D1 + Turnstile");
  say("Modalità: " + mode + " · progetto " + PROJECT_NAME + " · URL atteso https://" + DEFAULT_DOMAIN);
  say("");
}

// ---------- processo e wrangler ----------

function wranglerInvocation() {
  const jsBin = join(ROOT, "node_modules", "wrangler", "bin", "wrangler.js");
  if (existsSync(jsBin)) return { cmd: process.execPath, prefix: [jsBin] };
  const shim = join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "wrangler.cmd" : "wrangler");
  if (existsSync(shim)) return { cmd: shim, prefix: [] };
  return { cmd: process.platform === "win32" ? "npx.cmd" : "npx", prefix: ["wrangler"] };
}

function wranglerEnv(extra = {}) {
  const env = { ...BASE_ENV, ...extra };
  if (AUTH?.token) env.CLOUDFLARE_API_TOKEN = AUTH.token;
  if (AUTH?.accountId) env.CLOUDFLARE_ACCOUNT_ID = AUTH.accountId;
  return env;
}

function runWrangler(args, { input, env, allowFail = false, timeout = 180000 } = {}) {
  const { cmd, prefix } = wranglerInvocation();
  const result = spawnSync(cmd, [...prefix, ...args], {
    cwd: ROOT,
    env: wranglerEnv(env),
    encoding: "utf8",
    input,
    stdio: ["pipe", "pipe", "pipe"],
    timeout,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw new PublishError("Impossibile eseguire wrangler (" + args.slice(0, 2).join(" ") + "): " + result.error.message, ["Verifica che le dipendenze siano installate (npm ci) e riprova."]);
  const status = result.status ?? 1;
  const stdout = result.stdout ?? "";
  const stderr = result.stderr ?? "";
  if (status !== 0 && !allowFail) {
    const tail = (stderr.trim() || stdout.trim()).split("\n").slice(-8);
    throw new PublishError("Comando wrangler fallito: wrangler " + args.join(" ") + " (exit " + status + ")", tail.map((line) => redact(line)));
  }
  return { status, stdout, stderr };
}

function runInherit(cmd, args, { env = BASE_ENV, timeout = 600000 } = {}) {
  const result = spawnSync(cmd, args, { cwd: ROOT, env, stdio: "inherit", timeout });
  if (result.error) throw new PublishError("Impossibile eseguire " + cmd + " " + args.join(" ") + ": " + result.error.message);
  return result.status ?? 1;
}

function parseJsonLoose(text) {
  const raw = String(text ?? "").trim();
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { /* prova a estrarre il blocco JSON */ }
  for (const [open, close] of [["{", "}"], ["[", "]"]]) {
    const start = raw.indexOf(open);
    const end = raw.lastIndexOf(close);
    if (start !== -1 && end > start) { try { return JSON.parse(raw.slice(start, end + 1)); } catch { /* prova il prossimo */ } }
  }
  return null;
}

function readOptional(path) { try { return readFileSync(path, "utf8"); } catch { return null; } }
function readTrim(path) { try { return readFileSync(path, "utf8").trim(); } catch { return ""; } }

// ---------- autorizzazione ----------

function configPaths() {
  const home = homedir();
  const fsmDir = process.env.FSM_CONFIG_DIR || join(home, ".config", "fsm");
  const xdg = process.env.XDG_CONFIG_HOME || join(home, ".config");
  return {
    fsmDir,
    tokenFile: join(fsmDir, "cloudflare-token"),
    accountFile: join(fsmDir, "cloudflare-account"),
    wranglerConfigs: [join(xdg, ".wrangler", "config", "default.toml"), join(home, ".wrangler", "config", "default.toml")],
  };
}

function readOAuth() {
  for (const path of configPaths().wranglerConfigs) {
    const text = readOptional(path);
    if (!text) continue;
    const match = /^\s*oauth_token\s*=\s*"([^"]+)"/m.exec(text);
    if (match?.[1]) return { token: match[1], path };
  }
  return null;
}

function storedAuthInputs() {
  const paths = configPaths();
  const envToken = (process.env.CLOUDFLARE_API_TOKEN ?? "").trim();
  const fileToken = readTrim(paths.tokenFile);
  const token = envToken || fileToken || "";
  const tokenSource = envToken ? "env CLOUDFLARE_API_TOKEN" : fileToken ? paths.tokenFile : "";
  const envAccount = (process.env.CLOUDFLARE_ACCOUNT_ID ?? "").trim();
  const fileAccount = readTrim(paths.accountFile);
  let explicitAccount = "";
  let accountSource = "";
  if (opts.accountId) { explicitAccount = opts.accountId.trim(); accountSource = "--account-id"; }
  else if (envAccount) { explicitAccount = envAccount; accountSource = "env CLOUDFLARE_ACCOUNT_ID"; }
  else if (fileAccount) { explicitAccount = fileAccount; accountSource = paths.accountFile; }
  if (explicitAccount && !ACCOUNT_ID_RE.test(explicitAccount)) {
    throw new PublishError("Account ID non valido: " + JSON.stringify(explicitAccount) + " (atteso: 32 caratteri esadecimali).", ["Controlla " + accountSource + " oppure rimuovilo: verrà ricavato da `wrangler whoami`."]);
  }
  return { paths, envToken, fileToken, token, tokenSource, explicitAccount, accountSource };
}

function resolveAuth({ quiet = false } = {}) {
  const inputs = storedAuthInputs();
  if (inputs.token) addSecret(inputs.token);
  if (!quiet) say("• Autorizzazione Cloudflare (wrangler whoami)...");
  const who = runWrangler(["whoami", "--json"], { allowFail: true, env: inputs.token ? { CLOUDFLARE_API_TOKEN: inputs.token } : {}, timeout: 45000 });
  const info = parseJsonLoose(who.stdout);
  if (who.status !== 0 || !info || info.loggedIn !== true) {
    if (inputs.token) {
      throw new PublishError("Il token Cloudflare in " + inputs.tokenSource + " non è valido o è scaduto (wrangler whoami ha fallito).", ["Verifica il token (permessi: Account Settings Read, D1 Edit, Cloudflare Pages Edit, Account Turnstile Edit) e riprova.", "Oppure usa `npx wrangler login` / `npx wrangler login --device`."]);
    }
    throw new PublishError("Cloudflare non è autorizzato su questa macchina.", authHelp());
  }
  const accounts = (Array.isArray(info.accounts) ? info.accounts : [])
    .map((account) => ({ id: String(account?.id ?? account?.account?.id ?? account?.account_id ?? account?.uuid ?? ""), name: String(account?.name ?? account?.account?.name ?? "") }))
    .filter((account) => account.id);
  let accountId = inputs.explicitAccount;
  let accountSource = inputs.accountSource;
  if (accountId) {
    if (accounts.length > 0 && !accounts.some((account) => account.id.toLowerCase() === accountId.toLowerCase())) {
      throw new PublishError("L Account ID " + accountId + " (" + accountSource + ") non compare tra gli account visibili dall autorizzazione.", ["Account visibili: " + accounts.map((account) => account.name + " (" + account.id + ")").join("; "), "Correggi " + accountSource + " oppure rimuovilo per usare l unico account visibile."]);
    }
  } else if (accounts.length === 1) {
    accountId = accounts[0].id;
    accountSource = "wrangler whoami";
  } else if (accounts.length === 0) {
    throw new PublishError("Nessun account Cloudflare visibile con questa autorizzazione.", ["Il token deve avere il permesso Account Settings: Read, oppure imposta l Account ID in ~/.config/fsm/cloudflare-account o con CLOUDFLARE_ACCOUNT_ID."]);
  } else {
    throw new PublishError("Più account Cloudflare visibili: scegline uno esplicitamente.", ["Account: " + accounts.map((account) => account.name + " = " + account.id).join("; "), "Scrivi l ID in ~/.config/fsm/cloudflare-account (una riga), oppure esporta CLOUDFLARE_ACCOUNT_ID, oppure passa --account-id <id>."]);
  }
  if (!ACCOUNT_ID_RE.test(accountId)) {
    throw new PublishError("Account ID risolto non valido: " + JSON.stringify(accountId) + " (atteso: 32 caratteri esadecimali).", ["Imposta l Account ID corretto in ~/.config/fsm/cloudflare-account o con CLOUDFLARE_ACCOUNT_ID."]);
  }
  const oauth = inputs.token ? null : readOAuth();
  const apiToken = inputs.token || oauth?.token || "";
  if (oauth?.token) addSecret(oauth.token);
  AUTH = {
    accountId,
    accountSource,
    token: inputs.token,
    tokenSource: inputs.tokenSource,
    apiToken,
    apiTokenSource: inputs.token ? "API token (" + inputs.tokenSource + ")" : oauth ? "token OAuth di wrangler (" + oauth.path + ")" : "",
    authType: String(info.authType ?? "sconosciuto"),
    email: String(info.email ?? ""),
    authLabel: inputs.token ? "API token" : "login wrangler (OAuth)",
  };
  if (!quiet) say("  Autorizzazione OK: " + AUTH.authLabel + (AUTH.email ? " · " + AUTH.email : "") + " · account " + accountId + " (" + accountSource + ")" + (apiToken ? " · " + AUTH.apiTokenSource : " · token API non leggibile: per Turnstile userò i comandi wrangler"));
  return AUTH;
}

// ---------- API Cloudflare (fetch) ----------

async function apiRaw(path, { method = "GET", body } = {}) {
  if (!AUTH?.apiToken) throw new ApiError(0, "nessun token API leggibile (OAuth cifrato o configurazione assente)");
  let response;
  try {
    response = await fetch(API_BASE + path, {
      method,
      headers: { Authorization: "Bearer " + AUTH.apiToken, "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    throw new ApiError(0, "richiesta API non riuscita: " + (error?.message ?? String(error)));
  }
  let json = null;
  try { json = await response.json(); } catch { /* risposta non JSON */ }
  if (!response.ok || !json || json.success === false) {
    const details = Array.isArray(json?.errors) ? json.errors.map((item) => (item?.code ? item.code + " " : "") + (item?.message ?? "")).join("; ") : "";
    throw new ApiError(response.status, "HTTP " + response.status + (details ? " · " + details : ""));
  }
  return json;
}
async function api(path, options) { const json = await apiRaw(path, options); return json.result; }

// ---------- D1 e wrangler.toml ----------

function lineDiff(oldText, newText) {
  const a = oldText.split("\n");
  const b = newText.split("\n");
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let tail = 0;
  while (tail < a.length - start && tail < b.length - start && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail += 1;
  const lines = ["  @@ riga " + (start + 1) + " @@"];
  for (let k = Math.max(0, start - 2); k < start; k += 1) lines.push("   " + a[k]);
  for (let k = start; k < a.length - tail; k += 1) lines.push("  -" + a[k]);
  for (let k = start; k < b.length - tail; k += 1) lines.push("  +" + b[k]);
  for (let k = a.length - tail; k < Math.min(a.length, a.length - tail + 2); k += 1) lines.push("   " + a[k]);
  return lines.join("\n");
}

function readTomlState() {
  if (!existsSync(TOML_PATH)) throw new PublishError("wrangler.toml assente in " + ROOT + ".", ["Ripristina wrangler.toml dal repository (git checkout -- wrangler.toml)."]);
  const text = readFileSync(TOML_PATH, "utf8");
  const match = /^(\s*database_id\s*=\s*")([^"]*)(")/m.exec(text);
  const dbId = match?.[2] ?? "";
  return { text, dbId, placeholder: !dbId || PLACEHOLDER_RE.test(dbId), hasLine: Boolean(match) };
}

function updateTomlDbId(newId) {
  const state = readTomlState();
  if (!state.hasLine) throw new PublishError("wrangler.toml non contiene una riga database_id = \"...\" sotto [[d1_databases]].", ["Ripristina wrangler.toml dal repository oppure aggiungi la riga."]);
  if (state.dbId === newId) return { changed: false, diff: "" };
  const next = state.text.replace(/^(\s*database_id\s*=\s*")([^"]*)(")/m, (_match, head, _old, closing) => head + newId + closing);
  writeFileSync(TOML_PATH, next);
  return { changed: true, diff: lineDiff(state.text, next) };
}

async function listD1() {
  const result = runWrangler(["d1", "list", "--json"], { allowFail: true, timeout: 120000 });
  let list = parseJsonLoose(result.stdout);
  if (!Array.isArray(list) && AUTH?.apiToken) { try { list = await api("/accounts/" + AUTH.accountId + "/d1/database"); } catch { /* ignora */ } }
  if (!Array.isArray(list)) {
    if (result.status !== 0) throw new PublishError("Impossibile elencare i database D1 (wrangler d1 list --json, exit " + result.status + ").", redact((result.stderr || result.stdout || "").trim()).split("\n").slice(-5).map((line) => line));
    throw new PublishError("Risposta di `wrangler d1 list --json` non riconosciuta.", ["Rilancia a mano per vedere l output: npx wrangler d1 list --json"]);
  }
  return list.map((db) => ({ id: String(db?.uuid ?? db?.database_id ?? db?.id ?? ""), name: String(db?.name ?? "") })).filter((db) => db.id);
}

async function resolveD1State() {
  const toml = readTomlState();
  const list = await listD1();
  const byName = list.find((db) => db.name === DB_NAME) ?? null;
  const byTomlId = toml.placeholder ? null : list.find((db) => db.id.toLowerCase() === toml.dbId.toLowerCase()) ?? null;
  let blocker = "";
  if (byName && !toml.placeholder && byName.id.toLowerCase() !== toml.dbId.toLowerCase()) {
    blocker = "wrangler.toml punta a database_id " + toml.dbId + " ma il database '" + DB_NAME + "' nell account ha id " + byName.id + ". Allinea wrangler.toml (o il database) prima di pubblicare.";
  } else if (!byName && !toml.placeholder) {
    blocker = byTomlId
      ? "wrangler.toml punta al database '" + byTomlId.name + "' (" + toml.dbId + ") ma non esiste un database chiamato '" + DB_NAME + "': rinomina il DB o riporta database_id al placeholder e rilancia."
      : "Il database_id in wrangler.toml (" + toml.dbId + ") non corrisponde a nessun database D1 dell account e non esiste un DB '" + DB_NAME + "'. Ripristina il DB oppure riporta database_id al placeholder (00000000-0000-0000-0000-000000000000) e rilancia.";
  }
  return { toml, list, byName, byTomlId, blocker };
}

async function ensureD1() {
  const state = await resolveD1State();
  if (state.blocker) throw new PublishError(state.blocker, ["Controlla i database con: npx wrangler d1 list --json", "Allinea wrangler.toml (database_id) al DB corretto oppure riporta il placeholder e rilancia `npm run publish`."]);
  let db = state.byName;
  if (!db) {
    say("• D1: database '" + DB_NAME + "' assente → creazione (wrangler d1 create " + DB_NAME + ")...");
    const created = runWrangler(["d1", "create", DB_NAME], { allowFail: true, timeout: 180000 });
    const out = (created.stdout + "\n" + created.stderr).trim();
    if (out) for (const line of out.split("\n")) if (line.trim()) say("    " + line.trim());
    const parsedId = UUID_RE.exec(created.stdout + "\n" + created.stderr)?.[0] ?? "";
    if (created.status !== 0 && !parsedId) {
      throw new PublishError("Creazione del database D1 non riuscita (wrangler d1 create, exit " + created.status + ").", ["Output: " + redact(out).split("\n").slice(-5).join(" | "), "Verifica i permessi del token (D1: Edit) e riprova."]);
    }
    const list = await listD1();
    db = list.find((item) => item.name === DB_NAME) ?? (parsedId ? { id: parsedId, name: DB_NAME } : null);
    if (!db?.id && AUTH?.apiToken) {
      try {
        const createdViaApi = await api("/accounts/" + AUTH.accountId + "/d1/database", { method: "POST", body: { name: DB_NAME } });
        db = { id: String(createdViaApi?.uuid ?? createdViaApi?.database_id ?? ""), name: DB_NAME };
      } catch (error) { if (error instanceof ApiError) note("  Creazione D1 via API non riuscita: " + redact(error.message)); }
    }
    if (!db?.id) throw new PublishError("Database D1 creato ma database_id non rilevato.", ["Esegui `npx wrangler d1 list --json`, copia l uuid di '" + DB_NAME + "' in wrangler.toml e rilancia `npm run publish`."]);
    say("  D1 creato: " + DB_NAME + " · " + db.id);
  } else {
    say("• D1: database '" + DB_NAME + "' già presente (" + db.id + ")");
  }
  if (state.toml.placeholder) {
    const update = updateTomlDbId(db.id);
    if (update.changed) {
      say("  wrangler.toml: database_id aggiornato (placeholder → " + db.id + "):");
      for (const line of update.diff.split("\n")) say("    " + line);
    } else {
      say("  wrangler.toml: database_id già allineato (nessuna modifica)");
    }
  } else if (state.toml.dbId.toLowerCase() !== db.id.toLowerCase()) {
    throw new PublishError("wrangler.toml (database_id=" + state.toml.dbId + ") non corrisponde al database '" + DB_NAME + "' (" + db.id + ").", ["Allinea wrangler.toml al DB corretto e rilancia."]);
  } else {
    say("  wrangler.toml: database_id già allineato (nessuna modifica)");
  }
  return db;
}

async function applyMigrations() {
  say("• D1: migrazioni remote (wrangler d1 migrations apply " + DB_NAME + " --remote)...");
  const result = runWrangler(["d1", "migrations", "apply", DB_NAME, "--remote", "--force"], { allowFail: true, timeout: 300000 });
  const out = (result.stdout + "\n" + result.stderr).trim();
  for (const line of out.split("\n")) if (line.trim()) say("    " + line.trim());
  if (result.status !== 0) {
    throw new PublishError("Applicazione delle migrazioni D1 remote non riuscita (exit " + result.status + ").", ["Controlla l output sopra; verifica database_id/binding DB in wrangler.toml e i permessi D1: Edit.", "Rollback e backup: docs/PUBLISH_RUNBOOK.md."]);
  }
  say("  Migrazioni remote applicate.");
}

async function remoteMigrationsState() {
  const result = runWrangler(["d1", "migrations", "list", DB_NAME, "--remote"], { allowFail: true, timeout: 120000 });
  const out = (result.stdout + "\n" + result.stderr).trim();
  if (result.status !== 0) return { ok: false, pending: null, message: redact(out.split("\n").slice(-2).join(" ")) };
  if (/No migrations to apply/i.test(out)) return { ok: true, pending: 0, message: "tutte applicate" };
  const pending = out.split("\n").map((line) => line.trim()).filter((line) => /\.sql$/i.test(line)).length;
  return { ok: true, pending: pending || null, message: redact(out.split("\n").slice(0, 6).join(" ")) };
}

// ---------- Pages ----------

function splitDomains(value) { return String(value ?? "").split(",").map((part) => part.trim()).filter(Boolean); }

async function listPagesProjects() {
  const result = runWrangler(["pages", "project", "list", "--json"], { allowFail: true, timeout: 120000 });
  let list = parseJsonLoose(result.stdout);
  if (!Array.isArray(list) && AUTH?.apiToken) { try { list = await api("/accounts/" + AUTH.accountId + "/pages/projects"); } catch { /* ignora */ } }
  if (!Array.isArray(list)) {
    if (result.status !== 0) throw new PublishError("Impossibile elencare i progetti Pages (wrangler pages project list --json, exit " + result.status + ").", redact((result.stderr || result.stdout || "").trim()).split("\n").slice(-3));
    throw new PublishError("Risposta di `wrangler pages project list --json` non riconosciuta.");
  }
  return list.map((project) => ({
    name: String(project?.["Project Name"] ?? project?.name ?? ""),
    domains: splitDomains(project?.["Project Domains"] ?? (Array.isArray(project?.domains) ? project.domains.join(", ") : "")),
  })).filter((project) => project.name);
}

function pickHost(domains, fallback) {
  const clean = (domains ?? []).map((domain) => String(domain).replace(/^https?:\/\//, "").replace(/\/+$/, "")).filter(Boolean);
  return clean.find((domain) => domain.endsWith(".pages.dev")) || clean[0] || fallback;
}

async function getProjectProductionBranch() {
  if (!AUTH?.apiToken) return "";
  try { const project = await api("/accounts/" + AUTH.accountId + "/pages/projects/" + PROJECT_NAME); return String(project?.production_branch ?? ""); } catch { return ""; }
}

async function ensurePagesProject() {
  let projects = await listPagesProjects();
  let project = projects.find((item) => item.name === PROJECT_NAME) ?? null;
  if (!project) {
    say("• Pages: progetto '" + PROJECT_NAME + "' assente → creazione (wrangler pages project create " + PROJECT_NAME + " --production-branch main)...");
    const result = runWrangler(["pages", "project", "create", PROJECT_NAME, "--production-branch", "main"], { allowFail: true, timeout: 120000 });
    const out = (result.stdout + "\n" + result.stderr).trim();
    if (out) for (const line of out.split("\n")) if (line.trim()) say("    " + line.trim());
    projects = await listPagesProjects();
    project = projects.find((item) => item.name === PROJECT_NAME) ?? null;
    if (!project && AUTH?.apiToken) {
      try { await api("/accounts/" + AUTH.accountId + "/pages/projects", { method: "POST", body: { name: PROJECT_NAME, production_branch: "main" } }); } catch (error) { if (error instanceof ApiError) note("  Creazione progetto Pages via API non riuscita: " + redact(error.message)); }
      projects = await listPagesProjects();
      project = projects.find((item) => item.name === PROJECT_NAME) ?? null;
    }
    if (!project) throw new PublishError("Creazione del progetto Pages '" + PROJECT_NAME + "' non riuscita.", ["Output wrangler: " + redact(out).split("\n").slice(-4).join(" | "), "Verifica i permessi (Cloudflare Pages: Edit) e riprova; oppure crea il progetto dal dashboard (Workers & Pages → Create → Pages)."]);
    say("  Progetto Pages creato: " + PROJECT_NAME);
  } else {
    say("• Pages: progetto '" + PROJECT_NAME + "' già presente" + (project.domains.length ? " · domini: " + project.domains.join(", ") : ""));
  }
  const host = pickHost(project.domains, DEFAULT_DOMAIN);
  const url = "https://" + host;
  if (host !== DEFAULT_DOMAIN) note("  Nota: il progetto risponde su " + url + " (non " + DEFAULT_DOMAIN + ").");
  const productionBranch = (await getProjectProductionBranch()) || "main";
  if (productionBranch !== "main") note("  Nota: il branch di produzione del progetto è '" + productionBranch + "': il deploy userà --branch " + productionBranch + " per andare in produzione.");
  return { name: PROJECT_NAME, domains: project.domains, host, url, productionBranch };
}

// ---------- Turnstile ----------

function widgetDomains(widget) { return Array.isArray(widget?.domains) ? widget.domains.map(String) : []; }
function isOurWidget(widget) { return String(widget?.name ?? "").trim().toLowerCase() === WIDGET_NAME.toLowerCase(); }

async function listWidgets() {
  let apiError = null;
  if (AUTH?.apiToken) {
    try {
      const all = [];
      for (let page = 1; page <= 20; page += 1) {
        const json = await apiRaw("/accounts/" + AUTH.accountId + "/challenges/widgets?page=" + page + "&per_page=100");
        const rows = Array.isArray(json.result) ? json.result : [];
        all.push(...rows);
        const totalPages = Number(json.result_info?.total_pages ?? 1);
        if (page >= totalPages || rows.length === 0) break;
      }
      return { widgets: all, mode: "api" };
    } catch (error) { apiError = error; }
  }
  const result = runWrangler(["turnstile", "widget", "list", "--json"], { allowFail: true, timeout: 120000 });
  const list = parseJsonLoose(result.stdout);
  if (Array.isArray(list)) return { widgets: list, mode: "wrangler" };
  const details = [];
  if (apiError) details.push("API: " + redact(apiError.message));
  if (result.status !== 0) details.push("wrangler: " + redact((result.stderr || result.stdout || "").trim()).split("\n").slice(-3).join(" "));
  throw new PublishError("Impossibile elencare i widget Turnstile.", [...details, "Soluzione: crea un API token con 'Account → Turnstile → Edit' e salvalo in ~/.config/fsm/cloudflare-token;", "oppure crea il widget dal dashboard Turnstile (Add widget: nome '" + WIDGET_NAME + "', hostname del progetto, modalità Managed) e imposta TURNSTILE_SITE_KEY e TURNSTILE_SECRET_KEY nell ambiente prima di rilanciare."]);
}

async function getWidgetSecret(sitekey) {
  if (AUTH?.apiToken) {
    try {
      const widget = await api("/accounts/" + AUTH.accountId + "/challenges/widgets/" + encodeURIComponent(sitekey));
      if (widget?.secret) return String(widget.secret);
    } catch (error) { if (!(error instanceof ApiError)) throw error; }
  }
  const result = runWrangler(["turnstile", "widget", "get", sitekey, "--json"], { allowFail: true, timeout: 120000 });
  const widget = parseJsonLoose(result.stdout);
  if (widget?.secret) return String(widget.secret);
  throw new PublishError("Widget Turnstile trovato (" + sitekey + ") ma secret non recuperabile.", ["Recupera la Secret Key dal dashboard Turnstile, esportala come TURNSTILE_SECRET_KEY (e la site key come TURNSTILE_SITE_KEY) e rilancia `npm run publish`."]);
}

async function createWidget(host) {
  const body = { name: WIDGET_NAME, domains: [host], mode: "managed" };
  let apiError = null;
  if (AUTH?.apiToken) {
    try {
      const widget = await api("/accounts/" + AUTH.accountId + "/challenges/widgets", { method: "POST", body });
      if (widget?.sitekey && widget?.secret) return widget;
      apiError = new ApiError(0, "risposta senza sitekey/secret");
    } catch (error) { if (error instanceof ApiError) apiError = error; else throw error; }
  }
  const result = runWrangler(["turnstile", "widget", "create", WIDGET_NAME, "--domain", host, "--mode", "managed", "--json"], { allowFail: true, timeout: 120000 });
  const widget = parseJsonLoose(result.stdout);
  if (widget?.sitekey && widget?.secret) return widget;
  throw new PublishError("Creazione del widget Turnstile non riuscita.", [
    apiError ? "API: " + redact(apiError.message) : "",
    result.status !== 0 ? "wrangler: " + redact((result.stderr || result.stdout || "").trim()).split("\n").slice(-2).join(" ") : "",
    "Il login wrangler (OAuth) potrebbe non avere il permesso Turnstile. Due alternative:",
    "  1) crea il widget a mano: dash.cloudflare.com → Turnstile → Add widget · nome '" + WIDGET_NAME + "' · hostname " + host + " · modalità Managed; poi esporta TURNSTILE_SITE_KEY=<sitekey> e TURNSTILE_SECRET_KEY=<secret> e rilancia `npm run publish`;",
    "  2) crea un API token con 'Account → Turnstile → Edit' e salvalo in ~/.config/fsm/cloudflare-token (chmod 600); rilancia `npm run publish`.",
  ].filter(Boolean));
}

async function ensureTurnstile({ host, stored, remoteSecrets }) {
  say("• Turnstile: widget '" + WIDGET_NAME + "' per hostname " + host + "...");
  const envSite = (process.env.TURNSTILE_SITE_KEY ?? "").trim();
  const envSecret = (process.env.TURNSTILE_SECRET_KEY ?? "").trim();
  if (envSite && envSecret) {
    addSecret(envSecret);
    say("  Turnstile: uso TURNSTILE_SITE_KEY / TURNSTILE_SECRET_KEY dall ambiente (nessuna chiamata API).");
    return { sitekey: envSite, secret: envSecret, source: "env" };
  }
  if (envSite && !envSecret) {
    if (stored?.turnstileSecretKey) { addSecret(String(stored.turnstileSecretKey)); say("  Turnstile: TURNSTILE_SITE_KEY dall ambiente + secret salvato in .tmp/deploy-secrets.json."); return { sitekey: envSite, secret: String(stored.turnstileSecretKey), source: "env+stored" }; }
    if (remoteSecrets.has("TURNSTILE_SECRET_KEY")) { say("  Turnstile: TURNSTILE_SITE_KEY dall ambiente; TURNSTILE_SECRET_KEY già presente sul progetto (non lo sovrascrivo)."); return { sitekey: envSite, secret: null, source: "env+remote" }; }
    throw new PublishError("TURNSTILE_SITE_KEY impostata ma manca TURNSTILE_SECRET_KEY.", ["Recupera la Secret Key dal dashboard Turnstile e impostala come TURNSTILE_SECRET_KEY, oppure rimuovi TURNSTILE_SITE_KEY per far creare/riusare il widget allo script."]);
  }
  if (!envSite && envSecret) {
    addSecret(envSecret);
    if (!stored?.turnstileSiteKey) throw new PublishError("TURNSTILE_SECRET_KEY impostata ma manca TURNSTILE_SITE_KEY.", ["Aggiungi TURNSTILE_SITE_KEY (site key pubblica del widget) oppure rimuovi TURNSTILE_SECRET_KEY."]);
    say("  Turnstile: TURNSTILE_SECRET_KEY dall ambiente + site key salvata in .tmp/deploy-secrets.json.");
    return { sitekey: String(stored.turnstileSiteKey), secret: envSecret, source: "env+stored" };
  }
  try {
    const { widgets, mode } = await listWidgets();
    let found = widgets.find((widget) => isOurWidget(widget));
    if (!found) found = widgets.find((widget) => widgetDomains(widget).includes(host));
    if (found?.sitekey) {
      const sitekey = String(found.sitekey);
      const secret = await getWidgetSecret(sitekey);
      addSecret(secret);
      const domains = widgetDomains(found);
      if (!domains.includes(host)) note("  Attenzione: il widget esistente non include l hostname " + host + " (domini: " + (domains.join(", ") || "nessuno") + "): aggiungilo dal dashboard Turnstile o il widget non comparirà.");
      say("  Turnstile: widget riusato (" + (mode === "api" ? "API" : "wrangler") + ") · sitekey " + sitekey.slice(0, 10) + "… · modalità " + (found.mode ?? "?"));
      return { sitekey, secret, source: "reused" };
    }
    const widget = await createWidget(host);
    addSecret(String(widget.secret));
    say("  Turnstile: widget creato · sitekey " + String(widget.sitekey).slice(0, 10) + "… · hostname " + host + " · modalità managed");
    return { sitekey: String(widget.sitekey), secret: String(widget.secret), source: "created" };
  } catch (error) {
    if (error instanceof PublishError && stored?.turnstileSiteKey && stored?.turnstileSecretKey) {
      note("  Turnstile: interrogazione API/CLI non riuscita (" + redact(error.message) + ").");
      note("  Uso i valori salvati in .tmp/deploy-secrets.json (sitekey " + String(stored.turnstileSiteKey).slice(0, 10) + "…): verifica che il widget esista e includa " + host + ".");
      addSecret(String(stored.turnstileSecretKey));
      return { sitekey: String(stored.turnstileSiteKey), secret: String(stored.turnstileSecretKey), source: "stored" };
    }
    throw error;
  }
}

// ---------- segreti ----------

function readDeploySecrets() {
  if (!existsSync(DEPLOY_SECRETS_PATH)) return null;
  try {
    const parsed = JSON.parse(readFileSync(DEPLOY_SECRETS_PATH, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("contenuto non oggetto");
    const mode = statSync(DEPLOY_SECRETS_PATH).mode & 0o777;
    if ((mode & 0o077) !== 0) note("  Attenzione: " + DEPLOY_SECRETS_PATH + " ha permessi " + mode.toString(8) + " (attesi 600): li correggo al salvataggio.");
    return parsed;
  } catch (error) {
    throw new PublishError("File " + DEPLOY_SECRETS_PATH + " illeggibile (" + (error?.message ?? String(error)) + ").", ["Contiene segreti: non condividerlo. Spostalo o correggilo a mano, poi rilancia `npm run publish`."]);
  }
}

function writeDeploySecrets(secrets) {
  mkdirSync(dirname(DEPLOY_SECRETS_PATH), { recursive: true });
  const clean = {};
  for (const key of ["project", "accountId", "url", "adminToken", "turnstileSiteKey", "turnstileSecretKey"]) {
    if (secrets[key] !== undefined && secrets[key] !== null && secrets[key] !== "") clean[key] = secrets[key];
  }
  const payload = { ...clean, updatedAt: new Date().toISOString() };
  writeFileSync(DEPLOY_SECRETS_PATH, JSON.stringify(payload, null, 2) + "\n", { mode: 0o600 });
  chmodSync(DEPLOY_SECRETS_PATH, 0o600);
  return payload;
}

async function listSecretNames() {
  if (AUTH?.apiToken) {
    try {
      const project = await api("/accounts/" + AUTH.accountId + "/pages/projects/" + PROJECT_NAME);
      const envVars = project?.deployment_configs?.production?.env_vars ?? {};
      return Object.entries(envVars).filter(([, value]) => value && value.type === "secret_text").map(([key]) => key);
    } catch { /* fallback CLI */ }
  }
  const result = runWrangler(["pages", "secret", "list", "--project-name", PROJECT_NAME], { allowFail: true, timeout: 60000 });
  if (result.status !== 0) return [];
  const names = [];
  for (const line of result.stdout.split("\n")) { const match = /^\s*-\s+([A-Za-z0-9_]+)\s*:/.exec(line); if (match) names.push(match[1]); }
  return names;
}

function putSecret(name, value) {
  addSecret(value);
  const result = runWrangler(["pages", "secret", "put", name, "--project-name", PROJECT_NAME], { input: value + "\n", allowFail: true, timeout: 120000 });
  const out = (result.stdout + "\n" + result.stderr).trim();
  if (result.status !== 0 || !/Success!/i.test(result.stdout)) {
    throw new PublishError("Impossibile impostare il segreto Pages " + name + " (exit " + result.status + ").", ["Output: " + redact(out).split("\n").slice(-3).join(" | "), "Verifica i permessi del token (Cloudflare Pages: Edit) e che il progetto esista."]);
  }
  say("  Segreto " + name + ": impostato sul progetto Pages (" + maskEnd(value) + ")");
}

async function ensureSecrets({ stored, turnstile, remoteSecrets }) {
  say("• Segreti Pages (ADMIN_TOKEN, TURNSTILE_SECRET_KEY)...");
  const remote = new Set(remoteSecrets);
  let adminToken = "";
  let adminSource = "";
  const envAdmin = (process.env.ADMIN_TOKEN ?? "").trim();
  if (envAdmin) {
    if (envAdmin.length < 16) throw new PublishError("ADMIN_TOKEN dall ambiente troppo corto (" + envAdmin.length + " caratteri): minimo 16.", ["Genera un token con: openssl rand -hex 32"]);
    adminToken = envAdmin; adminSource = "env ADMIN_TOKEN";
  } else if (stored?.adminToken) {
    if (String(stored.adminToken).length < 16) throw new PublishError("ADMIN_TOKEN salvato in .tmp/deploy-secrets.json troppo corto: minimo 16 caratteri.", ["Rimuovi il campo adminToken dal file (o imposta ADMIN_TOKEN=...) e rilancia."]);
    adminToken = String(stored.adminToken); adminSource = ".tmp/deploy-secrets.json";
  } else if (remote.has("ADMIN_TOKEN")) {
    note("  ADMIN_TOKEN: già presente sul progetto e non disponibile in locale → NON lo sovrascrivo.");
    note("  Se non lo conosci, ruotalo: esporta ADMIN_TOKEN=$(openssl rand -hex 32) e rilancia `npm run publish` (oppure cancellalo dal dashboard e rilancia).");
  } else {
    adminToken = randomBytes(16).toString("hex"); adminSource = "generato (32 hex)";
  }
  if (adminToken) { addSecret(adminToken); putSecret("ADMIN_TOKEN", adminToken); }
  else say("  Segreto ADMIN_TOKEN: mantenuto quello esistente (valore non noto in locale)");
  const turnstileSecret = turnstile.secret ?? "";
  if (turnstileSecret) {
    putSecret("TURNSTILE_SECRET_KEY", turnstileSecret);
  } else if (remote.has("TURNSTILE_SECRET_KEY")) {
    say("  Segreto TURNSTILE_SECRET_KEY: mantenuto quello esistente (valore non noto in locale)");
  } else {
    throw new PublishError("TURNSTILE_SECRET_KEY non disponibile e assente dal progetto Pages.", ["Imposta TURNSTILE_SECRET_KEY nell ambiente oppure crea/riusa il widget Turnstile (vedi sopra)."]);
  }
  const saved = writeDeploySecrets({
    ...(stored ?? {}),
    project: PROJECT_NAME,
    accountId: AUTH.accountId,
    adminToken: adminToken || stored?.adminToken,
    turnstileSiteKey: turnstile.sitekey,
    turnstileSecretKey: turnstileSecret || stored?.turnstileSecretKey,
  });
  say("  Segreti salvati in .tmp/deploy-secrets.json (permessi 600; .tmp/ è in .gitignore).");
  if (adminToken) say("  ADMIN_TOKEN: " + maskEnd(adminToken) + " · " + adminSource + " · salvato in .tmp/deploy-secrets.json");
  else if (saved.adminToken) say("  ADMIN_TOKEN: " + maskEnd(saved.adminToken) + " · da .tmp/deploy-secrets.json");
  return { adminToken: adminToken || saved.adminToken || "", saved };
}

// ---------- build, deploy, verifica ----------

function checkNotices() {
  const script = join(ROOT, "scripts", "build-third-party-notices.mjs");
  if (!existsSync(script)) { note("  Nota: script notice assente, controllo saltato."); return; }
  const result = spawnSync(process.execPath, [script, "--check"], { cwd: ROOT, encoding: "utf8", env: { ...BASE_ENV }, timeout: 120000 });
  if (result.status !== 0) {
    throw new PublishError("Notice di terze parti non aggiornate (THIRD_PARTY_NOTICES.txt).", ["Esegui `npm run notices` (aggiorna THIRD_PARTY_NOTICES.txt e public/THIRD_PARTY_NOTICES.txt), verifica il diff e rilancia `npm run publish`."]);
  }
  say("• Notice di terze parti: aggiornate.");
}

function migrazioniFiles() {
  try { return readdirSync(join(ROOT, "migrations")).filter((name) => name.endsWith(".sql")).sort(); } catch { return []; }
}

function buildWithSiteKey(sitekey) {
  say("• Build di produzione con VITE_TURNSTILE_SITE_KEY=" + sitekey + " (site key pubblica)...");
  const env = { ...BASE_ENV, VITE_TURNSTILE_SITE_KEY: sitekey };
  delete env.ADMIN_TOKEN;
  delete env.TURNSTILE_SECRET_KEY;
  delete env.CLOUDFLARE_API_TOKEN;
  delete env.CLOUDFLARE_ACCOUNT_ID;
  const status = runInherit(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build"], { env, timeout: 600000 });
  if (status !== 0) throw new PublishError("Build di produzione fallita (exit " + status + ").", ["Correggi gli errori mostrati sopra e rilancia `npm run publish`; nessun deploy è stato eseguito."]);
  for (const needed of ["dist/index.html", "dist/_headers", "dist/_routes.json"]) {
    if (!existsSync(join(ROOT, needed))) throw new PublishError("Build incompleta: manca " + needed + ".", ["Rilancia `npm run build` e controlla l output."]);
  }
  let bundles = [];
  try { bundles = readdirSync(join(ROOT, "dist", "assets")).filter((name) => /^index-.*\.js$/.test(name)); } catch { bundles = []; }
  if (!bundles.length) throw new PublishError("Build incompleta: nessun bundle dist/assets/index-*.js.", ["Rilancia `npm run build`."]);
  const bundle = readFileSync(join(ROOT, "dist", "assets", bundles[0]), "utf8");
  if (!bundle.includes(sitekey)) throw new PublishError("La site key Turnstile non compare nel bundle (dist/assets/" + bundles[0] + "): build non valida.", ["Verifica che VITE_TURNSTILE_SITE_KEY non venga sovrascritta da .env e rilancia `npm run publish`."]);
  say("  Build verde: dist/ pronta · site key presente nel bundle (" + bundles[0] + ").");
}

function deployPages(project) {
  const branch = project.productionBranch || "main";
  say("• Deploy su Cloudflare Pages: progetto " + PROJECT_NAME + " · branch " + branch + " ...");
  const result = runWrangler(["pages", "deploy", "dist", "--project-name", PROJECT_NAME, "--branch", branch], { allowFail: true, timeout: 600000 });
  const out = (result.stdout + "\n" + result.stderr).trim();
  for (const line of out.split("\n")) if (line.trim()) say("    " + line.trim());
  if (result.status !== 0) {
    throw new PublishError("Deploy su Cloudflare Pages non riuscito (exit " + result.status + ").", ["Controlla l output sopra; la produzione precedente (se esiste) non è stata toccata.", "Se il progetto non esiste: `npx wrangler pages project create " + PROJECT_NAME + " --production-branch main` e rilancia.", "Rollback: docs/PUBLISH_RUNBOOK.md."]);
  }
  const alias = /Deployment alias URL:\s*(https:\/\/\S+)/.exec(out)?.[1] ?? "";
  const peek = /Take a peek over at\s+(https:\/\/\S+)/.exec(out)?.[1] ?? "";
  let finalUrl = project.url;
  if (alias) {
    let aliasHost = "";
    try { aliasHost = new URL(alias).hostname; } catch { aliasHost = ""; }
    if (aliasHost === project.host) finalUrl = alias;
    else note("  Nota: alias di deployment " + alias + " diverso dall URL di produzione " + project.url + " (il deploy potrebbe non essere quello di produzione: verifica il branch di produzione del progetto).");
  } else if (peek) {
    try { if (new URL(peek).hostname === project.host) finalUrl = peek; } catch { /* ignora */ }
  }
  return { url: finalUrl, alias, peek };
}

async function waitForHealth(url, { attempts = 10, delayMs = 4000 } = {}) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url + "/api/health", { signal: AbortSignal.timeout(8000) });
      if (response.ok) { const json = await response.json().catch(() => null); if (json?.ok === true) return true; }
    } catch { /* riprova */ }
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  return false;
}

function runVerify(url) {
  say("• Verifica post-deploy automatica (scripts/verify-deploy.mjs)...");
  const result = spawnSync(process.execPath, [join(ROOT, "scripts", "verify-deploy.mjs"), "--url", url], { cwd: ROOT, env: { ...BASE_ENV }, stdio: "inherit", timeout: 300000 });
  return result.status ?? 1;
}

function confirm(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => { rl.close(); resolve(!/^n(o)?$/i.test(String(answer).trim())); });
  });
}

// ---------- flusso publish ----------

async function publish() {
  printHeader("pubblicazione reale");
  if (!opts.yes && process.stdin.isTTY) {
    const proceed = await confirm("Procedo con la pubblicazione su Cloudflare (crea/riusa risorse, build, deploy)? [S/n] ");
    if (!proceed) { say("Annullato: nessuna modifica eseguita."); return; }
  }
  say("Passo 1/8 · Autorizzazione e Account ID");
  resolveAuth();
  say("");
  say("Passo 2/8 · Database D1 e migrazioni");
  await ensureD1();
  await applyMigrations();
  say("");
  say("Passo 3/8 · Progetto Pages");
  const project = await ensurePagesProject();
  say("");
  say("Passo 4/8 · Turnstile");
  const stored = readDeploySecrets();
  const remoteSecrets = new Set(await listSecretNames());
  const host = opts.domain ? String(opts.domain).replace(/^https?:\/\//, "").replace(/\/.*$/, "") : project.host;
  if (opts.domain) say("  Hostname Turnstile forzato da --domain: " + host);
  const turnstile = await ensureTurnstile({ host, stored, remoteSecrets });
  say("");
  say("Passo 5/8 · Segreti Pages");
  const secretsInfo = await ensureSecrets({ stored, turnstile, remoteSecrets: [...remoteSecrets] });
  say("");
  say("Passo 6/8 · Build");
  checkNotices();
  buildWithSiteKey(turnstile.sitekey);
  say("");
  say("Passo 7/8 · Deploy");
  const deployed = deployPages(project);
  const savedFinal = writeDeploySecrets({ ...(secretsInfo.saved ?? {}), project: PROJECT_NAME, accountId: AUTH.accountId, url: deployed.url });
  say("");
  say("Pubblicazione eseguita: " + deployed.url);
  if (deployed.alias && deployed.alias !== deployed.url) say("  Alias di deployment: " + deployed.alias);
  if (savedFinal.adminToken) say("  ADMIN_TOKEN: " + maskEnd(savedFinal.adminToken) + " · in .tmp/deploy-secrets.json (non committare, non condividere)");
  else note("  ADMIN_TOKEN: valore non noto in locale (era già presente sul progetto): recuperalo dal dashboard o ruotalo con ADMIN_TOKEN=... npm run publish");
  say("  Turnstile: site key pubblica " + turnstile.sitekey + " · hostname " + host + " · secret in .tmp/deploy-secrets.json e come segreto Pages");
  say("  File segreti: .tmp/deploy-secrets.json (permessi 600, ignorato da git)");
  say("");
  say("Passo 8/8 · Verifica");
  if (opts.skipVerify) {
    say("  Verifica saltata (--skip-verify). Eseguila con: npm run publish:verify -- --url " + deployed.url);
  } else {
    const healthy = await waitForHealth(deployed.url);
    if (!healthy) note("  Attenzione: /api/health non risponde ancora su " + deployed.url + " dopo l attesa; eseguo comunque la verifica.");
    const status = runVerify(deployed.url);
    if (status !== 0) {
      throw new PublishError("Verifica post-deploy FALLITA (exit " + status + "): la pubblicazione NON è da considerarsi completata.", ["Guarda i FAIL sopra; non correggere in produzione.", "Rollback: docs/PUBLISH_RUNBOOK.md (sezione Rollback).", "Dopo la correzione: npm run publish:check e poi npm run publish."]);
    }
  }
  say("");
  say("Prossimi passi:");
  say("  1) Apri " + deployed.url + " (desktop e mobile, cache svuotata) e completa la checklist §6 di docs/PUBLICATION.md non coperta dallo script (mappa, 3D, voto, moderazione, PWA/offline, retention).");
  say("  2) Moderazione: " + deployed.url + "/#/admin con ADMIN_TOKEN (in .tmp/deploy-secrets.json).");
  say("  3) Conserva .tmp/deploy-secrets.json in un password manager; NON committarlo. Ruota ADMIN_TOKEN se esposto.");
  say("  4) Aggiornamenti futuri: npm run publish (idempotente) oppure push su main se usi la Git integration; dettagli in docs/PUBLISH_RUNBOOK.md.");
  say("");
  say("Fatto: " + deployed.url);
}

// ---------- dry-run ----------

function localChecks() {
  const lines = [];
  const add = (ok, name, detail) => lines.push({ ok: Boolean(ok), name, detail });
  const nodeMajor = Number(String(process.versions.node).split(".")[0]);
  add(nodeMajor >= 22, "Node.js", "v" + process.versions.node + (nodeMajor >= 22 ? " (>= 22)" : " · RICHIESTO >= 22"));
  const { cmd, prefix } = wranglerInvocation();
  const versionResult = spawnSync(cmd, [...prefix, "--version"], { cwd: ROOT, encoding: "utf8", env: BASE_ENV, timeout: 30000 });
  const versionText = ((versionResult.stdout || "") + (versionResult.stderr || "")).trim().split("\n").pop() ?? "";
  const localWrangler = existsSync(join(ROOT, "node_modules", "wrangler"));
  add(versionResult.status === 0, "wrangler", versionResult.status === 0 ? "v" + versionText.replace(/^wrangler\s*/i, "") + " (locale)" : "non eseguibile: esegui npm ci");
  if (existsSync(TOML_PATH)) {
    try {
      const toml = readTomlState();
      add(true, "wrangler.toml", toml.placeholder ? "presente · database_id = placeholder (verrà scritto dopo la creazione D1)" : "presente · database_id = " + toml.dbId);
    } catch (error) { add(false, "wrangler.toml", error.message); }
  } else add(false, "wrangler.toml", "assente");
  const migrations = migrazioniFiles();
  add(migrations.length > 0, "migrazioni SQL", migrations.length ? migrations.length + " file in migrations/ (" + migrations.join(", ") + ")" : "nessun file .sql in migrations/");
  let noticesOk = true;
  let noticesDetail = "";
  const noticesScript = join(ROOT, "scripts", "build-third-party-notices.mjs");
  if (existsSync(noticesScript)) {
    const result = spawnSync(process.execPath, [noticesScript, "--check"], { cwd: ROOT, encoding: "utf8", env: { ...BASE_ENV }, timeout: 120000 });
    noticesOk = result.status === 0;
    noticesDetail = noticesOk ? "THIRD_PARTY_NOTICES.txt aggiornate" : "da aggiornare: esegui `npm run notices`";
  } else noticesDetail = "script assente (controllo saltato)";
  add(noticesOk, "notice terze parti", noticesDetail);
  add(existsSync(join(ROOT, "dist", "index.html")), "dist/", existsSync(join(ROOT, "dist", "index.html")) ? "presente (verrà ricostruita con VITE_TURNSTILE_SITE_KEY)" : "assente (verrà creata dalla build)");
  add(existsSync(join(ROOT, "public", "_headers")) && existsSync(join(ROOT, "public", "_routes.json")), "public/_headers + _routes.json", "presenti");
  let storedInfo = "assente (verrà creato)";
  let storedOk = true;
  try {
    const stored = readDeploySecrets();
    if (stored) {
      storedInfo = "presente (riuso: " + [stored.adminToken ? "ADMIN_TOKEN" : "", stored.turnstileSiteKey ? "sitekey" : "", stored.turnstileSecretKey ? "secret Turnstile" : ""].filter(Boolean).join(", ") + ")";
    }
  } catch (error) { storedOk = false; storedInfo = error.message; }
  add(storedOk, ".tmp/deploy-secrets.json", storedInfo);
  try {
    const inputs = storedAuthInputs();
    const paths = inputs.paths;
    const oauth = readOAuth();
    add(true, "config auth", "token: " + (inputs.token ? inputs.tokenSource : "assente") + " · account: " + (inputs.explicitAccount ? inputs.accountSource : "da whoami") + " · OAuth wrangler: " + (oauth ? oauth.path : inputs.token ? "non necessario" : "assente"));
  } catch (error) { add(false, "config auth", error.message); }
  const width = Math.max(...lines.map((line) => line.name.length));
  say("Precondizioni locali:");
  for (const line of lines) say("  " + (line.ok ? "[ok]" : "[--]") + " " + line.name.padEnd(width) + "  " + line.detail);
  return { lines, blockers: lines.filter((line) => !line.ok) };
}

function authStatusLine() {
  try {
    const inputs = storedAuthInputs();
    const who = runWrangler(["whoami", "--json"], { allowFail: true, env: inputs.token ? { CLOUDFLARE_API_TOKEN: inputs.token } : {}, timeout: 45000 });
    const info = parseJsonLoose(who.stdout);
    if (who.status === 0 && info?.loggedIn === true) {
      const accounts = Array.isArray(info.accounts) ? info.accounts.length : 0;
      return { ok: true, detail: "autorizzato · " + String(info.authType ?? "?") + (info.email ? " · " + info.email : "") + " · " + accounts + " account visibili" };
    }
    return { ok: false, detail: "non autorizzato (atteso: al primo run reale servirà `npx wrangler login` / `--device` oppure i file ~/.config/fsm/cloudflare-token + cloudflare-account)" };
  } catch (error) { return { ok: false, detail: "non verificabile: " + error.message }; }
}

function printPlan() {
  say("Piano di `npm run publish` (idempotente: riusa ciò che esiste):");
  say("  1. Autorizzazione: `wrangler whoami --json` → Account ID (env/--account-id, ~/.config/fsm/cloudflare-account o unico account visibile).");
  say("     Se manca: esce con istruzioni (`npx wrangler login` / `--device` oppure token in ~/.config/fsm/cloudflare-token + account in ~/.config/fsm/cloudflare-account).");
  say("  2. D1: `wrangler d1 list --json`; se '" + DB_NAME + "' non esiste → `wrangler d1 create " + DB_NAME + "`; estrae database_id;");
  say("     se wrangler.toml ha il placeholder lo aggiorna (diff mostrato, idempotente); poi `wrangler d1 migrations apply " + DB_NAME + " --remote`.");
  say("  3. Pages: `wrangler pages project list --json`; se '" + PROJECT_NAME + "' non esiste → `wrangler pages project create " + PROJECT_NAME + " --production-branch main`;");
  say("     risolve l URL di produzione (dominio .pages.dev del progetto, atteso https://" + DEFAULT_DOMAIN + ").");
  say("  4. Turnstile: riusa il widget '" + WIDGET_NAME + "' (o per hostname) oppure lo crea via API `POST /accounts/{id}/challenges/widgets`");
  say("     con domains=[hostname del progetto], mode=managed (fallback: `wrangler turnstile widget ...`; override: TURNSTILE_SITE_KEY / TURNSTILE_SECRET_KEY).");
  say("  5. Segreti Pages: `wrangler pages secret put ADMIN_TOKEN` (32 hex casuali se assente; riusa env/.tmp/deploy-secrets.json; non sovrascrive un ADMIN_TOKEN remoto sconosciuto)");
  say("     e `wrangler pages secret put TURNSTILE_SECRET_KEY` (stdin). Salva tutto in .tmp/deploy-secrets.json con permessi 600; a schermo solo le ultime 4 cifre.");
  say("  6. Build: `VITE_TURNSTILE_SITE_KEY=<sitekey> npm run build` (prima: controllo notice aggiornate); verifica che la site key sia nel bundle.");
  say("  7. Deploy: `wrangler pages deploy dist --project-name " + PROJECT_NAME + " --branch <branch di produzione>` (main).");
  say("  8. Verifica: attende /api/health e lancia `node scripts/verify-deploy.mjs --url <URL>`; exit 1 se la verifica fallisce.");
  say("");
  say("Cosa NON fa: nessun login, nessun commit/push, nessun dominio custom, nessuna stampa di segreti, nessuna scrittura fuori da wrangler.toml (solo placeholder), D1, Pages, Turnstile e .tmp/.");
}

function dryRun() {
  printHeader("DRY RUN — nessuna modifica");
  const { blockers } = localChecks();
  say("");
  const auth = authStatusLine();
  say("Autorizzazione Cloudflare: " + (auth.ok ? "[ok] " : "[--] ") + auth.detail);
  say("");
  printPlan();
  say("");
  if (blockers.length) {
    note("Dry run: " + blockers.length + " precondizioni locali non soddisfatte (" + blockers.map((line) => line.name).join(", ") + ").");
    note("Nessuna modifica eseguita.");
    process.exitCode = 1;
    return;
  }
  say("Dry run completato: nessuna modifica eseguita, nessuna chiamata di scrittura. Per procedere: `npm run publish` (dopo l autorizzazione).");
}

// ---------- check (preflight con auth) ----------

async function check() {
  printHeader("solo controlli — nessuna modifica");
  const rows = [];
  const rec = (status, name, detail) => rows.push({ status, name, detail: String(detail ?? "") });
  const hints = [];
  const nodeMajor = Number(String(process.versions.node).split(".")[0]);
  rec(nodeMajor >= 22 ? "PASS" : "FAIL", "Node.js", "v" + process.versions.node + (nodeMajor >= 22 ? " (>= 22)" : " · richiesto >= 22"));
  const { cmd, prefix } = wranglerInvocation();
  const versionResult = spawnSync(cmd, [...prefix, "--version"], { cwd: ROOT, encoding: "utf8", env: BASE_ENV, timeout: 30000 });
  const versionText = ((versionResult.stdout || "") + (versionResult.stderr || "")).trim().split("\n").pop() ?? "";
  rec(versionResult.status === 0 ? "PASS" : "FAIL", "wrangler", versionResult.status === 0 ? "v" + versionText.replace(/^wrangler\s*/i, "") + " (locale)" : "non eseguibile: esegui npm ci");
  try {
    const result = spawnSync(process.execPath, [join(ROOT, "scripts", "build-third-party-notices.mjs"), "--check"], { cwd: ROOT, encoding: "utf8", env: { ...BASE_ENV }, timeout: 120000 });
    rec(result.status === 0 ? "PASS" : "FAIL", "notice terze parti", result.status === 0 ? "THIRD_PARTY_NOTICES.txt aggiornate" : "da aggiornare: esegui `npm run notices`");
  } catch { rec("FAIL", "notice terze parti", "controllo non eseguibile"); }
  const migrations = migrazioniFiles();
  rec(migrations.length ? "PASS" : "FAIL", "migrazioni SQL", migrations.length ? migrations.length + " file: " + migrations.join(", ") : "nessun file .sql in migrations/");
  let stored = null;
  try { stored = readDeploySecrets(); rec(stored ? "PASS" : "SKIP", ".tmp/deploy-secrets.json", stored ? "presente (riuso segreti noti)" : "assente: verrà creato da publish (600)"); } catch (error) { rec("FAIL", ".tmp/deploy-secrets.json", error.message); hints.push(...(error.hints ?? [])); }
  say("Controlli locali e autorizzazione...");
  try { resolveAuth({ quiet: true }); rec("PASS", "autorizzazione Cloudflare", AUTH.authLabel + (AUTH.email ? " · " + AUTH.email : "") + " · account " + AUTH.accountId + " (" + AUTH.accountSource + ")"); }
  catch (error) {
    if (!(error instanceof PublishError)) throw error;
    rec("FAIL", "autorizzazione Cloudflare", error.message);
    hints.push(...(error.hints ?? []));
    printCheck(rows, hints);
    process.exitCode = 1;
    return;
  }
  rec(AUTH.apiToken ? "PASS" : "WARN", "token API per Turnstile", AUTH.apiToken ? AUTH.apiTokenSource : "non leggibile (OAuth cifrato o config assente): per Turnstile userò i comandi wrangler, altrimenti serve un API token con Turnstile Edit");
  // --- D1 e wrangler.toml ---
  let d1 = null;
  try {
    d1 = await resolveD1State();
    if (d1.blocker) { rec("FAIL", "D1 / wrangler.toml", d1.blocker); hints.push("Allinea database_id in wrangler.toml al DB corretto oppure riporta il placeholder e rilancia."); }
    else if (d1.byName) {
      rec("PASS", "D1", "database '" + DB_NAME + "' presente · " + d1.byName.id);
      if (d1.toml.placeholder) rec("WARN", "wrangler.toml database_id", "placeholder: publish lo aggiornerà a " + d1.byName.id + " (diff mostrato)");
      else rec("PASS", "wrangler.toml database_id", "allineato (" + d1.toml.dbId + ")");
    } else {
      rec("WARN", "D1", "database '" + DB_NAME + "' assente: publish lo creerà");
      rec("SKIP", "wrangler.toml database_id", "placeholder: verrà scritto dopo la creazione D1");
    }
  } catch (error) {
    if (!(error instanceof PublishError)) throw error;
    rec("FAIL", "D1", error.message); hints.push(...(error.hints ?? []));
  }
  // --- migrazioni remote ---
  if (d1 && d1.byName && !d1.blocker) {
    if (d1.toml.placeholder) rec("SKIP", "migrazioni remote", "database_id ancora placeholder: publish lo aggiorna e poi applica le migrazioni");
    else {
      const state = await remoteMigrationsState();
      if (!state.ok) rec("WARN", "migrazioni remote", "stato non leggibile: " + state.message);
      else if (state.pending === 0) rec("PASS", "migrazioni remote", "tutte applicate");
      else rec("WARN", "migrazioni remote", (state.pending ?? "alcune") + " in attesa: publish le applicherà");
    }
  } else rec("SKIP", "migrazioni remote", "DB non ancora presente o stato D1 bloccato");
  // --- Pages ---
  let project = null;
  let projectHost = DEFAULT_DOMAIN;
  try {
    const projects = await listPagesProjects();
    project = projects.find((item) => item.name === PROJECT_NAME) ?? null;
    if (project) {
      projectHost = pickHost(project.domains, DEFAULT_DOMAIN);
      rec("PASS", "progetto Pages", project.name + " presente" + (project.domains.length ? " · " + project.domains.join(", ") : " · domini non ancora elencati"));
      const branch = await getProjectProductionBranch();
      if (branch) {
        if (branch === "main") rec("PASS", "branch di produzione", "main");
        else { rec("WARN", "branch di produzione", "il progetto usa '" + branch + "': publish farà il deploy con --branch " + branch + " (non main)"); }
      } else rec("SKIP", "branch di produzione", "non leggibile via API: publish usa main (o il branch di produzione se leggibile)");
    } else {
      rec("WARN", "progetto Pages", "assente: publish lo creerà ('" + PROJECT_NAME + "', production branch main)");
      rec("SKIP", "branch di produzione", "progetto non ancora creato: sarà main");
    }
  } catch (error) {
    if (!(error instanceof PublishError)) throw error;
    rec("FAIL", "progetto Pages", error.message); hints.push(...(error.hints ?? []));
  }
  // --- Turnstile ---
  const envSite = (process.env.TURNSTILE_SITE_KEY ?? "").trim();
  const envSecret = (process.env.TURNSTILE_SECRET_KEY ?? "").trim();
  const host = opts.domain ? String(opts.domain).replace(/^https?:\/\//, "").replace(/\/.*$/, "") : projectHost;
  if (envSite && envSecret) {
    rec("PASS", "widget Turnstile", "fornito via TURNSTILE_SITE_KEY / TURNSTILE_SECRET_KEY (nessuna chiamata API)");
  } else if (envSite && stored?.turnstileSecretKey) {
    rec("PASS", "widget Turnstile", "TURNSTILE_SITE_KEY + secret salvato in .tmp/deploy-secrets.json");
  } else {
    try {
      const { widgets } = await listWidgets();
      const found = widgets.find((widget) => isOurWidget(widget)) ?? widgets.find((widget) => widgetDomains(widget).includes(host)) ?? null;
      if (found?.sitekey) {
        rec("PASS", "widget Turnstile", "'" + (found.name ?? WIDGET_NAME) + "' presente · sitekey " + String(found.sitekey).slice(0, 10) + "… · domini: " + (widgetDomains(found).join(", ") || "nessuno"));
        if (!widgetDomains(found).includes(host)) rec("WARN", "hostname Turnstile", "il widget non include " + host + ": aggiungilo dal dashboard Turnstile (o il widget non comparirà)");
      } else rec("WARN", "widget Turnstile", "assente: publish lo creerà (nome '" + WIDGET_NAME + "', hostname " + host + ", modalità managed)");
    } catch (error) {
      if (!(error instanceof PublishError)) throw error;
      if (stored?.turnstileSiteKey && stored?.turnstileSecretKey) { rec("WARN", "widget Turnstile", "API/CLI non disponibile (" + error.message + "): publish userà i valori salvati in .tmp/deploy-secrets.json"); }
      else { rec("FAIL", "widget Turnstile", error.message); hints.push(...(error.hints ?? [])); }
    }
  }
  // --- segreti Pages ---
  try {
    const remote = new Set(await listSecretNames());
    const envAdmin = (process.env.ADMIN_TOKEN ?? "").trim();
    if (remote.has("ADMIN_TOKEN")) {
      if (envAdmin || stored?.adminToken) rec("PASS", "segreto ADMIN_TOKEN", "presente sul progetto (verrà riallineato al valore noto in locale)");
      else rec("WARN", "segreto ADMIN_TOKEN", "presente sul progetto ma non in locale: publish NON lo sovrascriverà; assicurati di conoscerlo o esporta ADMIN_TOKEN=... per riallinearlo");
    } else rec("WARN", "segreto ADMIN_TOKEN", "assente: publish lo genererà (32 hex) e lo salverà in .tmp/deploy-secrets.json");
    if (remote.has("TURNSTILE_SECRET_KEY")) rec("PASS", "segreto TURNSTILE_SECRET_KEY", "presente sul progetto");
    else rec("WARN", "segreto TURNSTILE_SECRET_KEY", "assente: publish lo imposterà dal widget Turnstile");
  } catch (error) { rec("WARN", "segreti Pages", "stato non leggibile: " + (error?.message ?? String(error))); }
  printCheck(rows, hints);
  const failures = rows.filter((row) => row.status === "FAIL");
  process.exitCode = failures.length ? 1 : 0;
}

function printCheck(rows, hints) {
  say("");
  const width = Math.max(8, ...rows.map((row) => row.name.length));
  for (const row of rows) say(row.status.padEnd(4) + "  " + row.name.padEnd(width) + "  " + row.detail);
  const counts = { PASS: 0, FAIL: 0, WARN: 0, SKIP: 0 };
  for (const row of rows) counts[row.status] += 1;
  say("");
  say("Riepilogo: " + counts.PASS + " PASS · " + counts.FAIL + " FAIL · " + counts.WARN + " WARN · " + counts.SKIP + " SKIP");
  if (hints.length) {
    say("");
    say("Indicazioni:");
    for (const hint of hints) for (const line of String(hint).split("\n")) say("  " + line);
  }
  say("");
  if (counts.FAIL > 0) note("Preflight NON superato: risolvi i FAIL prima di pubblicare.");
  else say("Preflight superato: `npm run publish` può procedere (creerà/aggiornerà ciò che è WARN/SKIP).");
}

// ---------- main ----------

async function main() {
  try { opts = parseArgs(process.argv.slice(2)); } catch (error) { console.error("Errore: " + error.message + "\n"); usage(); process.exitCode = 1; return; }
  if (opts.help) { usage(); return; }
  if (opts.dryRun) { dryRun(); return; }
  if (opts.check) { await check(); return; }
  await publish();
}

main().catch((error) => {
  console.error("");
  if (error instanceof PublishError) {
    console.error("ERRORE: " + redact(error.message));
    for (const hint of error.hints ?? []) for (const line of String(hint).split("\n")) console.error("  " + redact(line));
  } else {
    console.error("ERRORE imprevisto: " + redact(error?.stack ?? error?.message ?? String(error)));
  }
  console.error("");
  process.exit(1);
});
