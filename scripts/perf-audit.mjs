#!/usr/bin/env node
/**
 * Ferrara Study Map — audit prestazioni, bundle, 3D e PWA.
 *
 * Script standalone: Playwright (gia in devDependencies) + moduli Node built-in
 * (fs, zlib, http, child_process, net, os). Nessuna dipendenza nuova.
 *
 * Uso:
 *   node scripts/perf-audit.mjs                       # tutte le sezioni
 *   node scripts/perf-audit.mjs --sections=weights    # solo pesi/precache (veloce, senza browser)
 *   node scripts/perf-audit.mjs --sections=load,throttle,3d,pwa,api
 *   node scripts/perf-audit.mjs --base=http://127.0.0.1:8787 --merge
 *
 * Sezioni:
 *   weights   pesi dist/ (raw/gzip/brotli), precache reale da sw.js, non precachato, GLB, foto, chunk 3D
 *   load      8787 (sola lettura): 390x844 e 1440x900, chiaro/scuro, prima visita e seconda con SW
 *   throttle  8787 con CDP Network.emulateNetworkConditions: 4G (1.6 Mbps/150 ms) e 3G (400 kbps/300 ms)
 *   3d        attivazione 3D, rete e cache runtime, heap prima/dopo, frame (render/rAF) in 2 s
 *   pwa       precache reale, cache runtime, offline reload, 3D offline (gia visto / primo), SW update
 *   api       voto/segnalazione su server di audit (scrive solo su DATA_DIR=.tmp/audit-perf), 4G/3G
 *   brotli    confronto 4G/3G con server statico di audit che serve dist/ in brotli (come Cloudflare Pages)
 *
 * Vincoli rispettati: non modifica src/, tests/, functions/, public/, vite.config.ts, wrangler.toml,
 * package.json; non esegue build; 8787 e' usato solo in lettura; le scritture API vanno sul server di
 * audit avviato con DATA_DIR=.tmp/audit-perf e ADMIN_TOKEN=auth-audit-token-1234567890.
 *
 * NOTA CDP/SW: Network.emulateNetworkConditions agisce sul target pagina; le fetch originate dal Service
 * Worker possono NON essere soggette al throttle (verificato: 2,35 MB di asset 3D "4G" in 0,9 s). I tempi
 * di 3D sotto throttle vanno quindi riletti come non validi / da rifare con throttle a livello browser o SW.
 *
 * Porte: 8787 e' il server del progetto (lettura; se non raggiungibile lo script avvia un server di audit
 * con lo stesso server/index.ts e dist/ e lo annota in meta.baseForLoad). 8794/8795/8796 risultano occupate da altri processi
 * nella sessione di audit: lo script sceglie automaticamente le prime porte libere in [8798..8812]
 * (override: --aux-ports=8798,8799,8800).
 */
import { chromium } from "playwright";
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync, brotliCompressSync, constants as zc } from "node:zlib";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { connect } from "node:net";
import { cpus, totalmem, hostname, platform, release } from "node:os";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const argv = process.argv.slice(2);
const arg = (name, def) => { const hit = argv.find((a) => a === "--" + name || a.startsWith("--" + name + "=")); if (!hit) return def; if (hit.includes("=")) return hit.slice(hit.indexOf("=") + 1); return true; };
const SECTIONS = String(arg("sections", "weights,load,throttle,3d,pwa,api,brotli")).split(",").map((s) => s.trim()).filter(Boolean);
const BASE = String(arg("base", "http://127.0.0.1:8787")).replace(/\/$/, "");
const AUX_PORTS = String(arg("aux-ports", "8798,8799,8800,8801,8802,8803,8804,8805")).split(",").map(Number);
const OUT_DIR = resolve(ROOT, String(arg("out", ".tmp/perf-audit")));
const OUT_FILE = join(OUT_DIR, "report.json");
const MERGE = Boolean(arg("merge", false));
const SETTLE_MS = Number(arg("settle-ms", 2000));
const THROTTLE_PROFILES = String(arg("throttle-profiles", "4G,3G")).split(",").map((s) => s.trim()).filter(Boolean);
const ENABLE_3D = !argv.includes("--no-3d");
mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(join(OUT_DIR, "shots"), { recursive: true });

const mb = (n) => Math.round((n / 1048576) * 100) / 100;
const kib = (n) => Math.round((n / 1024) * 100) / 100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round = (n, d = 0) => (typeof n === "number" && Number.isFinite(n) ? Math.round(n * 10 ** d) / 10 ** d : n);

