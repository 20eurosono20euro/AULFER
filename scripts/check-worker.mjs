/**
 * Verifica end-to-end del backend Cloudflare Pages Functions + D1 (senza account Cloudflare).
 *
 * Avvia "wrangler pages dev" con un D1 locale (Miniflare), applica le migrazioni,
 * esegue il contratto API completo (voti, segnalazioni, moderazione, rate limit,
 * retention, Turnstile con chiavi di test) e poi riavvia con la chiave Turnstile
 * "always-fail" per verificare il rifiuto. Non tocca la rete Cloudflare reale
 * tranne siteverify di Turnstile; non richiede credenziali.
 *
 * Uso: npm run test:worker
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PERSIST = join(ROOT, ".tmp", "pages-state-check");
const ADMIN = "worker-admin-token-1234567890";
const TURNSTILE_PASS = "1x0000000000000000000000000000000AA"; // chiave di test Cloudflare: passa sempre
const TURNSTILE_FAIL = "2x0000000000000000000000000000000AA"; // chiave di test Cloudflare: fallisce sempre
const PORT = 8794;
const BASE = "http://127.0.0.1:" + PORT;

const results = [];
let failures = 0;
function check(name, condition, detail) {
  if (condition) {
    results.push("PASS " + name);
  } else {
    failures += 1;
    results.push("FAIL " + name + (detail !== undefined ? " -> " + JSON.stringify(detail) : ""));
  }
}

function wranglerSync(args) {
  return spawnSync("npx", ["wrangler", ...args], { cwd: ROOT, encoding: "utf8", env: { ...process.env, CI: "1" }, timeout: 120000 });
}

async function startServer(port, secret) {
  const child = spawn(
    "npx",
    ["wrangler", "pages", "dev", "dist", "--port", String(port), "--binding", "ADMIN_TOKEN=" + ADMIN, "--binding", "TURNSTILE_SECRET_KEY=" + secret, "--persist-to", PERSIST],
    { cwd: ROOT, detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CI: "1" } },
  );
  let log = "";
  child.stdout.on("data", (chunk) => { log += String(chunk); });
  child.stderr.on("data", (chunk) => { log += String(chunk); });
  const base = "http://127.0.0.1:" + port;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(base + "/api/health");
      if (response.ok) return { child, base, log: () => log };
    } catch {
      /* non ancora pronto */
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  try { process.kill(-child.pid, "SIGTERM"); } catch { /* gia' chiuso */ }
  throw new Error("wrangler pages dev non pronto. Log:\n" + log.slice(-1500));
}

async function stopServer(server) {
  try { process.kill(-server.child.pid, "SIGTERM"); } catch { /* gia' chiuso */ }
  await new Promise((resolve) => setTimeout(resolve, 900));
}

async function req(base, method, path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.device) headers["x-device-id"] = options.device;
  if (options.token) headers.authorization = "Bearer " + options.token;
  if (options.ip) headers["x-forwarded-for"] = options.ip;
  if (options.body !== undefined && !headers["content-type"]) headers["content-type"] = "application/json";
  const response = await fetch(base + path, {
    method,
    headers,
    body: options.body === undefined ? undefined : typeof options.body === "string" ? options.body : JSON.stringify(options.body),
  });
  const text = await response.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  return { status: response.status, json, text, headers: response.headers };
}

// ---------- preparazione ----------
rmSync(PERSIST, { recursive: true, force: true });
mkdirSync(PERSIST, { recursive: true });
const migrate = wranglerSync(["d1", "migrations", "apply", "ferrara-study-map", "--local", "--persist-to", PERSIST]);
check("migrazione D1 locale applicata", migrate.status === 0, migrate.stderr?.slice(-300));

