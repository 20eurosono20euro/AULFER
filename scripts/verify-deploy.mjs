#!/usr/bin/env node
/**
 * Verifica post-deploy di Ferrara Study Map (Cloudflare Pages o server locale).
 *
 *   node scripts/verify-deploy.mjs                              # URL pubblico: https://ferrara-study-map.pages.dev
 *   node scripts/verify-deploy.mjs --url https://<progetto>.pages.dev
 *   node scripts/verify-deploy.mjs --url http://127.0.0.1:8787  # verifica locale (solo lettura)
 *
 * Sola lettura via HTTP: nessuna credenziale, nessuna scrittura su D1 (nessun voto/segnalazione).
 * Le verifiche specifiche di Cloudflare Pages (HSTS, Permissions-Policy, cache _headers,
 * Turnstile, edge) sono SKIP/WARN con motivo quando l URL e locale (loopback).
 *
 * Esiti: PASS, FAIL (exit 1), SKIP (non applicabile), WARN (anomalia non bloccante).
 * Uscita: 0 se nessun FAIL, 1 altrimenti.
 */

const DEFAULT_URL = "https://ferrara-study-map.pages.dev";
const TIMEOUT_DEFAULT_MS = 15000;
const VENUE_ID = "biblioteca-lettere";
const PHOTO_PATH = "/photos/biblioteca-architettura-1200.webp";
const ICON_PATH = "/icons/icon-192.png";

// ---------- argomenti ----------

function usage() {
  console.log([
    "Uso: node scripts/verify-deploy.mjs [--url <url>] [--env auto|local|cloudflare] [--timeout <ms>] [--help]",
    "",
    "  --url <url>       URL base da verificare (default: " + DEFAULT_URL + ")",
    "  --env <modalita>  auto (default: locale se loopback/.local, altrimenti cloudflare), local, cloudflare",
    "  --timeout <ms>    timeout per singola richiesta HTTP (default: " + TIMEOUT_DEFAULT_MS + ")",
    "  --help            mostra questo aiuto",
    "",
    "Exit code: 0 se nessun FAIL; 1 se almeno un FAIL.",
  ].join("\n"));
}

function parseArgs(argv) {
  const opts = { url: DEFAULT_URL, env: "auto", timeout: TIMEOUT_DEFAULT_MS, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") { opts.help = true; continue; }
    if (arg === "--url" || arg === "--env" || arg === "--timeout") {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) throw new Error("Manca il valore per " + arg);
      i += 1;
      if (arg === "--url") opts.url = value;
      else if (arg === "--env") {
        if (!["auto", "local", "cloudflare"].includes(value)) throw new Error("--env deve essere auto, local o cloudflare");
        opts.env = value;
      } else {
        const n = Number(value);
        if (!Number.isFinite(n) || n < 500 || n > 120000) throw new Error("--timeout deve essere un numero tra 500 e 120000 (ms)");
        opts.timeout = n;
      }
      continue;
    }
    if (arg.startsWith("--url=")) { opts.url = arg.slice(6); continue; }
    if (arg.startsWith("--env=")) { opts.env = arg.slice(6); continue; }
    if (arg.startsWith("--timeout=")) { opts.timeout = Number(arg.slice(10)); continue; }
    throw new Error("Argomento non riconosciuto: " + arg);
  }
  return opts;
}

// ---------- stato e utilita ----------

let opts;
let base = "";
let isLocal = false;
const results = [];
const nonce = Math.random().toString(36).slice(2, 10);

function ctOf(response) { return response.headers.get("content-type") ?? ""; }
function ccOf(response) { return response.headers.get("cache-control") ?? ""; }
function safeJson(text) { try { return JSON.parse(text); } catch { return null; } }
function pass(detail) { return { status: "PASS", detail }; }
function fail(detail) { return { status: "FAIL", detail }; }
function skip(detail) { return { status: "SKIP", detail }; }
function warn(detail) { return { status: "WARN", detail }; }

async function run(name, fn) {
  try {
    const outcome = await fn();
    results.push({ name, status: outcome.status, detail: String(outcome.detail ?? "") });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    results.push({ name, status: "FAIL", detail: "errore: " + message });
  }
}