/* ------------------------------------------------------------------ */
/* W E I G H T S                                                       */
/* ------------------------------------------------------------------ */
function walk(dir, acc = []) { for (const n of readdirSync(dir)) { const p = join(dir, n); const s = statSync(p); if (s.isDirectory()) walk(p, acc); else acc.push({ path: relative(DIST, p).replace(/\\/g, "/"), abs: p, bytes: s.size }); } return acc; }
function category(rel) {
  if (rel === "index.html") return "html";
  if (/^assets\/index-.*\.js$/.test(rel)) return "js-initial";
  if (/^assets\/(three|GLTFLoader)/.test(rel)) return "js-3d";
  if (/^assets\/maplibre-gl-worker/.test(rel)) return "maplibre-worker";
  if (/^assets\/workbox-window/.test(rel)) return "workbox-window";
  if (rel.endsWith(".css")) return "css";
  if (rel === "sw.js" || /^workbox-.*\.js$/.test(rel)) return "sw";
  if (/^fonts\/.*\.woff2$/.test(rel)) return "fonts-woff2";
  if (rel.startsWith("fonts/")) return "font-licenses";
  if (rel === "map-style.json" || rel === "map-style-dark.json") return "map-style";
  if (rel === "manifest.webmanifest") return "manifest";
  if (rel.startsWith("icons/") || rel.includes("favicon") || rel.includes("apple-touch") || rel === "og-image.png") return "icons";
  if (rel.startsWith("photos/")) return "photos";
  if (rel.startsWith("models/")) return "models";
  if (rel === "THIRD_PARTY_NOTICES.txt") return "notices";
  return "other";
}
function collectWeights() {
  const files = walk(DIST).map((f) => {
    // GLB e JSON sono comprimibili (misurato: GLB 1,60 MB -> 312 kB gzip / 167 kB brotli); immagini e woff2 no.
    const compressible = !/\.(webp|png|woff2)$/.test(f.path);
    const raw = readFileSync(f.abs);
    return { path: f.path, bytes: f.bytes, category: category(f.path), gzipBytes: compressible ? gzipSync(raw, { level: 9 }).length : null, brotliBytes: compressible ? brotliCompressSync(raw, { params: { [zc.BROTLI_PARAM_QUALITY]: 11 } }).length : null };
  });
  const groups = {};
  for (const f of files) { const g = (groups[f.category] ??= { count: 0, bytes: 0, gzipBytes: 0, brotliBytes: 0 }); g.count += 1; g.bytes += f.bytes; g.gzipBytes += f.gzipBytes ?? 0; g.brotliBytes += f.brotliBytes ?? 0; }
  const sum = (pred) => files.filter(pred).reduce((s, f) => s + f.bytes, 0);
  // precache reale: leggi l'array di precacheAndRoute da dist/sw.js
  const sw = readFileSync(join(DIST, "sw.js"), "utf8");
  const i = sw.indexOf("precacheAndRoute");
  let entries = [];
  if (i >= 0) { const a = sw.indexOf("[", i); const b = sw.indexOf("]", a); const body = sw.slice(a, b + 1); entries = [...body.matchAll(/url:"([^"]+)",revision:(?:"[^"]*"|null)/g)].map((m) => m[1]); }
  const seen = new Map();
  for (const u of entries) { if (!seen.has(u)) seen.set(u, 0); seen.set(u, seen.get(u) + 1); }
  const unique = [...seen.keys()];
  const uniqueBytes = unique.reduce((s, u) => s + (existsSync(join(DIST, u)) ? statSync(join(DIST, u)).size : 0), 0);
  const entriesBytes = entries.reduce((s, u) => s + (existsSync(join(DIST, u)) ? statSync(join(DIST, u)).size : 0), 0);
  const precacheSet = new Set(unique);
  const notPrecached = files.filter((f) => !precacheSet.has(f.path));
  const iconsInPrecache = unique.filter((u) => u.startsWith("icons/"));
  const threeD = {
    chunks: files.filter((f) => f.category === "js-3d").map((f) => ({ path: f.path, bytes: f.bytes, gzipBytes: f.gzipBytes, brotliBytes: f.brotliBytes })),
    glbs: files.filter((f) => f.path.endsWith(".glb")).sort((a, b) => b.bytes - a.bytes).map((f) => ({ path: f.path, bytes: f.bytes, kib: kib(f.bytes) })),
    manifest: files.find((f) => f.path === "models/landmarks/manifest.json")?.bytes ?? 0,
  };
  const glbBytes = sum((f) => f.path.endsWith(".glb"));
  const glbGzip = files.filter((f) => f.path.endsWith(".glb")).reduce((s, f) => s + (f.gzipBytes ?? 0), 0);
  const glbBrotli = files.filter((f) => f.path.endsWith(".glb")).reduce((s, f) => s + (f.brotliBytes ?? 0), 0);
  const manifestFile = files.find((f) => f.path === "models/landmarks/manifest.json");
  const manifestBrotli = manifestFile?.brotliBytes ?? 0;
  const manifestGzip = manifestFile?.gzipBytes ?? 0;
  const chunkBytes = sum((f) => f.category === "js-3d");
  const chunkBrotli = files.filter((f) => f.category === "js-3d").reduce((s, f) => s + (f.brotliBytes ?? 0), 0);
  const chunkGzip = files.filter((f) => f.category === "js-3d").reduce((s, f) => s + (f.gzipBytes ?? 0), 0);
  const photos = files.filter((f) => f.category === "photos");
  return {
    dist: { files: files.length, totalBytes: sum(() => true), totalMiB: mb(sum(() => true)) },
    groups: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, { ...v, kib: kib(v.bytes) }])),
    initial: {
      htmlBytes: sum((f) => f.category === "html"),
      jsRaw: sum((f) => f.category === "js-initial"), jsGzip: files.filter((f) => f.category === "js-initial").reduce((s, f) => s + (f.gzipBytes ?? 0), 0), jsBrotli: files.filter((f) => f.category === "js-initial").reduce((s, f) => s + (f.brotliBytes ?? 0), 0),
      cssRaw: sum((f) => f.category === "css"), cssGzip: files.filter((f) => f.category === "css").reduce((s, f) => s + (f.gzipBytes ?? 0), 0), cssBrotli: files.filter((f) => f.category === "css").reduce((s, f) => s + (f.brotliBytes ?? 0), 0),
      workerRaw: sum((f) => f.category === "maplibre-worker"), workerGzip: files.filter((f) => f.category === "maplibre-worker").reduce((s, f) => s + (f.gzipBytes ?? 0), 0), workerBrotli: files.filter((f) => f.category === "maplibre-worker").reduce((s, f) => s + (f.brotliBytes ?? 0), 0),
      fontsRaw: sum((f) => f.category === "fonts-woff2"),
      mapStyleRaw: sum((f) => f.category === "map-style"), mapStyleGzip: files.filter((f) => f.category === "map-style").reduce((s, f) => s + (f.gzipBytes ?? 0), 0),
      workboxWindowRaw: sum((f) => f.category === "workbox-window"),
    },
    threeD: {
      ...threeD, glbBytes, glbMiB: mb(glbBytes), glbGzip, glbBrotli, manifestBrotli, manifestGzip, chunkBytes, chunkGzip, chunkBrotli,
      firstCostRaw: chunkBytes + glbBytes + threeD.manifest,
      firstCostRawMiB: mb(chunkBytes + glbBytes + threeD.manifest),
      firstCostBrotliEstimate: chunkBrotli + glbBrotli + manifestBrotli,
      firstCostBrotliEstimateMiB: mb(chunkBrotli + glbBrotli + manifestBrotli),
      firstCostGzipEstimate: chunkGzip + glbGzip + manifestGzip,
    },
    photos: { totalBytes: photos.reduce((s, f) => s + f.bytes, 0), count: photos.length, top: photos.sort((a, b) => b.bytes - a.bytes).slice(0, 10).map((f) => ({ path: f.path, bytes: f.bytes, kib: kib(f.bytes) })) },
    icons: files.filter((f) => f.category === "icons").map((f) => ({ path: f.path, bytes: f.bytes })),
    precache: {
      entriesInSw: entries.length, uniqueUrls: unique.length, duplicateUrls: [...seen.entries()].filter(([, n]) => n > 1).map(([u, n]) => ({ url: u, times: n })),
      uniqueBytes, uniqueKiB: kib(uniqueBytes), uniqueMiB: mb(uniqueBytes), entriesBytes,
      iconsInPrecache, iconsBytes: iconsInPrecache.reduce((s, u) => s + statSync(join(DIST, u)).size, 0),
      uniqueUrlsList: unique,
      notPrecached: { count: notPrecached.length, bytes: notPrecached.reduce((s, f) => s + f.bytes, 0), mib: mb(notPrecached.reduce((s, f) => s + f.bytes, 0)), files: notPrecached.sort((a, b) => b.bytes - a.bytes).map((f) => ({ path: f.path, bytes: f.bytes })) },
    },
  };
}

