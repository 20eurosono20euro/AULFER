/**
 * API Ferrara Study Map su Cloudflare Pages Functions + D1.
 *
 * Stesso contratto del server Node locale (server/index.ts), pensato per il
 * runtime serverless:
 *  - niente node:sqlite / node:fs: i dati stanno su D1 (binding DB);
 *  - rate limit condiviso su tabella rate_events (finestra scorrevole);
 *  - retention 180 giorni sulle segnalazioni e 24 ore sugli eventi di rate limit;
 *    il contatto facoltativo viene cancellato quando la segnalazione viene moderata;
 *  - Turnstile sul POST /api/reports quando TURNSTILE_SECRET_KEY è configurata
 *    (verifica server-side su siteverify; se assente, come in locale, si salta);
 *  - errori sempre JSON { error: "..." } in italiano, body massimo 8 KiB.
 *
 * Tipi D1 minimali dichiarati qui: il progetto non dipende da @cloudflare/workers-types
 * e il file resta verificabile con tsc (vedi tsconfig.json, include "functions").
 */

import venuesData from "../../data/venues.json";

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta?: { last_row_id?: number; changes?: number } }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Env {
  DB: D1Database;
  ADMIN_TOKEN?: string;
  TURNSTILE_SECRET_KEY?: string;
}

type ReportStatus = "pending" | "accepted" | "rejected";

interface ReportRow {
  id: number;
  venueId: string | null;
  venueName: string | null;
  message: string;
  contact: string | null;
  createdAt: string;
  status: ReportStatus;
}

const SESSION_COOKIE = "fsm_admin";
const MAX_BODY = 8 * 1024;
const RETENTION_DAYS = 180;
const RATE_EVENTS_HOURS = 24;
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const venueRows = (venuesData as { venues: Array<{ id: string; name: string }> }).venues;
const venueIds = new Set(venueRows.map((venue) => venue.id));
const venueNames = new Map(venueRows.map((venue) => [venue.id, venue.name]));

// ---------- risposte ----------

function jsonResponse(status: number, payload: unknown, extra: Record<string, string> = {}): Response {
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    // _headers di Pages non si applica alle Functions: gli header di sicurezza
    // viaggiano anche sulle risposte API.
    "referrer-policy": "strict-origin-when-cross-origin",
    "x-frame-options": "DENY",
    "permissions-policy": "geolocation=(), camera=(), microphone=()",
    "strict-transport-security": "max-age=31536000",
    "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
    ...extra,
  };
  return new Response(JSON.stringify(payload), { status, headers });
}

function fail(status: number, error: string): Response {
  return jsonResponse(status, { error });
}

// ---------- input ----------

function deviceFrom(request: Request): string {
  const value = request.headers.get("x-device-id");
  if (!value) return "";
  const clean = value.trim();
  if (clean.length < 8 || clean.length > 100 || !/^[A-Za-z0-9._:-]+$/.test(clean)) return "";
  return clean;
}

function clientIp(request: Request): string {
  // In produzione Cloudflare imposta cf-connecting-ip con l'IP reale del client
  // (non falsificabile dall'esterno). In locale (wrangler pages dev) quel header
  // vale 127.0.0.1/::1: si usa allora x-forwarded-for, cosi i test possono
  // simulare IP diversi senza indebolire la produzione.
  const cf = request.headers.get("cf-connecting-ip")?.trim() ?? "";
  if (cf && !/^(127\.0\.0\.1|::1|localhost)$/.test(cf)) return cf;
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded ? forwarded.split(",")[0]?.trim() ?? "" : "";
  return first || cf || "sconosciuto";
}

async function readJson(request: Request): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false }> {
  // Limite di 8 KiB applicato mentre si legge il corpo (non dopo averlo letto
  // tutto): un Content-Length eccessivo viene rifiutato subito, altrimenti si
  // accumulano i chunk e si annulla lo stream appena si supera la soglia.
  const declared = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > MAX_BODY) return { ok: false };
  let bytes: Uint8Array;
  try {
    if (request.body) {
      const reader = request.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > MAX_BODY) {
          try { await reader.cancel(); } catch { /* stream gia chiuso */ }
          return { ok: false };
        }
        chunks.push(value);
      }
      bytes = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
    } else {
      bytes = new TextEncoder().encode(await request.text());
      if (bytes.byteLength > MAX_BODY) return { ok: false };
    }
  } catch {
    return { ok: false };
  }
  if (bytes.byteLength === 0) return { ok: true, body: {} };
  const text = new TextDecoder().decode(bytes);
  if (!text.trim()) return { ok: true, body: {} };
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ok: false };
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false };
  }
}

