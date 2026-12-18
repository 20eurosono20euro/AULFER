import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { timingSafeEqual } from "node:crypto";
import {
  countRecentReports,
  db,
  hashDevice,
  hashIp,
  insertReport,
  listReports,
  ratingSummary,
  setReportStatus,
  upsertRating,
  type ReportStatus,
} from "./db.ts";

const PORT = Number(process.env.PORT ?? 8787);
const STATIC_DIR = resolve(process.env.STATIC_DIR ?? "dist");
const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? "";
const MAX_BODY = 8 * 1024;
const SESSION_COOKIE = "fsm_admin";

interface VenueRow {
  id: string;
  name: string;
}

const venues = JSON.parse(readFileSync(new URL("../data/venues.json", import.meta.url), "utf8")) as {
  venues: VenueRow[];
};
const venueIds = new Set(venues.venues.map((venue) => venue.id));
const venueNames = new Map(venues.venues.map((venue) => [venue.id, venue.name]));

const hits = new Map<string, number[]>();

function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  return false;
}

function clientIp(req: IncomingMessage): string {
  const forwarded = req.headers["x-forwarded-for"];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const first = raw ? raw.split(",")[0]?.trim() : "";
  return first || req.socket.remoteAddress || "sconosciuto";
}

/** Azzera il bucket di rate limit per una chiave (usato dopo un login admin valido). */
function resetRateLimit(key: string): void {
  hits.delete(key);
}

function json(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    // Come su Cloudflare: header di sicurezza anche sulle risposte API.
    "referrer-policy": "strict-origin-when-cross-origin",
    "x-frame-options": "DENY",
    "permissions-policy": "geolocation=(), camera=(), microphone=()",
    "strict-transport-security": "max-age=31536000",
    "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
    "content-length": Buffer.byteLength(body),
  });
  res.end(body);
}

function fail(res: ServerResponse, status: number, error: string): void {
  json(res, status, { error });
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolvePromise, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error("too-large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (chunks.length === 0) {
        resolvePromise({});
        return;
      }
      try {
        const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          reject(new Error("bad-json"));
          return;
        }
        resolvePromise(parsed as Record<string, unknown>);
      } catch {
        reject(new Error("bad-json"));
      }
    });
    req.on("error", () => reject(new Error("bad-request")));
  });
}

function deviceFrom(req: IncomingMessage): string {
  const header = req.headers["x-device-id"];
  const value = Array.isArray(header) ? header[0] : header;
  if (!value || typeof value !== "string") return "";
  const clean = value.trim();
  if (clean.length < 8 || clean.length > 100 || !/^[A-Za-z0-9._:-]+$/.test(clean)) return "";
  return clean;
}