/* ------------------------------------------------------------------ */
/* S E R V E R S   A U X   (solo porte libere in AUX_PORTS)            */
/* ------------------------------------------------------------------ */
function portFree(port) { return new Promise((res) => { const s = connect({ port, host: "127.0.0.1" }); s.once("connect", () => { s.destroy(); res(false); }); s.once("error", () => res(true)); setTimeout(() => { s.destroy(); res(true); }, 400); }); }
async function pickPort() { for (const p of AUX_PORTS) { if (await portFree(p)) return p; } throw new Error("nessuna porta libera in " + AUX_PORTS.join(",")); }
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".glb": "model/gltf-binary" };
function startStaticServer(port, { brotli = false, swV2 = false } = {}) {
  const state = { swV2, requests: [], brotli };
  const brCache = new Map();
  const server = createServer((req, res) => {
    try {
      const u = new URL(req.url, "http://127.0.0.1");
      let p = decodeURIComponent(u.pathname);
      if (p === "/") p = "/index.html";
      let abs = join(DIST, p);
      if (!abs.startsWith(DIST) || !existsSync(abs) || !statSync(abs).isFile()) { res.writeHead(404); res.end("not found"); return; }
      let body = readFileSync(abs);
      let isSw = p === "/sw.js";
      if (isSw && state.swV2) body = Buffer.from(body.toString("utf8").replace('index.html",revision:"a9a578344a63a7359431e365984c027e"', 'index.html",revision:"perf-audit-update-v2"'));
      state.requests.push({ path: p, method: req.method, t: Date.now() });
      const ext = p.slice(p.lastIndexOf("."));
      const headers = { "content-type": MIME[ext] ?? "application/octet-stream", "x-content-type-options": "nosniff" };
      if (p === "/index.html" || p === "/sw.js" || p === "/manifest.webmanifest") headers["cache-control"] = "no-cache";
      else if (p.startsWith("/assets/")) headers["cache-control"] = "public, max-age=31536000, immutable";
      else if (p.startsWith("/photos/") || p.startsWith("/icons/")) headers["cache-control"] = "public, max-age=2592000";
      else headers["cache-control"] = "public, max-age=3600";
      const ae = String(req.headers["accept-encoding"] || "");
      if (brotli && /\b(br|gzip)\b/.test(ae) && /\.(html|js|mjs|css|json|svg|txt|webmanifest)$/.test(p)) {
        let enc = "br"; let comp;
        if (ae.includes("br")) { comp = brCache.get(abs); if (!comp) { comp = brotliCompressSync(body, { params: { [zc.BROTLI_PARAM_QUALITY]: 5 } }); brCache.set(abs, comp); } }
        else { enc = "gzip"; comp = gzipSync(body, { level: 6 }); }
        body = comp; headers["content-encoding"] = enc; headers["vary"] = "Accept-Encoding";
      }
      headers["content-length"] = String(body.length);
      res.writeHead(200, headers); res.end(req.method === "HEAD" ? undefined : body);
    } catch (e) { res.writeHead(500); res.end("err"); }
  });
  return new Promise((res, rej) => { server.once("error", rej); server.listen(port, "127.0.0.1", () => res({ port, state, close: () => new Promise((r) => server.close(r)) })); });
}
async function startApiServer() {
  const port = await pickPort();
  const log = [];
  const child = spawn(join(ROOT, "node_modules/.bin/tsx"), ["server/index.ts"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: ".tmp/audit-perf", ADMIN_TOKEN: "auth-audit-token-1234567890", LOG_REQUESTS: "1", STATIC_DIR: DIST }, stdio: ["ignore", "pipe", "pipe"] });
  let buf = "";
  child.stdout.on("data", (d) => { buf += d.toString(); const lines = buf.split("\n"); buf = lines.pop() ?? ""; for (const line of lines) { const m = /^(GET|HEAD|POST) (\S+) (\d{3}) (\d+)ms$/.exec(line.trim()); if (m) log.push({ method: m[1], path: m[2], status: Number(m[3]), ms: Number(m[4]), t: Date.now() }); } });
  child.stderr.on("data", () => {});
  for (let i = 0; i < 80; i++) { try { const r = await fetch("http://127.0.0.1:" + port + "/api/health"); if (r.ok) return { port, base: "http://127.0.0.1:" + port, log, close: () => { try { child.kill("SIGTERM"); } catch {} } }; } catch {} await sleep(150); }
  try { child.kill("SIGKILL"); } catch {}
  throw new Error("server di audit non avviato su " + port);
}