function num(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

// ---------- hash e confronto ----------

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return toHex(digest);
}

function randomHex(bytes: number): string {
  const values = new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return Array.from(values)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/** Confronto a tempo costante tra due stringhe (usato per l'hash del token admin). */
function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return diff === 0;
}

async function adminOk(request: Request, token: string): Promise<boolean> {
  if (token.length < 24) return false;
  const header = request.headers.get("authorization");
  if (!header || !header.startsWith("Bearer ")) return false;
  const given = header.slice(7);
  // Si confrontano gli hash: stessa lunghezza e nessun early-exit sul segreto.
  const [givenHash, expectedHash] = await Promise.all([sha256Hex(given), sha256Hex(token)]);
  return constantTimeEqual(givenHash, expectedHash);
}

// ---------- salt e hash di dispositivo/IP ----------

async function deviceSalt(db: D1Database): Promise<string> {
  const existing = await db.prepare("SELECT valore FROM impostazioni WHERE chiave = ?").bind("device_salt").first<{ valore: string }>();
  if (existing?.valore) return existing.valore;
  const created = randomHex(32);
  // INSERT OR IGNORE: se due richieste creano il salt insieme, vince la prima.
  await db.prepare("INSERT OR IGNORE INTO impostazioni (chiave, valore) VALUES (?, ?)").bind("device_salt", created).run();
  const row = await db.prepare("SELECT valore FROM impostazioni WHERE chiave = ?").bind("device_salt").first<{ valore: string }>();
  return row?.valore ?? created;
}

async function hashes(db: D1Database, deviceId: string, ip: string): Promise<{ deviceHash: string; ipHash: string }> {
  const salt = await deviceSalt(db);
  const [deviceHash, ipHash] = await Promise.all([sha256Hex(deviceId + ":" + salt), sha256Hex(ip + ":ip:" + salt)]);
  return { deviceHash, ipHash };
}

/** Hash dell IP con lo stesso sale degli altri hash: nessun IP in chiaro su D1. */
async function ipHashFor(db: D1Database, ip: string): Promise<string> {
  const salt = await deviceSalt(db);
  return sha256Hex(ip + ":ip:" + salt);
}

// ---------- rate limit distribuito ----------

async function rateLimited(db: D1Database, key: string, max: number, windowMs: number, now: number): Promise<boolean> {
  const since = new Date(now - windowMs).toISOString();
  // Conteggio e inserimento avvengono nella stessa istruzione SQL: due richieste
  // concorrenti non possono superare il limite (D1 serializza le scritture).
  // meta.changes = 1 se l evento e stato registrato, 0 se il limite e raggiunto.
  const result = await db
    .prepare(
      "INSERT INTO rate_events (chiave, creato_il) SELECT ?, ? WHERE (SELECT COUNT(*) FROM rate_events WHERE chiave = ? AND creato_il >= ?) < ?",
    )
    .bind(key, new Date(now).toISOString(), key, since, max)
    .run();
  return Number(result.meta?.changes ?? 0) === 0;
}

// ---------- retention ----------

/** Rimuove segnalazioni e log oltre 180 giorni e eventi di rate limit oltre 24 ore. */
async function prune(db: D1Database, now: number): Promise<void> {
  const retentionCutoff = new Date(now - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const rateCutoff = new Date(now - RATE_EVENTS_HOURS * 60 * 60 * 1000).toISOString();
  try {
    await db.prepare("DELETE FROM segnalazioni WHERE creato_il < ?").bind(retentionCutoff).run();
    await db.prepare("DELETE FROM registro_admin WHERE creato_il < ?").bind(retentionCutoff).run();
    await db.prepare("DELETE FROM rate_events WHERE creato_il < ?").bind(rateCutoff).run();
  } catch {
    /* la pulizia non deve mai impedire la lettura/scrittura principale */
  }
}

// ---------- Turnstile ----------

async function verifyTurnstile(secret: string, token: string, ip: string): Promise<"ok" | "fail" | "unavailable"> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token);
    if (ip && ip !== "sconosciuto") form.set("remoteip", ip);
    const response = await fetch(TURNSTILE_VERIFY_URL, { method: "POST", body: form, signal: controller.signal });
    if (!response.ok) return "unavailable";
    const verdict = (await response.json()) as { success?: boolean };
    return verdict.success ? "ok" : "fail";
  } catch {
    return "unavailable";
  } finally {
    clearTimeout(timer);
  }
}