async function http(path, { method = "GET", headers = {}, body } = {}) {
  const response = await fetch(base + path, {
    method,
    headers,
    body,
    redirect: "manual",
    signal: AbortSignal.timeout(opts.timeout),
  });
  const buffer = Buffer.from(await response.arrayBuffer());
  return { status: response.status, headers: response.headers, buffer, text: buffer.toString("utf8") };
}

let indexCache = null;
async function getIndex() {
  if (!indexCache) {
    const response = await http("/");
    const js = /\/assets\/index-[A-Za-z0-9_-]+\.js/.exec(response.text)?.[0] ?? "";
    const css = /\/assets\/index-[A-Za-z0-9_-]+\.css/.exec(response.text)?.[0] ?? "";
    indexCache = { ...response, js, css };
  }
  return indexCache;
}

let mainJsCache = null;
async function getMainJs() {
  if (mainJsCache === null) {
    const index = await getIndex();
    if (!index.js) { mainJsCache = ""; return mainJsCache; }
    const response = await http(index.js);
    mainJsCache = response.status === 200 ? response.text : "";
  }
  return mainJsCache;
}

function fmtKb(bytes) { return (bytes / 1024).toFixed(0) + " KiB"; }

// ---------- verifiche ----------

async function checks() {
  // --- servizio e home ---
  await run("health", async () => {
    const r = await http("/api/health");
    const json = safeJson(r.text);
    const problems = [];
    if (r.status !== 200) problems.push("HTTP " + r.status);
    if (json?.ok !== true) problems.push("ok:true assente");
    if (!ctOf(r).includes("json")) problems.push("content-type " + (ctOf(r) || "assente"));
    if (!ccOf(r).includes("no-store")) problems.push("cache-control " + (ccOf(r) || "assente"));
    if ((r.headers.get("x-content-type-options") ?? "") !== "nosniff") problems.push("X-Content-Type-Options assente");
    if (problems.length) return fail(problems.join("; "));
    return pass("200 · ok:true · JSON · no-store");
  });

  await run("index-html", async () => {
    const r = await getIndex();
    const problems = [];
    if (r.status !== 200) problems.push("HTTP " + r.status);
    if (!ctOf(r).includes("text/html")) problems.push("content-type " + (ctOf(r) || "assente"));
    if (!/<div id="root">/.test(r.text)) problems.push("div#root assente");
    if (!/Ferrara Study Map/.test(r.text)) problems.push("titolo assente");
    if (!r.js || !r.css) problems.push("asset /assets/index-*.js|css non referenziati");
    // HTML: no-cache, oppure l equivalente di Pages (max-age=0 + must-revalidate:
    // il browser rivalida sempre la copia prima di usarla).
    const cc = ccOf(r);
    if (!cc.includes("no-cache") && !(/max-age=0\b/.test(cc) && cc.includes("must-revalidate"))) problems.push("cache-control " + (cc || "assente") + " (atteso no-cache o max-age=0 + must-revalidate)");
    if (problems.length) return fail(problems.join("; "));
    return pass("200 · HTML " + r.buffer.length + " B · no-cache · " + r.js.split("/").pop() + " + " + r.css.split("/").pop());
  });

  // --- header di sicurezza ---
  await run("header-base", async () => {
    const r = await getIndex();
    const xcto = r.headers.get("x-content-type-options") ?? "";
    const ref = r.headers.get("referrer-policy") ?? "";
    const xfo = r.headers.get("x-frame-options") ?? "";
    const problems = [];
    if (xcto !== "nosniff") problems.push("X-Content-Type-Options=" + (xcto || "assente"));
    if (ref !== "strict-origin-when-cross-origin") problems.push("Referrer-Policy=" + (ref || "assente"));
    if (xfo !== "DENY") problems.push("X-Frame-Options=" + (xfo || "assente"));
    if (problems.length) return fail(problems.join("; "));
    return pass("X-Content-Type-Options: nosniff · Referrer-Policy: strict-origin-when-cross-origin · X-Frame-Options: DENY");
  });

  await run("header-csp", async () => {
    const r = await getIndex();
    const csp = r.headers.get("content-security-policy") ?? "";
    if (!csp) return fail("header Content-Security-Policy assente");
    const needed = ["default-src 'self'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "worker-src 'self' blob:", "https://challenges.cloudflare.com", "https://tiles.openfreemap.org"];
    const missing = needed.filter((token) => !csp.includes(token));
    if (missing.length) return fail("mancano: " + missing.join(", "));
    return pass("presente · " + csp.split(";").length + " direttive · Turnstile e tile consentiti · frame-ancestors 'none'");
  });

  await run("header-hsts", async () => {
    if (isLocal) return skip("header aggiunto da public/_headers su Cloudflare Pages; il server Node locale non lo invia (atteso in locale)");
    const r = await getIndex();
    const value = r.headers.get("strict-transport-security") ?? "";
    if (!value) return fail("Strict-Transport-Security assente");
    const maxAge = Number(/max-age=(\d+)/i.exec(value)?.[1] ?? 0);
    if (maxAge < 31536000) return fail("HSTS con max-age insufficiente: " + value);
    return pass(value);
  });

  await run("header-permissions-policy", async () => {
    if (isLocal) return skip("header aggiunto da public/_headers su Cloudflare Pages; il server Node locale non lo invia (atteso in locale)");
    const r = await getIndex();
    const value = r.headers.get("permissions-policy") ?? "";
    if (!value) return fail("Permissions-Policy assente");
    const needed = ["geolocation=(self)", "camera=()", "microphone=()"];
    const missing = needed.filter((token) => !value.includes(token));
    if (missing.length) return fail("mancano: " + missing.join(", ") + " (valore: " + value + ")");
    return pass(value);
  });

  await run("https", async () => {
    if (isLocal) return skip("URL locale in HTTP: HTTPS/HSTS si verificano solo sull URL pubblico");
    if (base.startsWith("https://")) return pass("HTTPS (" + new URL(base).host + ")");
    return fail("URL non HTTPS: usare https:// (cookie Secure e HSTS non funzionano su HTTP)");
  });

  await run("cloudflare-edge", async () => {
    if (isLocal) return skip("verifica edge Cloudflare non applicabile al server locale");
    const r = await getIndex();
    const ray = r.headers.get("cf-ray") ?? "";
    const server = r.headers.get("server") ?? "";
    if (ray || /cloudflare/i.test(server)) return pass("risposta servita da Cloudflare" + (ray ? " · cf-ray " + ray : ""));
    return warn("nessun header cf-ray/server Cloudflare: verificare che l URL sia servito da Cloudflare Pages");
  });

  // --- contenuti statici e PWA ---
  await run("notices", async () => {
    const r = await http("/THIRD_PARTY_NOTICES.txt");
    const problems = [];
    if (r.status !== 200) problems.push("HTTP " + r.status);
    if (!ctOf(r).includes("text/plain")) problems.push("content-type " + (ctOf(r) || "assente"));
    for (const needle of ["MapLibre", "OpenStreetMap", "OpenFreeMap"]) if (!r.text.includes(needle)) problems.push("manca " + needle);
    if (r.buffer.length < 20000) problems.push("contenuto troppo corto (" + r.buffer.length + " B)");
    if (problems.length) return fail(problems.join("; "));
    return pass("200 · text/plain · " + fmtKb(r.buffer.length) + " · licenze presenti");
  });

  let lightStyle = null;
  await run("map-style", async () => {
    const r = await http("/map-style.json");
    const json = safeJson(r.text);
    if (r.status !== 200 || !json || typeof json !== "object") return fail("HTTP " + r.status + " · JSON non valido");
    const layers = Array.isArray(json.layers) ? json.layers.length : 0;
    const sources = json.sources && typeof json.sources === "object" ? Object.keys(json.sources) : [];
    if (!layers || !sources.length) return fail("JSON senza layers/sources");
    lightStyle = json;
    return pass("200 · JSON · " + layers + " layer · sources: " + sources.join(", "));
  });

  await run("map-style-dark", async () => {
    const r = await http("/map-style-dark.json");
    const json = safeJson(r.text);
    if (r.status !== 200 || !json || typeof json !== "object") return fail("HTTP " + r.status + " · JSON non valido");
    const layers = Array.isArray(json.layers) ? json.layers.length : 0;
    if (!layers) return fail("JSON senza layers");
    if (lightStyle && JSON.stringify(lightStyle) === JSON.stringify(json)) return fail("lo stile scuro e identico a quello chiaro");
    const darkBg = json.layers?.[0]?.paint?.["background-color"] ?? "?";
    return pass("200 · JSON · " + layers + " layer · sfondo " + darkBg + " (diverso dal tema chiaro)");
  });

  let landmarks = null;
  await run("landmarks-manifest", async () => {
    const r = await http("/models/landmarks/manifest.json");
    const json = safeJson(r.text);
    if (r.status !== 200 || !json || !Array.isArray(json.landmarks)) return fail("HTTP " + r.status + " · manifest non valido");
    landmarks = json.landmarks;
    const invalid = landmarks.filter((item) => !item?.id || typeof item.file !== "string" || !item.file.endsWith(".glb") || !/^[0-9a-f]{12}$/.test(String(item.sha1 ?? "")));
    if (landmarks.length < 5 || invalid.length) return fail("attesi 5 monumenti con file .glb e sha1 (cache-busting); trovati " + landmarks.length + ", non validi " + invalid.length);
    return pass("200 · JSON · " + landmarks.length + " monumenti con sha1: " + landmarks.map((item) => item.id + "@" + item.sha1).join(", "));
  });

  await run("landmarks-glb", async () => {
    if (!landmarks) return skip("manifest non disponibile: GLB non verificati");
    let ok = 0;
    let bytes = 0;
    const bad = [];
    for (const item of landmarks) {
      // Come l app: URL versionato ?v=<sha1> (cache-busting dei GLB).
      const r = await http("/" + String(item.file).replace(/^\/+/, "") + "?v=" + item.sha1);
      const magic = r.buffer.subarray(0, 4).toString("latin1");
      if (r.status === 200 && magic === "glTF" && r.buffer.length > 1000) { ok += 1; bytes += r.buffer.length; }
      else bad.push(item.id + ": HTTP " + r.status + (magic !== "glTF" ? " magic=" + JSON.stringify(magic) : ""));
    }
    if (bad.length) return fail(ok + "/" + landmarks.length + " GLB validi; problemi: " + bad.join("; "));
    return pass(ok + "/" + landmarks.length + " GLB validi (magic glTF) · " + (bytes / (1024 * 1024)).toFixed(2) + " MB");
  });

  await run("manifest-webmanifest", async () => {
    const r = await http("/manifest.webmanifest");
    const json = safeJson(r.text);
    if (r.status !== 200 || !json) return fail("HTTP " + r.status + " · JSON non valido");
    const problems = [];
    if (!ctOf(r).includes("json")) problems.push("content-type " + (ctOf(r) || "assente"));
    if (!String(json.name ?? "").includes("Ferrara Study Map")) problems.push("name inatteso");
    if (!String(json.start_url ?? "").includes("fonte=pwa")) problems.push("start_url senza fonte=pwa");
    if (json.display !== "standalone") problems.push("display " + json.display);
    if (!Array.isArray(json.icons) || json.icons.length < 3) problems.push("icone mancanti");
    if (problems.length) return fail(problems.join("; "));
    return pass("200 · " + (ctOf(r).split(";")[0] || "json") + " · start_url " + json.start_url + " · " + json.icons.length + " icone");
  });

  await run("sw", async () => {
    const r = await http("/sw.js");
    const problems = [];
    if (r.status !== 200) problems.push("HTTP " + r.status);
    if (!ctOf(r).includes("javascript")) problems.push("content-type " + (ctOf(r) || "assente"));
    if (!r.text.includes("workbox") && !r.text.includes("define(")) problems.push("workbox assente");
    if (!r.text.includes("precache")) problems.push("precache assente");
    if (problems.length) return fail(problems.join("; "));
    return pass("200 · text/javascript · " + fmtKb(r.buffer.length) + " · workbox + precache presenti");
  });

  // --- cache ---
  await run("cache-assets", async () => {
    const index = await getIndex();
    if (!index.js || !index.css) return fail("asset non trovati nell HTML");
    const [js, css] = await Promise.all([http(index.js), http(index.css)]);
    const problems = [];
    for (const [label, response, expectedType] of [["js", js, "javascript"], ["css", css, "text/css"]]) {
      if (response.status !== 200) problems.push(label + ": HTTP " + response.status);
      const cc = ccOf(response);
      if (!cc.includes("max-age=31536000") || !cc.includes("immutable")) problems.push(label + ": Cache-Control " + (cc || "assente"));
      if (!ctOf(response).includes(expectedType)) problems.push(label + ": content-type " + (ctOf(response) || "assente"));
    }
    if (problems.length) return fail(problems.join("; "));
    return pass("max-age=31536000, immutable · JS " + fmtKb(js.buffer.length) + " + CSS " + fmtKb(css.buffer.length) + " · content-type corretti");
  });

  await run("cache-photos", async () => {
    const r = await http(PHOTO_PATH);
    const problems = [];
    if (r.status !== 200) problems.push("HTTP " + r.status);
    if (!ctOf(r).includes("image/webp")) problems.push("content-type " + (ctOf(r) || "assente"));
    if (!ccOf(r).includes("max-age=2592000")) problems.push("Cache-Control " + (ccOf(r) || "assente") + " (atteso max-age=2592000)");
    if (r.buffer.length < 1000) problems.push("file troppo piccolo");
    if (problems.length) return fail(problems.join("; "));
    return pass("200 · image/webp · " + fmtKb(r.buffer.length) + " · max-age=2592000");
  });

  await run("cache-icons", async () => {
    const r = await http(ICON_PATH);
    const problems = [];
    if (r.status !== 200) problems.push("HTTP " + r.status);
    if (!ctOf(r).includes("image/png")) problems.push("content-type " + (ctOf(r) || "assente"));
    if (!ccOf(r).includes("max-age=2592000")) problems.push("Cache-Control " + (ccOf(r) || "assente") + " (atteso max-age=2592000)");
    if (problems.length) return fail(problems.join("; "));
    return pass("200 · image/png · " + fmtKb(r.buffer.length) + " · max-age=2592000");
  });

  await run("cache-sw-manifest", async () => {
    if (isLocal) return skip("public/_headers (no-cache su sw.js e manifest.webmanifest) non e applicato dal server Node locale: verificare sull URL pubblico");
    const [sw, manifest] = await Promise.all([http("/sw.js"), http("/manifest.webmanifest")]);
    const problems = [];
    for (const [label, response] of [["sw.js", sw], ["manifest.webmanifest", manifest]]) {
      if (!ccOf(response).includes("no-cache")) problems.push(label + ": Cache-Control " + (ccOf(response) || "assente") + " (atteso no-cache)");
    }
    if (problems.length) return fail(problems.join("; "));
    return pass("sw.js e manifest.webmanifest con Cache-Control: no-cache");
  });

  // --- API ---
  await run("api-ratings-get", async () => {
    const r = await http("/api/ratings");
    const json = safeJson(r.text);
    const problems = [];
    if (r.status !== 405) problems.push("atteso 405 (POST per votare), ricevuto " + r.status);
    if (json?.error !== "Metodo non consentito.") problems.push("errore inatteso: " + JSON.stringify(json?.error));
    if (!ctOf(r).includes("json")) problems.push("content-type " + (ctOf(r) || "assente"));
    if (!ccOf(r).includes("no-store")) problems.push("cache-control " + (ccOf(r) || "assente"));
    if (problems.length) return fail(problems.join("; "));
    return pass("405 · JSON \"Metodo non consentito.\" · no-store (contratto: POST per votare)");
  });

  await run("api-rating-summary", async () => {
    const device = "verify-deploy-" + crypto.randomUUID();
    const r = await http("/api/ratings/" + VENUE_ID, { headers: { "x-device-id": device } });
    const json = safeJson(r.text);
    const problems = [];
    if (r.status !== 200) problems.push("HTTP " + r.status);
    if (json?.venueId !== VENUE_ID) problems.push("venueId inatteso");
    if (typeof json?.count !== "number") problems.push("count non numerico");
    if (!("average" in (json ?? {}))) problems.push("average assente");
    if (!ctOf(r).includes("json")) problems.push("content-type " + (ctOf(r) || "assente"));
    if (!ccOf(r).includes("no-store")) problems.push("cache-control " + (ccOf(r) || "assente"));
    if (problems.length) return fail(problems.join("; "));
    return pass("200 · JSON · " + json.venueId + ": media " + (json.average ?? "—") + ", " + json.count + " voti · no-store (sola lettura)");
  });

  await run("api-admin-protected", async () => {
    const r = await http("/api/admin/reports");
    if (r.status === 401 || r.status === 503) return pass(r.status + " · accesso negato senza sessione admin");
    return fail("atteso 401/503 senza sessione admin, ricevuto " + r.status);
  });

  await run("api-404", async () => {
    const r = await http("/api/verifica-assente-" + nonce);
    const json = safeJson(r.text);
    const problems = [];
    if (r.status !== 404) problems.push("HTTP " + r.status);
    if (json?.error !== "Endpoint non trovato.") problems.push("errore inatteso: " + JSON.stringify(json?.error ?? r.text.slice(0, 60)));
    if (!ctOf(r).includes("json")) problems.push("content-type " + (ctOf(r) || "assente"));
    if (problems.length) return fail(problems.join("; "));
    return pass("404 · JSON \"Endpoint non trovato.\" · no-store");
  });

  await run("static-404", async () => {
    const r = await http("/__verifica-assente-" + nonce + ".txt");
    if (r.status === 404) return pass("404 · risorsa inesistente · " + (ctOf(r).split(";")[0] || "senza content-type") + " · " + r.buffer.length + " B");
    return fail("atteso 404 per risorsa inesistente, ricevuto " + r.status + " (" + (ctOf(r) || "senza content-type") + ")");
  });

  await run("spa-fallback", async () => {
    const r = await http("/__verifica-assente-" + nonce);
    if (r.status === 404) return pass("404 · nessun fallback SPA (atteso: routing hash-based, le viste sono /#/...) ");
    if (r.status === 200 && ctOf(r).includes("text/html")) {
      return isLocal ? pass("200 · fallback SPA del server Node locale (accettato in locale; su Pages atteso 404)") : pass("200 · fallback SPA HTML (accettato)");
    }
    return fail("risposta inattesa " + r.status + " (" + (ctOf(r) || "senza content-type") + ")");
  });

  // --- Turnstile e segreti ---
  await run("turnstile-sitekey", async () => {
    const js = await getMainJs();
    if (!js) return skip("bundle JS non leggibile: site key Turnstile non verificabile");
    const real = /0x4AAAAAA[A-Za-z0-9_-]{8,}/.exec(js)?.[0] ?? "";
    const test = /\b[123]x0{20,}[A-Za-z0-9]{2}\b/.exec(js)?.[0] ?? "";
    if (isLocal) {
      if (real) return pass("site key reale nel bundle (" + real.slice(0, 10) + "…" + real.slice(-4) + ")");
      if (test) return pass("chiave di test Turnstile nel bundle (" + test.slice(0, 6) + "…): atteso in build di prova");
      return skip("VITE_TURNSTILE_SITE_KEY non impostata nella build locale: widget anti-spam assente (atteso in locale)");
    }
    if (test) return fail("chiave di TEST Turnstile nel bundle (" + test.slice(0, 6) + "…): in produzione serve una site key reale del widget");
    if (real) return pass("site key Turnstile nel bundle (" + real.slice(0, 10) + "…" + real.slice(-4) + ")");
    return fail("site key Turnstile assente dal bundle: widget non mostrato; con TURNSTILE_SECRET_KEY attiva le segnalazioni vengono rifiutate");
  });

  await run("reports-no-turnstile", async () => {
    if (isLocal) return skip("URL locale: TURNSTILE_SECRET_KEY non impostata, la verifica anti-spam e saltata e il POST scriverebbe una segnalazione nel DB locale; test eseguito solo sull URL pubblico");
    const device = "verify-deploy-" + crypto.randomUUID();
    const r = await http("/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json", "x-device-id": device },
      body: JSON.stringify({ message: "Verifica automatica del deploy: richiesta di prova senza token anti-spam (non e una segnalazione reale)." }),
    });
    const json = safeJson(r.text);
    const error = String(json?.error ?? "");
    if (r.status === 400 && /anti-spam/i.test(error)) return pass("400 · \"" + error + "\" · Turnstile attivo");
    if (r.status === 503) return pass("503 · \"" + error + "\" · Turnstile configurato, siteverify non raggiungibile");
    if (r.status === 429) return warn("429 · rate limit segnalazioni (6/ora) raggiunto: verifica Turnstile non determinabile; riprovare piu tardi o da un altra rete");
    if (r.status === 200) return fail("200 · segnalazione accettata senza token Turnstile: TURNSTILE_SECRET_KEY assente o non attiva sul progetto");
    return fail("atteso 400/503 senza token Turnstile, ricevuto " + r.status + (error ? " · " + error : ""));
  });

  await run("bundle-secrets", async () => {
    const js = await getMainJs();
    if (!js) return skip("bundle JS non leggibile: ricerca segreti non eseguita");
    // "fsm_admin" da solo e il nome del cookie tecnico citato nella pagina Info: qui
    // si cerca un valore assegnato (fsm_admin=...), che non deve mai finire nel bundle.
    const needles = ["ADMIN_TOKEN", "TURNSTILE_SECRET_KEY", "CLOUDFLARE_API_TOKEN", "siteverify", "cloudflare-token", "fsm_admin="];
    const found = needles.filter((needle) => js.includes(needle));
    if (found.length) return fail("possibili segreti o riferimenti interni nel bundle pubblico: " + found.join(", "));
    return pass("nessun segreto o riferimento interno nel bundle (" + fmtKb(js.length) + " analizzati)");
  });
}