/* ------------------------------------------------------------------ */
/* B R O W S E R   H E L P E R S                                       */
/* ------------------------------------------------------------------ */
const INIT_SCRIPT = () => {
  window.__perf = { lcp: [], fcp: null, fp: null, longtasks: [], cls: 0, dclAt: null, loadAt: null, firstResource: {}, navId: Math.random().toString(36).slice(2) };
  window.addEventListener("DOMContentLoaded", () => { window.__perf.dclAt = performance.now(); });
  window.addEventListener("load", () => { window.__perf.loadAt = performance.now(); });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (e.name === "first-contentful-paint") window.__perf.fcp = e.startTime; if (e.name === "first-paint") window.__perf.fp = e.startTime; } }).observe({ type: "paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.lcp.push({ startTimeMs: Math.round(e.startTime), size: e.size, element: e.element ? e.element.tagName + (e.element.id ? "#" + e.element.id : "") + (e.element.className ? "." + String(e.element.className).trim().split(/\s+/).slice(0, 2).join(".") : "") : null, url: e.url || null }); }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.longtasks.push({ startMs: Math.round(e.startTime), durationMs: Math.round(e.duration) }); }).observe({ type: "longtask", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  } catch {}
};
function newContext(browser, { viewport, scheme = "light", mobile = false, dsf = mobile ? 2 : 1, extraHeaders } = {}) {
  return browser.newContext({ viewport: viewport ?? { width: 390, height: 844 }, deviceScaleFactor: dsf, isMobile: mobile, hasTouch: mobile, colorScheme: scheme, reducedMotion: "no-preference", locale: "it-IT", serviceWorkers: "allow", extraHTTPHeaders: extraHeaders });
}
function track(page, base, apiBase) {
  const responses = []; const failed = []; const consoleErrors = [];
  page.on("response", (r) => { const h = r.headers(); responses.push({ url: r.url(), status: r.status(), type: r.request().resourceType(), method: r.request().method(), fromSW: r.fromServiceWorker(), bytes: h["content-length"] ? Number(h["content-length"]) : null, contentType: (h["content-type"] ?? "").split(";")[0], external: !r.url().startsWith(base) && !(apiBase && r.url().startsWith(apiBase)) }); });
  page.on("requestfailed", (r) => failed.push({ url: r.url(), type: r.resourceType(), failure: r.failure()?.errorText ?? "failed" }));
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 180)); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + String(e.message).slice(0, 180)));
  return { responses, failed, consoleErrors };
}
const CAT = (u) => { let x; try { x = new URL(u); } catch { return "other"; } if (x.hostname === "tiles.openfreemap.org") return /\/fonts\//.test(x.pathname) ? "tile-glyphs" : /\.pbf$/.test(x.pathname) ? "tile-vector" : "tile-meta"; if (x.hostname !== "127.0.0.1" && x.hostname !== "localhost") return "external-other"; const p = x.pathname; if (p === "/" || p === "/index.html") return "document"; if (/^\/assets\/index-.*\.js$/.test(p)) return "js-initial"; if (/^\/assets\/(three|GLTFLoader)/.test(p)) return "js-3d"; if (p.includes("maplibre-gl-worker")) return "maplibre-worker"; if (/^\/assets\/.*\.css$/.test(p)) return "css"; if (p.startsWith("/assets/")) return "asset-other"; if (p.endsWith(".woff2")) return "font"; if (p.startsWith("/photos/")) return "photo"; if (p.startsWith("/models/landmarks/") && p.endsWith(".glb")) return "model-glb"; if (p.startsWith("/models/landmarks/")) return "model-manifest"; if (p === "/map-style.json" || p === "/map-style-dark.json") return "map-style"; if (p === "/manifest.webmanifest") return "manifest"; if (p === "/sw.js" || /^\/workbox-/.test(p)) return "sw"; if (p.startsWith("/api/")) return "api"; if (p.startsWith("/icons/") || p.includes("favicon") || p.includes("apple-touch") || p === "/og-image.png") return "icons"; if (p === "/THIRD_PARTY_NOTICES.txt") return "notices"; return "other"; };
function summarizeNetwork(responses, failed, { includeRequestList = false } = {}) {
  const groups = {}; let bytesKnown = 0, bytesUnknown = 0, swCount = 0;
  for (const r of responses) { const c = CAT(r.url); const g = (groups[c] ??= { count: 0, bytes: 0, unknown: 0, sw: 0 }); g.count += 1; g.sw += r.fromSW ? 1 : 0; swCount += r.fromSW ? 1 : 0; if (typeof r.bytes === "number") { g.bytes += r.bytes; bytesKnown += r.bytes; } else { g.unknown += 1; bytesUnknown += 1; } }
  const out = { responses: responses.length, fromSW: swCount, failed: failed.length, bytesKnown, bytesKnownMiB: mb(bytesKnown), bytesUnknownCount: bytesUnknown, groups, errors: responses.filter((r) => r.status >= 400).map((r) => ({ url: r.url.slice(0, 100), status: r.status })) };
  if (includeRequestList) out.requests = responses.map((r) => ({ url: r.url.replace(/^https?:\/\/[^/]+/, ""), cat: CAT(r.url), status: r.status, type: r.type, fromSW: r.fromSW, bytes: r.bytes }));
  if (failed.length) out.failedList = failed.map((f) => ({ url: f.url.slice(0, 110), type: f.type, failure: f.failure }));
  return out;
}
async function snapshot(page, cdp) {
  const s = await page.evaluate(async () => {
    const round = (n, d = 0) => (typeof n === "number" && Number.isFinite(n) ? Math.round(n * 10 ** d) / 10 ** d : n);
    const nav = performance.getEntriesByType("navigation")[0]; const p = window.__perf || {}; const apps = document.querySelector(".app");
    const cards = [...document.querySelectorAll(".card")]; const vis = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; });
    const map = window.__fsmMap; const lm = window.__fsmLandmarks;
    const lcp = p.lcp && p.lcp.length ? p.lcp[p.lcp.length - 1] : null; const lt = p.longtasks || [];
    let fonts = { loaded: 0, total: 0 }; try { for (const f of document.fonts) { fonts.total += 1; if (f.status === "loaded") fonts.loaded += 1; } } catch {}
    let resTiming = null; try { const rs = performance.getEntriesByType("resource"); resTiming = { count: rs.length, transferBytes: rs.reduce((a, r) => a + (r.transferSize || 0), 0), slow: rs.filter((r) => r.duration > 300).map((r) => ({ name: r.name.replace(location.origin, "").slice(0, 90), ms: Math.round(r.duration), transferSize: r.transferSize })).slice(0, 12) }; } catch {}
    return {
      nav: nav ? { ttfbMs: Math.round(nav.responseStart - nav.startTime), responseStartMs: Math.round(nav.responseStart - nav.startTime), responseEndMs: Math.round(nav.responseEnd - nav.startTime), domInteractiveMs: Math.round(nav.domInteractive - nav.startTime), dclMs: Math.round(nav.domContentLoadedEventEnd - nav.startTime), loadMs: Math.round(nav.loadEventEnd - nav.startTime), transferBytes: nav.transferSize } : null,
      paint: { firstPaintMs: p.fp != null ? Math.round(p.fp) : null, fcpMs: p.fcp != null ? Math.round(p.fcp) : null, lcp: lcp ? { startTimeMs: lcp.startTimeMs ?? (lcp.startTime != null ? Math.round(lcp.startTime) : null), size: lcp.size, element: lcp.element, url: lcp.url } : null, lcpCandidates: (p.lcp || []).length },
      longtasks: { count: lt.length, totalMs: lt.reduce((a, e) => a + e.durationMs, 0), maxMs: Math.max(0, ...lt.map((e) => e.durationMs)), list: lt.slice(0, 16) },
      cls: round(p.cls || 0, 4),
      events: { dclAtMs: p.dclAt != null ? Math.round(p.dclAt) : null, loadAtMs: p.loadAt != null ? Math.round(p.loadAt) : null },
      app: { mapState: apps?.getAttribute("data-map") ?? null, snap: apps?.getAttribute("data-snap") ?? null, cards: cards.length, visibleCards: vis.length, firstCard: cards[0] ? (() => { const r = cards[0].getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), inViewport: r.bottom > 0 && r.top < innerHeight }; })() : null, mapStatus: document.querySelector(".map-status")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 140) ?? null, threeD: (() => { const b = document.querySelector(".map-3d-btn"); return b ? { disabled: b.disabled, pressed: b.getAttribute("aria-pressed") } : null; })(), toast: document.querySelector(".toast")?.textContent ?? null },
      map: map ? { loaded: map.loaded(), pitch: round(map.getPitch(), 0), zoom: round(map.getZoom(), 2), tilesLoaded: map.areTilesLoaded(), buildings: map.getLayer("building-3d") ? map.queryRenderedFeatures({ layers: ["building-3d"] }).length : null, landmarksLayer: Boolean(map.getLayer("landmarks-3d")), canvas: (() => { const c = map.getCanvas(); return { w: c.width, h: c.height }; })() } : null,
      landmarks: lm ? { ready: lm.ready, count: lm.count, error: lm.error, ids: lm.ids } : null,
      sw: { controller: Boolean(navigator.serviceWorker?.controller) },
      memory: performance.memory ? { usedJSHeapMB: round(performance.memory.usedJSHeapSize / 1048576, 2), totalJSHeapMB: round(performance.memory.totalJSHeapSize / 1048576, 2) } : null,
      domNodes: document.getElementsByTagName("*").length, fonts, resourceTiming: resTiming, nowMs: Math.round(performance.now()),
    };
  });
  let cdpMetrics = null, heap = null;
  if (cdp) {
    try { const { metrics } = await cdp.send("Performance.getMetrics"); cdpMetrics = {}; for (const m of metrics) if (["JSHeapUsedSize", "Nodes", "Documents", "LayoutCount", "RecalcStyleCount", "ScriptDuration", "TaskDuration", "LayoutDuration", "RecalcStyleDuration"].includes(m.name)) cdpMetrics[m.name] = round(m.value, 4); } catch {}
    try { const h = await cdp.send("Runtime.getHeapUsage"); heap = { usedMB: round(h.usedSize / 1048576, 2), totalMB: round(h.totalSize / 1048576, 2) }; } catch {}
  }
  return { ...s, cdp: { metrics: cdpMetrics, heap } };
}
async function readCaches(page) {
  return page.evaluate(async () => { const out = {}; for (const n of await caches.keys()) { const c = await caches.open(n); const ks = await c.keys(); let decoded = 0; const urls = []; for (const k of ks) { const r = await c.match(k); urls.push(new URL(k.url).pathname + (new URL(k.url).searchParams.get("__WB_REVISION__") ? "?rev" : "")); if (r) decoded += (await r.arrayBuffer()).byteLength; } out[n.startsWith("workbox-precache") ? "workbox-precache" : n] = { count: ks.length, decodedBytes: decoded, decodedKiB: Math.round(decoded / 1024 * 100) / 100, urls }; } return out; });
}
async function waitFor(page, fn, timeoutMs, step = 100) { const t = Date.now(); while (Date.now() - t < timeoutMs) { try { if (await page.evaluate(fn)) return Date.now() - t; } catch {} await sleep(step); } return null; }
const waitCardVisible = (page, timeout) => waitFor(page, () => { const cs = [...document.querySelectorAll(".card")]; return cs.some((c) => { const r = c.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; }); }, timeout);
const waitMapReady = (page, timeout) => waitFor(page, () => document.querySelector(".app")?.getAttribute("data-map") === "ready", timeout);
const waitLoadEvent = (page, timeout) => waitFor(page, () => window.__perf && window.__perf.loadAt != null, timeout);
const waitSwPrecache = (page, timeout) => waitFor(page, async () => { if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return false; const names = await caches.keys(); for (const n of names) { if (n.includes("precache")) { const c = await caches.open(n); if ((await c.keys()).length >= 20) return true; } } return false; }, timeout);