// Bundle di produzione delle Functions (esbuild): deve compilare senza errori e
// contenere il codice atteso (Turnstile, rate limit, segnalazioni).
const bundlePath = join(ROOT, ".tmp", "functions-bundle.js");
const bundleBuild = spawnSync("npx", ["wrangler", "pages", "functions", "build", "functions", "--outfile", bundlePath], { cwd: ROOT, encoding: "utf8", env: { ...process.env, CI: "1" }, timeout: 120000 });
const bundleText = existsSync(bundlePath) ? readFileSync(bundlePath, "utf8") : "";
check("bundle Pages Functions compilato (esbuild)", bundleBuild.status === 0 && bundleText.includes("siteverify") && bundleText.includes("rate_events") && bundleText.includes("segnalazioni"), { status: bundleBuild.status, length: bundleText.length, stderr: bundleBuild.stderr?.slice(-200) });

// ================= FASE 1: chiave Turnstile che passa =================
const server = await startServer(PORT, TURNSTILE_PASS);
try {
  // salute e statici
  const health = await req(BASE, "GET", "/api/health");
  check("GET /api/health 200 ok", health.status === 200 && health.json?.ok === true, health);
  const index = await fetch(BASE + "/");
  check("statico / servito (200)", index.status === 200);
  const darkStyle = await fetch(BASE + "/map-style-dark.json");
  check("map-style-dark.json servito", darkStyle.status === 200);
  const manifest = await fetch(BASE + "/manifest.webmanifest");
  check("manifest servito", manifest.status === 200);

  // voti: validazione
  const unknownVenue = await req(BASE, "GET", "/api/ratings/sede-inesistente", { device: "worker-device-0001" });
  check("GET voto sede sconosciuta -> 404", unknownVenue.status === 404 && unknownVenue.json?.error === "Sede non riconosciuta.", unknownVenue);
  const noDevice = await req(BASE, "GET", "/api/ratings/biblioteca-lettere");
  check("GET voto senza dispositivo -> 400", noDevice.status === 400 && noDevice.json?.error === "Dispositivo non riconosciuto.", noDevice);
  const empty = await req(BASE, "GET", "/api/ratings/biblioteca-lettere", { device: "worker-device-0001" });
  check("GET voto iniziale: average null, count 0, mine null", empty.status === 200 && empty.json?.average === null && empty.json?.count === 0 && empty.json?.mine === null, empty);

  // voti: scrittura, media, upsert
  const voteA = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0001", body: { venueId: "biblioteca-lettere", score: 7.5 } });
  check("POST voto 7.5 -> average 7.5, mine 7.5, count 1", voteA.status === 200 && voteA.json?.average === 7.5 && voteA.json?.mine === 7.5 && voteA.json?.count === 1, voteA);
  const voteB = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0002", body: { venueId: "biblioteca-lettere", score: 6 } });
  check("secondo voto 6 -> average 6.8, count 2", voteB.status === 200 && voteB.json?.average === 6.8 && voteB.json?.count === 2, voteB);
  const voteA2 = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0001", body: { venueId: "biblioteca-lettere", score: 8 } });
  check("upsert stesso dispositivo -> average 7, count 2, mine 8", voteA2.status === 200 && voteA2.json?.average === 7 && voteA2.json?.count === 2 && voteA2.json?.mine === 8, voteA2);
  const outOfRange = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0001", body: { venueId: "biblioteca-lettere", score: 11 } });
  check("voto 11 -> 400", outOfRange.status === 400 && outOfRange.json?.error === "Il voto deve essere compreso tra 0 e 10.", outOfRange);
  const notNumber = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0001", body: { venueId: "biblioteca-lettere", score: "alto" } });
  check("voto non numerico -> 400", notNumber.status === 400, notNumber);
  const unknownPost = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0001", body: { venueId: "sede-inesistente", score: 5 } });
  check("POST voto sede sconosciuta -> 400", unknownPost.status === 400 && unknownPost.json?.error === "Sede non riconosciuta.", unknownPost);
  const wrongMethod = await req(BASE, "PUT", "/api/ratings");
  check("PUT /api/ratings -> 405", wrongMethod.status === 405 && wrongMethod.json?.error === "Metodo non consentito.", wrongMethod);
  const boundary = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0003", body: { venueId: "polo-adelardi", score: 10 } });
  const boundary0 = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0004", body: { venueId: "polo-adelardi", score: 0 } });
  check("voti 0 e 10 accettati; media 5", boundary.status === 200 && boundary0.status === 200 && boundary.json?.mine === 10 && boundary0.json?.mine === 0 && boundary0.json?.average === 5, { boundary, boundary0 });

  // rate limit voti: 40/ora per dispositivo (41esimo -> 429)
  let ratingOk = 0;
  let ratingLimited = 0;
  for (let i = 0; i < 42; i += 1) {
    const r = await req(BASE, "POST", "/api/ratings", { device: "worker-ratelimit-device", body: { venueId: "biblioteca-lettere", score: 5 } });
    if (r.status === 200) ratingOk += 1;
    if (r.status === 429) { ratingLimited = r.status; break; }
  }
  check("rate limit voti: 40 accettati poi 429", ratingOk === 40 && ratingLimited === 429 && results.at(-1)?.startsWith("PASS") !== false, { ratingOk, ratingLimited });

  // segnalazioni: validazione
  const shortReport = await req(BASE, "POST", "/api/reports", { device: "worker-device-0001", body: { message: "corto" } });
  check("segnalazione troppo breve -> 400", shortReport.status === 400 && String(shortReport.json?.error).includes("troppo breve"), shortReport);
  const longReport = await req(BASE, "POST", "/api/reports", { device: "worker-device-0001", body: { message: "x".repeat(1201) } });
  check("segnalazione troppo lunga -> 400", longReport.status === 400 && String(longReport.json?.error).includes("troppo lunga"), longReport);
  const longContact = await req(BASE, "POST", "/api/reports", { device: "worker-device-0001", body: { message: "Messaggio valido per il test.", contact: "c".repeat(201) } });
  check("contatto troppo lungo -> 400", longContact.status === 400, longContact);
  const noTurnstile = await req(BASE, "POST", "/api/reports", { device: "worker-device-0001", body: { message: "Messaggio senza token anti-spam." } });
  check("Turnstile attivo: senza token -> 400", noTurnstile.status === 400 && String(noTurnstile.json?.error).includes("verifica anti-spam"), noTurnstile);

  // segnalazioni: invio valido con Turnstile (chiave di test che passa)
  const report = await req(BASE, "POST", "/api/reports", { device: "worker-device-0001", body: { venueId: "biblioteca-lettere", message: "La porta della sala resta chiusa il sabato.", contact: "studente@example.invalid", turnstileToken: "test-token" } });
  const reportId = Number((String(report.json?.message ?? "").split("#")[1] ?? "").match(/^[0-9]+/)?.[0] ?? 0);
  check("segnalazione valida con Turnstile (test key) -> 200 e id", report.status === 200 && report.json?.ok === true && reportId > 0, report);

  // rate limit segnalazioni: 6/ora per IP (IP dedicato)
  let reportOk = 0;
  let reportLimited = 0;
  for (let i = 0; i < 8; i += 1) {
    const r = await req(BASE, "POST", "/api/reports", { device: "worker-report-device", ip: "198.51.100.55", body: { message: "Segnalazione di prova numero " + i + " per il limite.", turnstileToken: "test-token" } });
    if (r.status === 200) reportOk += 1;
    if (r.status === 429) { reportLimited = r.status; break; }
  }
  check("rate limit segnalazioni: 6 accettate poi 429", reportOk === 6 && reportLimited === 429, { reportOk, reportLimited });

  // amministrazione
  const badLogin = await req(BASE, "POST", "/api/admin/session", { token: "codice-sbagliato-000000", ip: "198.51.100.77" });
  check("login admin errato -> 401", badLogin.status === 401 && badLogin.json?.error === "Codice di accesso non valido.", badLogin);
  const goodLogin = await req(BASE, "POST", "/api/admin/session", { token: ADMIN, ip: "198.51.100.88" });
  const cookie = goodLogin.headers.get("set-cookie") ?? "";
  check("login admin corretto -> 200 + cookie HttpOnly/SameSite/Strict", goodLogin.status === 200 && goodLogin.json?.ok === true && cookie.includes("fsm_admin=1") && cookie.includes("HttpOnly") && cookie.includes("SameSite=Strict"), { status: goodLogin.status, cookie });
  const noAuthList = await req(BASE, "GET", "/api/admin/reports");
  check("GET admin reports senza token -> 401", noAuthList.status === 401 && noAuthList.json?.error === "Sessione amministratore non valida.", noAuthList);
  const list = await req(BASE, "GET", "/api/admin/reports", { token: ADMIN });
  check("GET admin reports con token -> elenco con la segnalazione", list.status === 200 && Array.isArray(list.json?.items) && list.json.items.some((item) => item.id === reportId), { status: list.status, count: list.json?.items?.length });
  const moderate = await req(BASE, "POST", "/api/admin/reports/" + reportId, { token: ADMIN, body: { status: "accepted" } });
  check("moderazione accepted -> 200", moderate.status === 200 && moderate.json?.ok === true, moderate);
  const listAfter = await req(BASE, "GET", "/api/admin/reports?status=accepted", { token: ADMIN });
  const accepted = listAfter.json?.items?.find((item) => item.id === reportId);
  check("segnalazione accettata nello stato giusto", Boolean(accepted) && accepted.status === "accepted", accepted);
  check("privacy: contatto cancellato dopo la moderazione", Boolean(accepted) && accepted.contact === null, accepted?.contact);
  const invalidStatus = await req(BASE, "POST", "/api/admin/reports/" + reportId, { token: ADMIN, body: { status: "boh" } });
  check("moderazione con stato non valido -> 400", invalidStatus.status === 400 && invalidStatus.json?.error === "Stato non valido.", invalidStatus);
  const missingReport = await req(BASE, "POST", "/api/admin/reports/999999", { token: ADMIN, body: { status: "rejected" } });
  check("moderazione segnalazione inesistente -> 404", missingReport.status === 404 && missingReport.json?.error === "Segnalazione non trovata.", missingReport);

  // rate limit admin: 10 tentativi / 15 min per IP (IP dedicato)
  let admin401 = 0;
  let admin429 = 0;
  for (let i = 0; i < 12; i += 1) {
    const r = await req(BASE, "POST", "/api/admin/session", { token: "codice-sbagliato-000000", ip: "198.51.100.23" });
    if (r.status === 401) admin401 += 1;
    if (r.status === 429) { admin429 = r.status; break; }
  }
  check("rate limit admin: 10 tentativi 401 poi 429", admin401 === 10 && admin429 === 429, { admin401, admin429 });

  // SEC-01: il limite tentativi admin vale su TUTTE le rotte admin, non solo su /session.
  let route401 = 0;
  let route429 = 0;
  for (let i = 0; i < 12; i += 1) {
    const r = await req(BASE, "GET", "/api/admin/reports", { token: "codice-sbagliato-000000", ip: "198.51.100.24" });
    if (r.status === 401) route401 += 1;
    if (r.status === 429) { route429 = r.status; break; }
  }
  check("rate limit admin anche su GET reports: 10 tentativi 401 poi 429", route401 === 10 && route429 === 429, { route401, route429 });
  const okAfter = await req(BASE, "GET", "/api/admin/reports", { token: ADMIN, ip: "198.51.100.24" });
  check("token admin valido non bloccato dai tentativi falliti altrui", okAfter.status === 200, okAfter.status);
  let mod401 = 0;
  let mod429 = 0;
  for (let i = 0; i < 12; i += 1) {
    const r = await req(BASE, "POST", "/api/admin/reports/" + reportId, { token: "codice-sbagliato-000000", ip: "198.51.100.26", body: { status: "accepted" } });
    if (r.status === 401) mod401 += 1;
    if (r.status === 429) { mod429 = r.status; break; }
  }
  check("rate limit admin su moderazione: 10 tentativi 401 poi 429", mod401 === 10 && mod429 === 429, { mod401, mod429 });
  const healthAfter = await req(BASE, "GET", "/api/health");
  check("dopo il rate limit l API resta sana", healthAfter.status === 200, healthAfter);

  // endpoint sconosciuto e richieste malformate
  const unknownEndpoint = await req(BASE, "GET", "/api/nope");
  check("endpoint ignoto -> 404 JSON", unknownEndpoint.status === 404 && unknownEndpoint.json?.error === "Endpoint non trovato.", unknownEndpoint);
  const badJson = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0001", body: "{non-json", headers: { "content-type": "application/json" } });
  check("JSON malformato -> 400", badJson.status === 400 && badJson.json?.error === "Richiesta non valida.", badJson);
  const cookieOnly = await req(BASE, "GET", "/api/admin/reports", { headers: { cookie: "fsm_admin=1" } });
  check("cookie fsm_admin da solo non autentica (serve Bearer) -> 401", cookieOnly.status === 401, cookieOnly);
  const oversized = await req(BASE, "POST", "/api/ratings", { device: "worker-device-0001", body: { venueId: "biblioteca-lettere", score: 5, padding: "x".repeat(9000) } });
  check("body oltre 8 KiB -> 400 (limite applicato in lettura)", oversized.status === 400 && oversized.json?.error === "Richiesta non valida.", { status: oversized.status, error: oversized.json?.error });

  // R2 — rate limit atomico sotto concorrenza (richieste parallele).
  const concReports = await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      req(BASE, "POST", "/api/reports", { device: "worker-conc-report", ip: "198.51.100.120", body: { message: "Segnalazione concorrente numero " + i + " per il limite.", turnstileToken: "test-token" } }),
    ),
  );
  const crOk = concReports.filter((r) => r.status === 200).length;
  const crLimited = concReports.filter((r) => r.status === 429).length;
  check("rate limit segnalazioni atomico: 12 parallele -> 6 ok + 6 429", crOk === 6 && crLimited === 6, { crOk, crLimited });

  const concRatings = await Promise.all(
    Array.from({ length: 60 }, () => req(BASE, "POST", "/api/ratings", { device: "worker-conc-rating", ip: "198.51.100.121", body: { venueId: "biblioteca-lettere", score: 7 } })),
  );
  const cr2Ok = concRatings.filter((r) => r.status === 200).length;
  const cr2Limited = concRatings.filter((r) => r.status === 429).length;
  check("rate limit voti atomico: 60 paralleli stesso dispositivo -> 40 ok + 20 429", cr2Ok === 40 && cr2Limited === 20, { cr2Ok, cr2Limited });

  // R3 — tetto per rete sui voti (60/ora per IP), oltre a 40/ora per dispositivo.
  const ipCapA = await Promise.all(
    Array.from({ length: 40 }, () => req(BASE, "POST", "/api/ratings", { device: "worker-ipcap-a", ip: "198.51.100.130", body: { venueId: "biblioteca-lettere", score: 7 } })),
  );
  const ipCapB = await Promise.all(
    Array.from({ length: 25 }, () => req(BASE, "POST", "/api/ratings", { device: "worker-ipcap-b", ip: "198.51.100.130", body: { venueId: "biblioteca-lettere", score: 7 } })),
  );
  const aOk = ipCapA.filter((r) => r.status === 200).length;
  const bOk = ipCapB.filter((r) => r.status === 200).length;
  const bLimited = ipCapB.filter((r) => r.status === 429).length;
  check("voti: tetto per rete 60/ora (40 + 20) poi 429", aOk === 40 && bOk === 20 && bLimited === 5, { aOk, bOk, bLimited });

  // retention 180 giorni: si inserisce una segnalazione vecchia direttamente in D1
  // (stesso database locale usato dal server) e si verifica che la lista admin la rimuova.
  const oldInsert = wranglerSync(["d1", "execute", "ferrara-study-map", "--local", "--persist-to", PERSIST, "--command", "INSERT INTO segnalazioni (venue_id, venue_name, messaggio, contatto, device_hash, ip_hash, creato_il, stato) VALUES ('biblioteca-lettere', 'Biblioteca', 'Segnalazione vecchia di oltre 180 giorni', 'vecchio@example.invalid', 'h', 'i', '2025-01-01T00:00:00.000Z', 'pending')"]);
  const listPruned = await req(BASE, "GET", "/api/admin/reports", { token: ADMIN });
  const oldPresent = Boolean(listPruned.json?.items?.some((item) => String(item.message).includes("vecchia")));
  check("retention 180 giorni: segnalazione vecchia rimossa dalla lista", oldInsert.status === 0 && listPruned.status === 200 && !oldPresent, { insert: oldInsert.status, oldPresent, stderr: oldInsert.stderr?.slice(-200) });
} finally {
  await stopServer(server);
}