// ---------- dati ----------

async function ratingSummary(db: D1Database, venueId: string, deviceHash: string) {
  const row = await db
    .prepare("SELECT AVG(voto) AS media, COUNT(*) AS totale, MAX(aggiornato_il) AS ultimo FROM valutazioni WHERE venue_id = ?")
    .bind(venueId)
    .first<{ media: number | null; totale: number; ultimo: string | null }>();
  const mine = await db
    .prepare("SELECT voto FROM valutazioni WHERE venue_id = ? AND device_hash = ?")
    .bind(venueId, deviceHash)
    .first<{ voto: number }>();
  const media = row?.media ?? null;
  return {
    venueId,
    average: media === null ? null : Math.round(media * 10) / 10,
    count: row?.totale ?? 0,
    mine: mine ? mine.voto : null,
    updatedAt: row?.ultimo ?? null,
  };
}

async function upsertRating(db: D1Database, venueId: string, deviceHash: string, score: number) {
  const stamp = new Date().toISOString();
  await db
    .prepare(
      "INSERT INTO valutazioni (venue_id, device_hash, voto, creato_il, aggiornato_il) VALUES (?, ?, ?, ?, ?) " +
        "ON CONFLICT(venue_id, device_hash) DO UPDATE SET voto = excluded.voto, aggiornato_il = excluded.aggiornato_il",
    )
    .bind(venueId, deviceHash, score, stamp, stamp)
    .run();
  return ratingSummary(db, venueId, deviceHash);
}

interface ReportDbRow {
  id: number;
  venue_id: string | null;
  venue_name: string | null;
  messaggio: string;
  contatto: string | null;
  creato_il: string;
  stato: ReportStatus;
}

async function listReports(db: D1Database, status?: ReportStatus): Promise<ReportRow[]> {
  const query = status
    ? "SELECT * FROM segnalazioni WHERE stato = ? ORDER BY creato_il DESC LIMIT 300"
    : "SELECT * FROM segnalazioni ORDER BY creato_il DESC LIMIT 300";
  const statement = status ? db.prepare(query).bind(status) : db.prepare(query);
  const { results } = await statement.all<ReportDbRow>();
  return (results ?? []).map((row) => ({
    id: Number(row.id),
    venueId: row.venue_id ?? null,
    venueName: row.venue_name ?? null,
    message: String(row.messaggio),
    contact: row.contatto ?? null,
    createdAt: String(row.creato_il),
    status: row.stato,
  }));
}

// ---------- handler ----------