/** Apre la pagina e misura i traguardi; restituisce tempi (ms da navigazione) e snapshot. */
async function measurePageLoad(page, { url, timeout = { fcp: 30000, card: 30000, map: 30000, load: 20000 } } = {}) {
  // I traguardi sono ms dal commit della navigazione (poll 100 ms: errore +/-100 ms); FCP/LCP/DCL/load
  // precisi arrivano da PerformanceObserver / Navigation Timing nello snapshot.
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "commit", timeout: 30000 });
  const commitMs = Date.now() - t0;
  const mark = async (p) => { const ok = await p; return ok == null ? null : Date.now() - t0; };
  const fcpMs = await mark(waitFor(page, () => window.__perf && window.__perf.fcp != null, timeout.fcp));
  const cardMs = await mark(waitCardVisible(page, timeout.card));
  const mapReadyMs = await mark(waitMapReady(page, timeout.map));
  const loadMs = await mark(waitLoadEvent(page, timeout.load));
  return { commitMs, fcpMs, cardMs, mapReadyMs, loadMs };
}

/* ------------------------------------------------------------------ */
/* S E Z I O N I                                                       */
/* ------------------------------------------------------------------ */
async function runLoad(browser, out, base) {
  const scenarios = [
    { label: "390x844-light", viewport: { width: 390, height: 844 }, mobile: true, scheme: "light" },
    { label: "390x844-dark", viewport: { width: 390, height: 844 }, mobile: true, scheme: "dark" },
    { label: "1440x900-light", viewport: { width: 1440, height: 900 }, mobile: false, scheme: "light" },
    { label: "1440x900-dark", viewport: { width: 1440, height: 900 }, mobile: false, scheme: "dark" },
  ];
  out.load = [];
  for (const sc of scenarios) {
    const r = { label: sc.label, viewport: sc.viewport, scheme: sc.scheme };
    try {
      const ctx = await newContext(browser, sc);
      await ctx.addInitScript(INIT_SCRIPT);
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page); await cdp.send("Performance.enable").catch(() => {});
      const tr = track(page, base, null);
      const marks = await measurePageLoad(page, { url: base + "/" });
      await sleep(SETTLE_MS);
      r.first = { marks, snapshot: await snapshot(page, cdp), network: summarizeNetwork(tr.responses, tr.failed, { includeRequestList: true }), consoleErrors: tr.consoleErrors };
      const swReadyMs = await waitSwPrecache(page, 25000);
      r.swReadyMs = swReadyMs; r.precache = await readCaches(page);
      // seconda visita: reload con SW attivo
      tr.responses.length = 0; tr.failed.length = 0; tr.consoleErrors.length = 0;
      const t0 = Date.now();
      await page.reload({ waitUntil: "commit", timeout: 30000 });
      const commitMs = Date.now() - t0;
      const fcpMs = await waitFor(page, () => window.__perf && window.__perf.fcp != null, 20000);
      const cardMs = await waitCardVisible(page, 20000);
      const mapReadyMs = await waitMapReady(page, 20000);
      const loadMs = await waitLoadEvent(page, 15000);
      await sleep(1500);
      r.second = { marks: { commitMs, fcpMs, cardMs, mapReadyMs, loadMs }, snapshot: await snapshot(page, cdp), network: summarizeNetwork(tr.responses, tr.failed, { includeRequestList: true }), consoleErrors: tr.consoleErrors };
      await ctx.close();
    } catch (e) { r.error = String(e.message ?? e).slice(0, 300); }
    out.load.push(r);
    console.error("[load] " + r.label + " fatto" + (r.error ? " ERRORE " + r.error : ""));
  }
}

const PROFILES = { "4G": { latency: 150, downloadKbps: 1600, uploadKbps: 750, connectionType: "cellular4g" }, "3G": { latency: 300, downloadKbps: 400, uploadKbps: 200, connectionType: "cellular3g" } };
async function runThrottle(browser, out, { base = BASE } = {}) {
  out.throttle = [];
  for (const viewport of [{ width: 390, height: 844, mobile: true }, { width: 1440, height: 900, mobile: false }]) {
    for (const [pname, prof] of Object.entries(PROFILES)) {
      if (!THROTTLE_PROFILES.includes(pname)) continue;
      const label = viewport.width + "x" + viewport.height + "-" + pname;
      const r = { label, base, profile: { name: pname, latencyMs: prof.latency, downloadKbps: prof.downloadKbps, uploadKbps: prof.uploadKbps } };
      const run = async () => {
        const ctx = await newContext(browser, { viewport, mobile: viewport.mobile, scheme: "light" });
        await ctx.addInitScript(INIT_SCRIPT);
        const page = await ctx.newPage();
        const cdp = await ctx.newCDPSession(page);
        await cdp.send("Network.enable"); await cdp.send("Performance.enable").catch(() => {});
        await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: prof.latency, downloadThroughput: (prof.downloadKbps * 1000) / 8, uploadThroughput: (prof.uploadKbps * 1000) / 8, connectionType: prof.connectionType });
        const tr = track(page, base, null);
        r.marks = await measurePageLoad(page, { url: base + "/", timeout: { fcp: 90000, card: 90000, map: 120000, load: 60000 } });
        await sleep(2000);
        r.before3d = { snapshot: await snapshot(page, cdp), network: summarizeNetwork(tr.responses, tr.failed, { includeRequestList: true }) };
        if (ENABLE_3D) {
          r.threeD = await activate3D(page, tr, 90000);
          r.after3d = { snapshot: await snapshot(page, cdp), caches: await readCaches(page) };
        }
        await ctx.close();
      };
      try { await run(); } catch (e) { r.error = String(e.message ?? e).slice(0, 300); }
      out.throttle.push(r);
      console.error("[throttle] " + label + " fatto" + (r.error ? " ERRORE " + r.error : ""));
    }
  }
}