// ================= FASE 2: chiave Turnstile che fallisce =================
const failServer = await startServer(PORT, TURNSTILE_FAIL);
try {
  const rejected = await req(failServer.base, "POST", "/api/reports", { device: "worker-device-0009", ip: "198.51.100.99", body: { message: "Segnalazione con token non valido.", turnstileToken: "token-non-valido" } });
  check("Turnstile: token rifiutato -> 400", rejected.status === 400 && String(rejected.json?.error).includes("non superata"), rejected);
  const missing = await req(failServer.base, "POST", "/api/reports", { device: "worker-device-0009", ip: "198.51.100.99", body: { message: "Segnalazione senza token." } });
  check("Turnstile: token mancante -> 400", missing.status === 400 && String(missing.json?.error).includes("verifica anti-spam"), missing);
} finally {
  await stopServer(failServer);
}

// ================= FASE 3: senza TURNSTILE_SECRET_KEY (sviluppo) =================
const openServer = await startServer(PORT, "");
try {
  const openReport = await req(openServer.base, "POST", "/api/reports", { device: "worker-open-device", ip: "198.51.100.140", body: { message: "Segnalazione senza Turnstile configurato (sviluppo)." } });
  check("senza TURNSTILE_SECRET_KEY la verifica e saltata (solo sviluppo) -> 200", openReport.status === 200 && openReport.json?.ok === true, openReport);
} finally {
  await stopServer(openServer);
}

