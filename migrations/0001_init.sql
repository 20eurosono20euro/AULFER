-- Ferrara Study Map — schema D1 (Cloudflare) per voti, segnalazioni e moderazione.
-- Derivato da server/db.ts (SQLite locale): stesse tabelle e colonne, con in più
-- rate_events per il limite distribuito e senza PRAGMA (non supportati/necessari su D1).
-- Applicare con:  npx wrangler d1 migrations apply ferrara-study-map --remote
-- (in locale: --local; vedi docs/PUBLICATION.md §0 e §3).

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

-- Limite tentativi distribuito (sostituisce la Map in memoria del server Node):
-- una riga per tentativo ammesso, con finestra scorrevole; le righe vecchie
-- vengono rimosse automaticamente (24 ore) insieme alla retention delle segnalazioni.
CREATE TABLE IF NOT EXISTS rate_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chiave TEXT NOT NULL,
  creato_il TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_chiave ON rate_events (chiave, creato_il);