/** Click 3D -> pitch 57 + __fsmLandmarks ready; tempi in ms dal click; stato e asset 3D. */
async function activate3D(page, tr, readyTimeout = 25000) {
  const responsesBefore = tr.responses.length;
  await page.evaluate(() => { window.__t3d = performance.now(); });
  await page.locator(".map-3d-btn").click({ timeout: 10000 });
  let pitchMs = null;
  const tp = Date.now();
  while (Date.now() - tp < 8000) { const ok = await page.evaluate(() => { const m = window.__fsmMap; return !!m && Math.round(m.getPitch()) >= 56; }); if (ok) { pitchMs = await page.evaluate(() => Math.round(performance.now() - window.__t3d)); break; } await sleep(50); }
  let state = null; const t = Date.now();
  while (Date.now() - t < readyTimeout) {
    state = await page.evaluate(() => { const h = window.__fsmLandmarks; const m = window.__fsmMap; return { hook: h ? { ready: h.ready, count: h.count, error: h.error } : null, layer: m ? Boolean(m.getLayer("landmarks-3d")) : false }; });
    if (state.hook && (state.hook.ready || state.hook.error)) break;
    await sleep(100);
  }
  const readyMs = await page.evaluate(() => Math.round(performance.now() - window.__t3d));
  await sleep(700);
  const snap = await snapshot(page, null);
  const assets = tr.responses.slice(responsesBefore).filter((x) => /three|GLTFLoader|models\/landmarks/.test(x.url)).map((x) => ({ file: x.url.split("/").pop(), fromSW: x.fromSW, status: x.status, bytes: x.bytes }));
  return { pitchMs, readyMs, pending: !(state && state.hook && (state.hook.ready || state.hook.error)), hook: state?.hook ?? null, layer: state?.layer ?? false, pitch: snap.map?.pitch, buildings: snap.map?.buildings, assets, assetBytes: assets.reduce((s, a) => s + (a.bytes || 0), 0), mapStillUsable: { pitch: snap.map?.pitch, buildings: snap.map?.buildings, canvas: snap.map?.canvas }, stateSnapshot: { map: snap.map, landmarks: snap.landmarks, app: snap.app, sw: snap.sw } };
}

async function measureFrames(page, ms) {
  await page.evaluate(() => { window.__fr = { renders: 0, raf: 0 }; const m = window.__fsmMap; window.__rh = () => { window.__fr.renders += 1; }; m.on("render", window.__rh); window.__oraf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { window.__fr.raf += 1; return window.__oraf(cb); }; });
  await sleep(ms);
  return page.evaluate(() => { const m = window.__fsmMap; m.off("render", window.__rh); window.requestAnimationFrame = window.__oraf; return { windowMs: performance.now(), ...window.__fr }; });
}
async function run3D(browser, out, base) {
  out.threeD = [];
  for (const sc of [{ label: "390x844-light", viewport: { width: 390, height: 844 }, mobile: true, scheme: "light" }, { label: "1440x900-light", viewport: { width: 1440, height: 900 }, mobile: false, scheme: "light" }, { label: "390x844-dark", viewport: { width: 390, height: 844 }, mobile: true, scheme: "dark" }]) {
    const r = { label: sc.label };
    try {
      const ctx = await newContext(browser, sc); await ctx.addInitScript(INIT_SCRIPT);
      const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send("Performance.enable").catch(() => {});
      const tr = track(page, base, null);
      await measurePageLoad(page, { url: base + "/" });
      r.swMs = await waitSwPrecache(page, 20000); await sleep(1200);
      r.before = await snapshot(page, cdp);
      r.frames2dIdle = await measureFrames(page, 2000);
      r.activation = await activate3D(page, tr, 25000);
      r.after = await snapshot(page, cdp);
      r.frames3dIdle = await measureFrames(page, 2000);
      // rotazione 2 s per contare i frame in movimento
      await page.evaluate(() => window.__fsmMap.easeTo({ bearing: 30, duration: 2000 }));
      r.frames3dMoving = await measureFrames(page, 2000);
      r.caches = await readCaches(page);
      r.threeDRequests = summarizeNetwork(tr.responses.filter((x) => /three|GLTFLoader|models\/landmarks/.test(x.url)), []);
      await ctx.close();
    } catch (e) { r.error = String(e.message ?? e).slice(0, 300); }
    out.threeD.push(r);
    console.error("[3d] " + r.label + " fatto" + (r.error ? " ERRORE " + r.error : ""));
  }
}