// R1 — nel database locale non deve comparire nessun IP in chiaro: rate limit,
// segnalazioni e voti usano solo hash con sale (si leggono anche i file -wal).
const d1Dir = join(PERSIST, "v3", "d1", "miniflare-D1DatabaseObject");
let dbDump = "";
try {
  for (const file of readdirSync(d1Dir)) {
    if (file.endsWith(".sqlite") || file.endsWith("-wal")) dbDump += readFileSync(join(d1Dir, file)).toString("latin1");
  }
} catch {
  /* directory non leggibile: il controllo fallisce sotto */
}
const rawIps = ["198.51.100.23", "198.51.100.55", "198.51.100.77", "198.51.100.88", "198.51.100.99", "198.51.100.120", "198.51.100.121", "198.51.100.130", "198.51.100.140"];
const leakedIps = rawIps.filter((ip) => dbDump.includes(ip));
check("nessun IP in chiaro nel database D1 (solo hash con sale)", dbDump.length > 0 && leakedIps.length === 0, { dumpBytes: dbDump.length, leakedIps });

// ---------- esito ----------
for (const line of results) console.log(line);
console.log("");
if (failures === 0) {
  console.log("Worker + D1: " + results.length + "/" + results.length + " verifiche superate.");
  process.exit(0);
} else {
  console.log("Worker + D1: " + failures + " verifiche fallite su " + results.length + ".");
  process.exit(1);
}
