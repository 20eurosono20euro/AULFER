import { createHash, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type ReportStatus = "pending" | "accepted" | "rejected";

export interface ReportRow {
  id: number;
  venueId: string | null;
  venueName: string | null;
  message: string;
  contact: string | null;
  createdAt: string;
  status: ReportStatus;
}

const DATA_DIR = process.env.DATA_DIR ?? join(process.cwd(), "data", "app");
const DB_PATH = process.env.DB_PATH ?? join(DATA_DIR, "app.db");

mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS impostazioni (
    chiave TEXT PRIMARY KEY,
    valore TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS valutazioni (
    venue_id TEXT NOT NULL,
    device_hash TEXT NOT NULL,
    voto REAL NOT NULL CHECK (voto >= 0 AND voto <= 10),
    creato_il TEXT NOT NULL,
    aggiornato_il TEXT NOT NULL,
    PRIMARY KEY (venue_id, device_hash)
  );
  CREATE TABLE IF NOT EXISTS segnalazioni (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id TEXT,
    venue_name TEXT,
    messaggio TEXT NOT NULL,
    contatto TEXT,
    device_hash TEXT NOT NULL,
    ip_hash TEXT NOT NULL,
    creato_il TEXT NOT NULL,
    stato TEXT NOT NULL DEFAULT 'pending' CHECK (stato IN ('pending','accepted','rejected'))
  );
  CREATE INDEX IF NOT EXISTS idx_segnalazioni_stato ON segnalazioni (stato, creato_il DESC);
  CREATE TABLE IF NOT EXISTS registro_admin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    azione TEXT NOT NULL,
    dettaglio TEXT NOT NULL,
    creato_il TEXT NOT NULL
  );
`);

function setting(key: string): string | null {
  const row = db.prepare("SELECT valore FROM impostazioni WHERE chiave = ?").get(key) as { valore: string } | undefined;
  return row ? row.valore : null;
}

function saveSetting(key: string, value: string): void {
  db.prepare("INSERT INTO impostazioni (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore").run(key, value);
}

const salt = (() => {
  const existing = setting("device_salt");
  if (existing) return existing;
  const created = randomBytes(32).toString("hex");
  saveSetting("device_salt", created);
  return created;
})();

export function hashDevice(deviceId: string): string {
  return createHash("sha256").update(deviceId + ":" + salt).digest("hex");
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(ip + ":ip:" + salt).digest("hex");
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function ratingSummary(venueId: string, deviceHash: string) {
  const row = db
    .prepare("SELECT AVG(voto) AS media, COUNT(*) AS totale, MAX(aggiornato_il) AS ultimo FROM valutazioni WHERE venue_id = ?")
    .get(venueId) as { media: number | null; totale: number; ultimo: string | null };
  const mine = db
    .prepare("SELECT voto FROM valutazioni WHERE venue_id = ? AND device_hash = ?")
    .get(venueId, deviceHash) as { voto: number } | undefined;
  return {
    venueId,
    average: row.media === null ? null : Math.round(row.media * 10) / 10,
    count: row.totale,
    mine: mine ? mine.voto : null,
    updatedAt: row.ultimo,
  };
}

export function upsertRating(venueId: string, deviceHash: string, score: number) {
  const stamp = nowIso();
  db.prepare(
    `INSERT INTO valutazioni (venue_id, device_hash, voto, creato_il, aggiornato_il)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(venue_id, device_hash) DO UPDATE SET voto = excluded.voto, aggiornato_il = excluded.aggiornato_il`,
  ).run(venueId, deviceHash, score, stamp, stamp);
  return ratingSummary(venueId, deviceHash);
}

export function insertReport(input: {
  venueId: string | null;
  venueName: string | null;
  message: string;
  contact: string | null;
  deviceHash: string;
  ipHash: string;
}): number {
  const result = db
    .prepare(
      "INSERT INTO segnalazioni (venue_id, venue_name, messaggio, contatto, device_hash, ip_hash, creato_il) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .run(input.venueId, input.venueName, input.message, input.contact, input.deviceHash, input.ipHash, nowIso());
  return Number(result.lastInsertRowid);
}

export function listReports(status?: ReportStatus): ReportRow[] {
  const rows = status
    ? db.prepare("SELECT * FROM segnalazioni WHERE stato = ? ORDER BY creato_il DESC LIMIT 300").all(status)
    : db.prepare("SELECT * FROM segnalazioni ORDER BY creato_il DESC LIMIT 300").all();
  return (rows as Array<Record<string, unknown>>).map((row) => ({
    id: Number(row.id),
    venueId: (row.venue_id as string | null) ?? null,
    venueName: (row.venue_name as string | null) ?? null,
    message: String(row.messaggio),
    contact: (row.contatto as string | null) ?? null,
    createdAt: String(row.creato_il),
    status: row.stato as ReportStatus,
  }));
}

export function setReportStatus(id: number, status: ReportStatus): boolean {
  const result = db.prepare("UPDATE segnalazioni SET stato = ? WHERE id = ?").run(status, id);
  if (Number(result.changes) === 0) return false;
  db.prepare("INSERT INTO registro_admin (azione, dettaglio, creato_il) VALUES (?, ?, ?)").run(
    "moderazione",
    "segnalazione " + id + " -> " + status,
    nowIso(),
  );
  return true;
}

export function countRecentReports(ipHash: string, windowMinutes: number): number {
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();
  const row = db.prepare("SELECT COUNT(*) AS totale FROM segnalazioni WHERE ip_hash = ? AND creato_il >= ?").get(ipHash, since) as {
    totale: number;
  };
  return row.totale;
}

export function countRecentRatings(deviceHash: string, windowMinutes: number): number {
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();
  const row = db.prepare("SELECT COUNT(*) AS totale FROM valutazioni WHERE device_hash = ? AND aggiornato_il >= ?").get(deviceHash, since) as {
    totale: number;
  };
  return row.totale;
}