async function runPwa(browser, out, aux, base) {
  out.pwa = {};
  // --- offline con 3D gia visto + cache runtime (390 light) ---
  try {
    const ctx = await newContext(browser, { viewport: { width: 390, height: 844 }, mobile: true, scheme: "light" }); await ctx.addInitScript(INIT_SCRIPT);
    const page = await ctx.newPage(); const tr = track(page, base, null);
    const marks = await measurePageLoad(page, { url: base + "/" });
    const swMs = await waitSwPrecache(page, 25000); await sleep(1000);
    const cachesAfterLoad = await readCaches(page);
    const act = await activate3D(page, tr, 25000);
    const cachesAfter3d = await readCaches(page);
    // dettaglio con foto (hero 1200) per popolare fsm-photos
    await page.evaluate(() => { location.hash = "#/sede/biblioteca-architettura"; });
    await page.waitForSelector(".detail", { timeout: 15000 });
    await page.waitForFunction(() => { const i = document.querySelector(".hero-zoom img"); return !!i && i.complete && i.naturalWidth > 0; }, undefined, { timeout: 15000 }).catch(() => {});
    await sleep(800);
    const cachesAfterPhoto = await readCaches(page);
    const hero = await page.evaluate(() => { const i = document.querySelector(".hero-zoom img"); return i ? { src: new URL(i.src).pathname, complete: i.complete, naturalWidth: i.naturalWidth } : null; });
    await page.evaluate(() => { location.hash = "#/mappa"; });
    await sleep(600);
    // offline reload
    await ctx.setOffline(true);
    tr.responses.length = 0; tr.failed.length = 0; tr.consoleErrors.length = 0;
    const offT = Date.now();
    await page.reload({ waitUntil: "commit", timeout: 30000 }).catch(() => {});
    const appMs = await waitFor(page, () => Boolean(document.querySelector(".appbar") && document.querySelector(".card")), 20000);
    const mapMs = await waitMapReady(page, 20000);
    await sleep(1200);
    const offSnap = await snapshot(page, null);
    const offAct = await activate3D(page, tr, 20000);
    await page.screenshot({ path: join(OUT_DIR, "shots", "offline-3d-390.png") }).catch(() => {});
    // dettaglio offline: foto dalla cache
    await page.evaluate(() => { location.hash = "#/sede/biblioteca-architettura"; });
    await page.waitForSelector(".detail", { timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => { const i = document.querySelector(".hero-zoom img"); return !!i && i.complete; }, undefined, { timeout: 8000 }).catch(() => {});
    const heroOffline = await page.evaluate(() => { const i = document.querySelector(".hero-zoom img"); return i ? { src: new URL(i.src).pathname, complete: i.complete, naturalWidth: i.naturalWidth } : null; });
    await ctx.setOffline(false);
    out.pwa.offlineSeen = { marks, swMs, cachesAfterLoad, act, cachesAfter3d, cachesAfterPhoto, heroOnline: hero, offline: { wallMs: Date.now() - offT, appMs, mapMs, snapshot: offSnap, activation: offAct, heroOffline, network: summarizeNetwork(tr.responses, tr.failed, { includeRequestList: true }), consoleErrors: tr.consoleErrors } };
    await ctx.close();
  } catch (e) { out.pwa.offlineSeen = { error: String(e.message ?? e).slice(0, 300) }; }
  console.error("[pwa] offlineSeen fatto");
  // --- primo 3D offline (mai visto): fallback ---
  try {
    const ctx = await newContext(browser, { viewport: { width: 390, height: 844 }, mobile: true, scheme: "light" }); await ctx.addInitScript(INIT_SCRIPT);
    const page = await ctx.newPage(); const tr = track(page, base, null);
    await measurePageLoad(page, { url: base + "/" });
    await waitSwPrecache(page, 25000); await sleep(800);
    const cachesBefore = await readCaches(page);
    await ctx.setOffline(true);
    await page.reload({ waitUntil: "commit", timeout: 30000 }).catch(() => {});
    const appMs = await waitFor(page, () => Boolean(document.querySelector(".appbar") && document.querySelector(".card")), 20000);
    const mapMs = await waitMapReady(page, 20000);
    await sleep(1000);
    const before = await snapshot(page, null);
    const act = await activate3D(page, tr, 12000);
    await sleep(600);
    const after = await snapshot(page, null);
    await ctx.setOffline(false);
    out.pwa.offlineFirst3d = { appMs, mapMs, cachesBefore, before: { app: before.app, map: before.map, sw: before.sw }, activation: act, after: { app: after.app, map: after.map, landmarks: after.landmarks }, network: summarizeNetwork(tr.responses, tr.failed), consoleErrors: tr.consoleErrors };
    await ctx.close();
  } catch (e) { out.pwa.offlineFirst3d = { error: String(e.message ?? e).slice(0, 300) }; }
  console.error("[pwa] offlineFirst3d fatto");
  // --- SW update (server statico di audit su copia in memoria: sw.js con revisione cambiata) ---
  try {
    const st = aux.update;
    const ctx = await newContext(browser, { viewport: { width: 390, height: 844 }, mobile: true, scheme: "light" }); await ctx.addInitScript(INIT_SCRIPT);
    const page = await ctx.newPage();
    await page.goto(st.base + "/", { waitUntil: "commit", timeout: 30000 });
    await waitFor(page, () => Boolean(document.querySelector(".appbar")), 20000);
    const swMs = await waitSwPrecache(page, 25000); await sleep(800);
    const cachesBefore = await readCaches(page);
    const keysBefore = await page.evaluate(async () => { const ns = await caches.keys(); for (const n of ns) { if (n.includes("precache")) { const c = await caches.open(n); return (await c.keys()).map((k) => k.url).filter((u) => u.includes("index.html")); } } return []; });
    st.state.swV2 = true;
    const reqBefore = st.state.requests.length;
    await page.evaluate(() => { window.__beforeUpdate = true; });
    const navIdBefore = await page.evaluate(() => window.__perf?.navId);
    const tUpd = Date.now();
    await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); });
    let reloaded = false; let updMs = null;
    for (let i = 0; i < 150; i++) { try { const has = await page.evaluate(() => Boolean(window.__beforeUpdate)); const navId = await page.evaluate(() => window.__perf?.navId); if (!has || (navId && navId !== navIdBefore)) { reloaded = true; updMs = Date.now() - tUpd; break; } } catch {} await sleep(100); }
    await sleep(1200);
    const keysAfter = await page.evaluate(async () => { const ns = await caches.keys(); for (const n of ns) { if (n.includes("precache")) { const c = await caches.open(n); return (await c.keys()).map((k) => k.url).filter((u) => u.includes("index.html")); } } return []; });
    const appAfter = await page.evaluate(() => ({ appbar: Boolean(document.querySelector(".appbar")), controller: Boolean(navigator.serviceWorker.controller), card: Boolean(document.querySelector(".card")), navId: window.__perf?.navId }));
    const updReqs = st.state.requests.slice(reqBefore).map((x) => ({ path: x.path, method: x.method }));
    // controllo senza modifiche: update() non deve ricaricare
    await sleep(500); await page.evaluate(() => { window.__beforeUpdate = true; });
    const navId2 = await page.evaluate(() => window.__perf?.navId); const reqBefore2 = st.state.requests.length;
    await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); });
    await sleep(1500);
    let reloadedNoChange = false; try { const has = await page.evaluate(() => Boolean(window.__beforeUpdate)); const navId = await page.evaluate(() => window.__perf?.navId); reloadedNoChange = !has || (navId && navId !== navId2); } catch { reloadedNoChange = true; }
    const noChangeReqs = st.state.requests.slice(reqBefore2).map((x) => x.path);
    out.pwa.swUpdate = { swMs, cachesBefore, keysBefore, reloaded, updMs, keysAfter, appAfter, updateRequests: updReqs, noChange: { reloaded: reloadedNoChange, requests: noChangeReqs } };
    await ctx.close();
  } catch (e) { out.pwa.swUpdate = { error: String(e.message ?? e).slice(0, 300) }; }
  console.error("[pwa] swUpdate fatto");
}

async function runApi(browser, out, apiBase) {
  out.api = { base: apiBase, profiles: [] };
  for (const prof of [{ name: "unthrottled", latency: 0, downKbps: 0 }, { name: "4G", ...PROFILES["4G"] }, { name: "3G", ...PROFILES["3G"] }]) {
    const r = { name: prof.name };
    try {
      const ctx = await newContext(browser, { viewport: { width: 390, height: 844 }, mobile: true, scheme: "light", extraHeaders: { "x-forwarded-for": "203.0.113." + (50 + out.api.profiles.length) } });
      await ctx.addInitScript(INIT_SCRIPT);
      const page = await ctx.newPage(); const tr = track(page, apiBase, apiBase);
      await page.goto(apiBase + "/#/sede/biblioteca-lettere", { waitUntil: "load", timeout: 30000 });
      await page.waitForSelector(".detail", { timeout: 15000 }); await sleep(500);
      const cdp = await ctx.newCDPSession(page); await cdp.send("Network.enable");
      if (prof.latency) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: prof.latency, downloadThroughput: Math.round(prof.downKbps * 1000 / 8), uploadThroughput: Math.round(prof.downKbps * 500 / 8) });
      const timed = async (fn, match, timeout = 20000) => { const t = Date.now(); const p = page.waitForResponse(match, { timeout }).catch(() => null); await fn(); const resp = await p; return { ms: Date.now() - t, status: resp ? resp.status() : null }; };
      const tab = await timed(() => page.getByRole("tab", { name: "Valutazione" }).click(), (x) => /\/api\/ratings\//.test(x.url()) && x.request().method() === "GET");
      await page.waitForSelector("input[type=range]", { timeout: 10000 });
      const vote = await timed(() => page.getByRole("button", { name: /Invia il voto|Aggiorna il tuo voto/ }).click(), (x) => x.url().includes("/api/ratings") && x.request().method() === "POST");
      const saved = await page.getByText("Voto salvato").waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      await page.getByRole("tab", { name: "Informazioni" }).click();
      await page.getByRole("button", { name: "Apri il modulo" }).click();
      await page.waitForSelector("textarea", { timeout: 5000 });
      await page.locator("textarea").fill("Audit performance: verifica del tempo di invio segnalazione " + prof.name + " " + Date.now());
      const report = await timed(() => page.getByRole("button", { name: "Invia segnalazione" }).click(), (x) => x.url().includes("/api/reports") && x.request().method() === "POST");
      const registered = await page.getByText("Segnalazione registrata.").waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      const probes = await page.evaluate(async () => {
        const noDev = await fetch("/api/reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: "probe senza dispositivo per audit" }) }).then(async (r) => ({ status: r.status, body: (await r.text()).slice(0, 90) }));
        const withDev = await fetch("/api/reports", { method: "POST", headers: { "content-type": "application/json", "x-device-id": "audit-raw-device-1234567890" }, body: JSON.stringify({ message: "probe senza turnstile token per audit" }) }).then(async (r) => ({ status: r.status, body: (await r.text()).slice(0, 90) }));
        return { noDevice: noDev, noTurnstileToken: withDev, hasTurnstileWidget: Boolean(document.querySelector(".turnstile-box")) };
      });
      r.ratingTab = tab; r.vote = { ...vote, uiSaved: saved }; r.report = { ...report, uiRegistered: registered }; r.probes = probes;
      await ctx.close();
    } catch (e) { r.error = String(e.message ?? e).slice(0, 300); }
    out.api.profiles.push(r);
    console.error("[api] " + prof.name + " fatto" + (r.error ? " ERRORE " + r.error : ""));
  }
}