function adminOk(req: IncomingMessage): boolean {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ") || ADMIN_TOKEN.length < 24) return false;
  const given = Buffer.from(header.slice(7));
  const expected = Buffer.from(ADMIN_TOKEN);
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

function num(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

async function api(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = req.method ?? "GET";

  if (path === "/api/health") {
    json(res, 200, { ok: true, time: new Date().toISOString() });
    return true;
  }

  const ratingMatch = /^\/api\/ratings\/([^/]+)$/.exec(path);
  if (ratingMatch) {
    if (method !== "GET") return fail(res, 405, "Metodo non consentito."), true;
    const venueId = decodeURIComponent(ratingMatch[1] ?? "");
    if (!venueIds.has(venueId)) return fail(res, 404, "Sede non riconosciuta."), true;
    const device = deviceFrom(req);
    if (!device) return fail(res, 400, "Dispositivo non riconosciuto."), true;
    json(res, 200, ratingSummary(venueId, hashDevice(device)));
    return true;
  }

  if (path === "/api/ratings") {
    if (method !== "POST") return fail(res, 405, "Metodo non consentito."), true;
    const device = deviceFrom(req);
    if (!device) return fail(res, 400, "Dispositivo non riconosciuto."), true;
    const tokenHash = hashDevice(device);
    if (rateLimited("rating:" + tokenHash, 40, 60 * 60 * 1000)) {
      return fail(res, 429, "Troppe valutazioni in poco tempo. Riprova più tardi."), true;
    }
    const body = await readJson(req).catch(() => null);
    const venueId = typeof body?.venueId === "string" ? body.venueId : "";
    const score = num(body?.score);
    if (!venueIds.has(venueId)) return fail(res, 400, "Sede non riconosciuta."), true;
    if (score === null || score < 0 || score > 10) return fail(res, 400, "Il voto deve essere compreso tra 0 e 10."), true;
    const rounded = Math.round(score * 2) / 2;
    json(res, 200, upsertRating(venueId, tokenHash, rounded));
    return true;
  }

  if (path === "/api/reports") {
    if (method !== "POST") return fail(res, 405, "Metodo non consentito."), true;
    const device = deviceFrom(req);
    if (!device) return fail(res, 400, "Dispositivo non riconosciuto."), true;
    const ipHash = hashIp(clientIp(req));
    if (countRecentReports(ipHash, 60) >= 6 || rateLimited("report:" + ipHash, 6, 60 * 60 * 1000)) {
      return fail(res, 429, "Hai inviato molte segnalazioni. Riprova più tardi."), true;
    }
    const body = await readJson(req).catch(() => null);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const contact = typeof body?.contact === "string" ? body.contact.trim() : "";
    const venueId = typeof body?.venueId === "string" && venueIds.has(body.venueId) ? body.venueId : null;
    if (message.length < 10) return fail(res, 400, "La segnalazione è troppo breve (almeno 10 caratteri)."), true;
    if (message.length > 1200) return fail(res, 400, "La segnalazione è troppo lunga (massimo 1200 caratteri)."), true;
    if (contact.length > 200) return fail(res, 400, "Il contatto è troppo lungo (massimo 200 caratteri)."), true;
    const id = insertReport({
      venueId,
      venueName: venueId ? venueNames.get(venueId) ?? null : null,
      message,
      contact: contact || null,
      deviceHash: hashDevice(device),
      ipHash,
    });
    json(res, 200, { ok: true, message: "Segnalazione ricevuta (#" + id + "). Grazie per l'aiuto." });
    return true;
  }

  if (path === "/api/admin/session") {
    if (method !== "POST") return fail(res, 405, "Metodo non consentito."), true;
    if (!ADMIN_TOKEN) return fail(res, 503, "Amministrazione non configurata."), true;
    if (rateLimited("admin:" + clientIp(req), 10, 15 * 60 * 1000)) {
      return fail(res, 429, "Troppi tentativi. Attendi qualche minuto."), true;
    }
    if (!adminOk(req)) return fail(res, 401, "Codice di accesso non valido."), true;
    resetRateLimit("admin:" + clientIp(req));
    db.prepare("INSERT INTO registro_admin (azione, dettaglio, creato_il) VALUES (?, ?, ?)").run(
      "accesso",
      "sessione amministratore",
      new Date().toISOString(),
    );
    res.setHeader("set-cookie", SESSION_COOKIE + "=1; Path=/; HttpOnly; SameSite=Strict; Max-Age=3600");
    json(res, 200, { ok: true });
    return true;
  }

  if (path === "/api/admin/reports") {
    if (method !== "GET") return fail(res, 405, "Metodo non consentito."), true;
    if (!adminOk(req)) {
      if (rateLimited("admin:" + clientIp(req), 10, 15 * 60 * 1000)) return fail(res, 429, "Troppi tentativi. Attendi qualche minuto."), true;
      return fail(res, 401, "Sessione amministratore non valida."), true;
    }
    const status = url.searchParams.get("status");
    const filter: ReportStatus | undefined = status === "pending" || status === "accepted" || status === "rejected" ? status : undefined;
    json(res, 200, { items: listReports(filter) });
    return true;
  }

  const moderate = /^\/api\/admin\/reports\/(\d+)$/.exec(path);
  if (moderate) {
    if (method !== "POST") return fail(res, 405, "Metodo non consentito."), true;
    if (!adminOk(req)) {
      if (rateLimited("admin:" + clientIp(req), 10, 15 * 60 * 1000)) return fail(res, 429, "Troppi tentativi. Attendi qualche minuto."), true;
      return fail(res, 401, "Sessione amministratore non valida."), true;
    }
    const body = await readJson(req).catch(() => null);
    const status = body?.status;
    if (status !== "accepted" && status !== "rejected" && status !== "pending") {
      return fail(res, 400, "Stato non valido."), true;
    }
    const ok = setReportStatus(Number(moderate[1]), status);
    if (!ok) return fail(res, 404, "Segnalazione non trovata."), true;
    json(res, 200, { ok: true });
    return true;
  }

  if (path.startsWith("/api/")) {
    fail(res, 404, "Endpoint non trovato.");
    return true;
  }
  return false;
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

const CSP = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tiles.openfreemap.org",
  "font-src 'self' data: https://tiles.openfreemap.org",
  "connect-src 'self' https://tiles.openfreemap.org https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

function sendFile(req: IncomingMessage, res: ServerResponse, filePath: string, status = 200): void {
  const type = MIME[extname(filePath).toLowerCase()] ?? "application/octet-stream";
  const size = statSync(filePath).size;
  const headers: Record<string, string> = {
    "content-type": type,
    "content-length": String(size),
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  };
  if (filePath.endsWith(".html")) {
    headers["cache-control"] = "no-cache";
    headers["content-security-policy"] = CSP;
    headers["x-frame-options"] = "DENY";
  } else if (filePath.includes(sep + "assets" + sep)) {
    headers["cache-control"] = "public, max-age=31536000, immutable";
  } else if (filePath.includes(sep + "photos" + sep) || filePath.includes(sep + "icons" + sep)) {
    headers["cache-control"] = "public, max-age=2592000";
  } else {
    headers["cache-control"] = "public, max-age=3600";
  }
  res.writeHead(status, headers);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
}

const server = createServer((req, res) => {
  void (async () => {
    const started = Date.now();
    const url = new URL(req.url ?? "/", "http://" + (req.headers.host ?? "localhost"));
    try {
      if (url.pathname.startsWith("/api/")) {
        const handled = await api(req, res, url);
        if (!handled) fail(res, 404, "Endpoint non trovato.");
        return;
      }
      if (req.method !== "GET" && req.method !== "HEAD") {
        fail(res, 405, "Metodo non consentito.");
        return;
      }
      let pathname: string;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        fail(res, 400, "Percorso non valido.");
        return;
      }
      if (pathname.includes("\0")) {
        fail(res, 400, "Percorso non valido.");
        return;
      }
      const requested = normalize(join(STATIC_DIR, pathname));
      if (!requested.startsWith(STATIC_DIR + sep) && requested !== STATIC_DIR) {
        fail(res, 403, "Accesso negato.");
        return;
      }
      if (existsSync(requested) && statSync(requested).isFile()) {
        sendFile(req, res, requested);
        return;
      }
      if (!extname(pathname)) {
        const fallback = join(STATIC_DIR, "index.html");
        if (existsSync(fallback)) {
          sendFile(req, res, fallback);
          return;
        }
      }
      fail(res, 404, "Risorsa non trovata.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const status = message === "too-large" || message === "bad-json" ? 400 : 500;
      if (status === 500) console.error("[api]", error);
      if (!res.headersSent) fail(res, status, status === 400 ? "Richiesta non valida." : "Errore interno del servizio.");
      else res.end();
    } finally {
      if (process.env.LOG_REQUESTS === "1") {
        console.log(req.method, url.pathname, res.statusCode, Date.now() - started + "ms");
      }
    }
  })();
});

server.listen(PORT, () => {
  console.log("Ferrara Study Map — API su http://127.0.0.1:" + PORT);
  console.log("Cartella statica: " + STATIC_DIR + (existsSync(STATIC_DIR) ? "" : " (assente: solo API)"));
  if (!ADMIN_TOKEN) console.warn("ADMIN_TOKEN non impostato: moderazione disabilitata.");
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