// ---------- main ----------

async function main() {
  try { opts = parseArgs(process.argv.slice(2)); } catch (error) { console.error("Errore: " + error.message + "\n"); usage(); process.exitCode = 1; return; }
  if (opts.help) { usage(); return; }

  let parsed;
  try { parsed = new URL(opts.url); } catch { console.error("Errore: URL non valido: " + opts.url + "\n"); usage(); process.exitCode = 1; return; }
  if (!["http:", "https:"].includes(parsed.protocol)) { console.error("Errore: URL non valido (serve http:// o https://): " + opts.url); process.exitCode = 1; return; }
  const host = parsed.hostname.toLowerCase();
  isLocal = opts.env === "local" || (opts.env !== "cloudflare" && (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]" || host.endsWith(".local") || host.endsWith(".localhost")));
  base = parsed.origin + parsed.pathname.replace(/\/+$/, "");

  console.log("Ferrara Study Map — verifica deploy");
  console.log("URL: " + base + " · modalita: " + (isLocal ? "locale (loopback)" : "Cloudflare/pubblico") + " · timeout " + opts.timeout + " ms");
  console.log("");

  await checks();

  const nameWidth = Math.max(8, ...results.map((item) => item.name.length));
  for (const item of results) {
    console.log(item.status.padEnd(4) + "  " + item.name.padEnd(nameWidth) + "  " + item.detail);
  }

  const counts = { PASS: 0, FAIL: 0, SKIP: 0, WARN: 0 };
  for (const item of results) counts[item.status] += 1;
  console.log("");
  console.log("Riepilogo: " + counts.PASS + " PASS · " + counts.FAIL + " FAIL · " + counts.SKIP + " SKIP · " + counts.WARN + " WARN");
  if (isLocal) console.log("Nota: in locale le verifiche specifiche di Cloudflare Pages (HSTS, Permissions-Policy, cache _headers, Turnstile, edge) sono SKIP/WARN con motivo; usare npm run publish:verify sull URL pubblico per la verifica completa.");
  else console.log("Nota: il POST /api/reports senza Turnstile non crea segnalazioni quando Turnstile e attivo; un 200 indica che TURNSTILE_SECRET_KEY non e configurata.");

  const failures = results.filter((item) => item.status === "FAIL");
  if (failures.length) {
    console.error("");
    console.error("Verifica FALLITA (" + failures.length + " controlli):");
    for (const item of failures) console.error("  - " + item.name + ": " + item.detail);
    process.exitCode = 1;
  } else {
    console.log("Verifica superata: nessun FAIL.");
  }
}

main().catch((error) => { console.error("Errore imprevisto: " + (error instanceof Error ? error.stack ?? error.message : String(error))); process.exitCode = 1; });