async function runBrotli(browser, out) {
  out.brotli = [];
  const port = await pickPort();
  const srv = await startStaticServer(port, { brotli: true });
  const base = "http://127.0.0.1:" + port;
  out.brotliBase = base;
  try {
    for (const viewport of [{ width: 390, height: 844, mobile: true }, { width: 1440, height: 900, mobile: false }]) {
      for (const pname of ["4G", "3G"]) {
        const prof = PROFILES[pname]; const label = viewport.width + "x" + viewport.height + "-" + pname + "-brotli";
        const r = { label, base, profile: { name: pname, latencyMs: prof.latency, downloadKbps: prof.downloadKbps } };
        try {
          const ctx = await newContext(browser, { viewport, mobile: viewport.mobile, scheme: "light" }); await ctx.addInitScript(INIT_SCRIPT);
          const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send("Network.enable");
          await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: prof.latency, downloadThroughput: (prof.downloadKbps * 1000) / 8, uploadThroughput: (prof.uploadKbps * 1000) / 8, connectionType: prof.connectionType });
          const tr = track(page, base, null);
          r.marks = await measurePageLoad(page, { url: base + "/", timeout: { fcp: 90000, card: 90000, map: 120000, load: 60000 } });
          await sleep(2000);
          r.network = summarizeNetwork(tr.responses, tr.failed);
          if (ENABLE_3D) { r.threeD = await activate3D(page, tr, 90000); }
          await ctx.close();
        } catch (e) { r.error = String(e.message ?? e).slice(0, 300); }
        out.brotli.push(r);
        console.error("[brotli] " + label + " fatto" + (r.error ? " ERRORE " + r.error : ""));
      }
    }
  } finally { await srv.close(); }
}

/* ------------------------------------------------------------------ */
/* M A I N                                                             */
/* ------------------------------------------------------------------ */
const report = MERGE && existsSync(OUT_FILE) ? JSON.parse(readFileSync(OUT_FILE, "utf8")) : {};
report.meta = { ...(report.meta || {}), generatedAt: new Date().toISOString(), host: hostname(), node: process.version, platform: platform() + " " + release(), cpus: cpus().length, cpuModel: cpus()[0]?.model, totalMemGB: round(totalmem() / 1073741824, 1), base: BASE, sections: SECTIONS, playwright: JSON.parse(readFileSync(join(ROOT, "node_modules/playwright/package.json"), "utf8")).version, note: "Chromium headless (SwiftShader); rete reale per tessere openfreemap; 8787 = server Node locale senza compressione; tempi in ms da navigazione salvo diversa indicazione." };
let browser = null; const aux = {};
try {
  if (SECTIONS.includes("weights")) { report.weights = collectWeights(); console.error("[weights] fatto"); }
  const needsBrowser = SECTIONS.some((s) => ["load", "throttle", "3d", "pwa", "api", "brotli"].includes(s));
  if (needsBrowser) {
    browser = await chromium.launch({ args: ["--enable-precise-memory-info", "--disable-dev-shm-usage"] });
    report.meta.browser = await browser.version();
  }
  let activeBase = BASE;
  if (needsBrowser) { let baseUp = false; try { const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 2000); const r = await fetch(BASE + "/", { signal: ctl.signal }); clearTimeout(timer); baseUp = r.ok; } catch {}
    if (!baseUp) { aux.baseServer = await startApiServer(); activeBase = aux.baseServer.base; report.meta.baseForLoad = activeBase; report.meta.baseFallbackNote = "8787 non raggiungibile durante l'audit: misure su server di audit con lo stesso codice (server/index.ts) e dist/"; console.error("[base] 8787 non raggiungibile: uso " + activeBase); } }
  if (SECTIONS.includes("load")) { if (!needsBrowser) throw new Error("load richiede browser"); await runLoad(browser, report, activeBase); }
  if (SECTIONS.includes("throttle")) { if (!needsBrowser) throw new Error("throttle richiede browser"); await runThrottle(browser, report, { base: activeBase }); }
  if (SECTIONS.includes("3d")) { if (!needsBrowser) throw new Error("3d richiede browser"); await run3D(browser, report, activeBase); }
  if (SECTIONS.includes("api") || SECTIONS.includes("pwa")) {
    // server API di audit: solo per api e per il budget richieste (pwa non ne ha bisogno)
    if (SECTIONS.includes("api")) { if (!aux.api) aux.api = aux.baseServer ?? await startApiServer(); report.meta.apiBase = aux.api.base; }
  }
  if (SECTIONS.includes("api")) { await runApi(browser, report, aux.api.base); }
  if (SECTIONS.includes("pwa")) {
    const uPort = await pickPort(); aux.update = await startStaticServer(uPort, {}); aux.update.base = "http://127.0.0.1:" + uPort;
    await runPwa(browser, report, aux, activeBase);
  }
  if (SECTIONS.includes("brotli")) { await runBrotli(browser, report); }
} catch (e) {
  report.fatalError = String(e && e.stack ? e.stack : e).slice(0, 1500);
  console.error("[fatal] " + report.fatalError);
} finally {
  if (browser) await browser.close().catch(() => {});
  if (aux.api) aux.api.close();
  if (aux.baseServer && aux.baseServer !== aux.api) aux.baseServer.close();
  if (aux.update) await aux.update.close().catch(() => {});
  report.meta.finishedAt = new Date().toISOString();
  writeFileSync(OUT_FILE, JSON.stringify(report, null, 1));
  console.error("[report] " + OUT_FILE);
}