export async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();
  const db = env.DB;
  const adminToken = env.ADMIN_TOKEN ?? "";
  const turnstileSecret = env.TURNSTILE_SECRET_KEY ?? "";
  const now = Date.now();

  if (!db) return fail(503, "Servizio non configurato.");

  if (path === "/api/health") {
    return jsonResponse(200, { ok: true, time: new Date().toISOString() });
  }

  // ---- voti ----
  const ratingMatch = /^\/api\/ratings\/([^/]+)$/.exec(path);
  if (ratingMatch) {
    if (method !== "GET") return fail(405, "Metodo non consentito.");
    let venueId: string;
    try {
      venueId = decodeURIComponent(ratingMatch[1] ?? "");
    } catch {
      return fail(400, "Sede non riconosciuta.");
    }
    if (!venueIds.has(venueId)) return fail(404, "Sede non riconosciuta.");
    const device = deviceFrom(request);
    if (!device) return fail(400, "Dispositivo non riconosciuto.");
    const { deviceHash } = await hashes(db, device, clientIp(request));
    return jsonResponse(200, await ratingSummary(db, venueId, deviceHash));
  }

  if (path === "/api/ratings") {
    if (method !== "POST") return fail(405, "Metodo non consentito.");
    const device = deviceFrom(request);
    if (!device) return fail(400, "Dispositivo non riconosciuto.");
    await prune(db, now);
    const { deviceHash, ipHash } = await hashes(db, device, clientIp(request));
    // Limite per dispositivo (40/ora) e, in aggiunta, per rete (60/ora): il solo
    // x-device-id e scelto dal client, quindi il tetto per IP riduce il far
    // crescere artificialmente i voti da un unico indirizzo.
    if (await rateLimited(db, "rating:" + deviceHash, 40, 60 * 60 * 1000, now)) {
      return fail(429, "Troppe valutazioni in poco tempo. Riprova più tardi.");
    }
    if (await rateLimited(db, "rating-ip:" + ipHash, 60, 60 * 60 * 1000, now)) {
      return fail(429, "Troppe valutazioni da questa rete. Riprova più tardi.");
    }
    const parsed = await readJson(request);
    if (!parsed.ok) return fail(400, "Richiesta non valida.");
    const body = parsed.body;
    const venueId = typeof body.venueId === "string" ? body.venueId : "";
    const score = num(body.score);
    if (!venueIds.has(venueId)) return fail(400, "Sede non riconosciuta.");
    if (score === null || score < 0 || score > 10) return fail(400, "Il voto deve essere compreso tra 0 e 10.");
    const rounded = Math.round(score * 2) / 2;
    return jsonResponse(200, await upsertRating(db, venueId, deviceHash, rounded));
  }

  // ---- segnalazioni ----
  if (path === "/api/reports") {
    if (method !== "POST") return fail(405, "Metodo non consentito.");
    const device = deviceFrom(request);
    if (!device) return fail(400, "Dispositivo non riconosciuto.");
    const ip = clientIp(request);
    const parsed = await readJson(request);
    if (!parsed.ok) return fail(400, "Richiesta non valida.");
    const body = parsed.body;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const contact = typeof body.contact === "string" ? body.contact.trim() : "";
    const venueId = typeof body.venueId === "string" && venueIds.has(body.venueId) ? body.venueId : null;
    if (message.length < 10) return fail(400, "La segnalazione è troppo breve (almeno 10 caratteri).");
    if (message.length > 1200) return fail(400, "La segnalazione è troppo lunga (massimo 1200 caratteri).");
    if (contact.length > 200) return fail(400, "Il contatto è troppo lungo (massimo 200 caratteri).");

    // Turnstile: attivo solo se la secret è configurata (in produzione).
    if (turnstileSecret) {
      const token = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
      if (!token) return fail(400, "Completa la verifica anti-spam e riprova.");
      const verdict = await verifyTurnstile(turnstileSecret, token, ip);
      if (verdict === "fail") return fail(400, "Verifica anti-spam non superata. Riprova.");
      if (verdict === "unavailable") return fail(503, "Verifica anti-spam non disponibile. Riprova tra poco.");
    }

    // Limite di frequenza solo DOPO validazione e anti-spam: una richiesta
    // malformata o senza token non consuma la quota oraria (6/ora per IP).
    const { deviceHash, ipHash } = await hashes(db, device, ip);
    if (await rateLimited(db, "report:" + ipHash, 6, 60 * 60 * 1000, now)) {
      return fail(429, "Hai inviato molte segnalazioni. Riprova più tardi.");
    }

    await prune(db, now);
    const result = await db
      .prepare(
        "INSERT INTO segnalazioni (venue_id, venue_name, messaggio, contatto, device_hash, ip_hash, creato_il) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(venueId, venueId ? venueNames.get(venueId) ?? null : null, message, contact || null, deviceHash, ipHash, new Date(now).toISOString())
      .run();
    const id = Number(result.meta?.last_row_id ?? 0);
    return jsonResponse(200, { ok: true, message: "Segnalazione ricevuta (#" + id + "). Grazie per l'aiuto." });
  }

  // ---- amministrazione ----
  if (path === "/api/admin/session") {
    if (method !== "POST") return fail(405, "Metodo non consentito.");
    if (!adminToken) return fail(503, "Amministrazione non configurata.");
    // Anche i tentativi di accesso admin sono registrati solo come hash dell IP
    // (mai l IP in chiaro) e la pulizia gira anche qui, cosi le righe vecchie
    // non restano se non arrivano altre richieste.
    await prune(db, now);
    const adminKey = "admin:" + (await ipHashFor(db, clientIp(request)));
    if (await rateLimited(db, adminKey, 10, 15 * 60 * 1000, now)) {
      return fail(429, "Troppi tentativi. Attendi qualche minuto.");
    }
    if (!(await adminOk(request, adminToken))) return fail(401, "Codice di accesso non valido.");
    // Accesso valido: azzera il bucket dei tentativi falliti di questo IP, cosi
    // 10 login legittimi (o un errore) non bloccano un NAT condiviso.
    await db.prepare("DELETE FROM rate_events WHERE chiave = ?").bind(adminKey).run();
    await db
      .prepare("INSERT INTO registro_admin (azione, dettaglio, creato_il) VALUES (?, ?, ?)")
      .bind("accesso", "sessione amministratore", new Date(now).toISOString())
      .run();
    const secure = url.protocol === "https:" ? "; Secure" : "";
    const cookie = SESSION_COOKIE + "=1; Path=/; HttpOnly; SameSite=Strict; Max-Age=3600" + secure;
    return jsonResponse(200, { ok: true }, { "set-cookie": cookie });
  }

  if (path === "/api/admin/reports") {
    if (method !== "GET") return fail(405, "Metodo non consentito.");
    // Il limite dei 10 tentativi/15 min vale su TUTTE le rotte admin (prima
    // solo su /session: si poteva tentare il token via GET senza 429).
    if (!(await adminOk(request, adminToken))) {
      const key = "admin:" + (await ipHashFor(db, clientIp(request)));
      if (await rateLimited(db, key, 10, 15 * 60 * 1000, now)) return fail(429, "Troppi tentativi. Attendi qualche minuto.");
      return fail(401, "Sessione amministratore non valida.");
    }
    await prune(db, now);
    const status = url.searchParams.get("status");
    const filter: ReportStatus | undefined = status === "pending" || status === "accepted" || status === "rejected" ? status : undefined;
    return jsonResponse(200, { items: await listReports(db, filter) });
  }

  const moderate = /^\/api\/admin\/reports\/(\d+)$/.exec(path);
  if (moderate) {
    if (method !== "POST") return fail(405, "Metodo non consentito.");
    if (!(await adminOk(request, adminToken))) {
      const key = "admin:" + (await ipHashFor(db, clientIp(request)));
      if (await rateLimited(db, key, 10, 15 * 60 * 1000, now)) return fail(429, "Troppi tentativi. Attendi qualche minuto.");
      return fail(401, "Sessione amministratore non valida.");
    }
    const parsed = await readJson(request);
    if (!parsed.ok) return fail(400, "Richiesta non valida.");
    const status = parsed.body.status;
    if (status !== "accepted" && status !== "rejected" && status !== "pending") return fail(400, "Stato non valido.");
    const id = Number(moderate[1]);
    const result = await db.prepare("UPDATE segnalazioni SET stato = ? WHERE id = ?").bind(status, id).run();
    if (Number(result.meta?.changes ?? 0) === 0) return fail(404, "Segnalazione non trovata.");
    // Privacy: il contatto facoltativo serve solo per il seguito della segnalazione
    // e viene cancellato appena la segnalazione viene chiusa (accepted/rejected).
    if (status !== "pending") {
      await db.prepare("UPDATE segnalazioni SET contatto = NULL WHERE id = ?").bind(id).run();
    }
    await db
      .prepare("INSERT INTO registro_admin (azione, dettaglio, creato_il) VALUES (?, ?, ?)")
      .bind("moderazione", "segnalazione " + id + " -> " + status, new Date(now).toISOString())
      .run();
    return jsonResponse(200, { ok: true });
  }

  if (path.startsWith("/api/")) return fail(404, "Endpoint non trovato.");
  return fail(404, "Endpoint non trovato.");
}
