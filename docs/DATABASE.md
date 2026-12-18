# Schema dei dati

Questo documento descrive il modello dati di **Ferrara Study Map**: entità, campi, tipi, vincoli e relazioni. I gruppi A e B sono lo **schema logico di riferimento**; la sezione [Schema effettivamente creato](#schema-effettivamente-creato) riporta il DDL che `server/db.ts` esegue oggi, che ne copre solo una parte. Al 14 dicembre 2026 non esistono file di migrazione. La fonte di verità per sedi, orari e sale resta `data/venues.json`.

## Due livelli di dati

| Livello | Dove vive | Chi lo modifica | Uso |
| --- | --- | --- | --- |
| Dati editoriali (sedi, sale, orari, fonti, foto) | data/venues.json, versionato | Redazione, dopo verifica della fonte | Mappa, schede, calcolo degli orari; nessuna scrittura a runtime |
| Dati della comunità (valutazioni, segnalazioni, log) | SQLite in locale, D1 in produzione | Utenti (valutazioni, segnalazioni) e moderatori | Media dei voti, coda di moderazione, tracciabilità |

Le tabelle del **gruppo A** qui sotto riproducono il dataset statico in forma relazionale: servono per join, controlli di integrità e report, e possono essere popolate da un comando di seed. Le tabelle del **gruppo B** sono l'unica parte realmente scritta dall'applicazione.

~~~text
GRUPPO A (riferimento, sola lettura lato app)     GRUPPO B (operativo)
┌──────────────┐        ┌──────────────┐          ┌──────────────┐
│    sedi      │──┐     │ punti_       │          │ valutazioni  │
└──────────────┘  │     │ interesse    │          └──────────────┘
        │         │     └──────────────┘                 │
        ├── sale  │                                      │
        ├── orari_settimanali                            │
        ├── periodi ──► periodi_orari                    │
        ├── chiusure                                     │
        ├── aperture_straordinarie ──► aperture_date     │
        │                          └──► aperture_fasce  │
        ├── fonti                                        │
        └── foto_crediti                                 │
                                                         │
                              ┌──────────────────────────┘
                              ▼
                       ┌──────────────┐      ┌──────────────────┐
                       │ segnalazioni │─────►│ log_moderazione  │
                       └──────────────┘      └──────────────────┘
~~~

## Convenzioni

- **Chiavi**: slug testuali stabili (biblioteca-economia, polo-didattico-cona). Non cambiano quando cambia il nome mostrato; un eventuale cambio richiede una migrazione esplicita.
- **Date**: testo ISO 8601 (YYYY-MM-DD) nel fuso Europe/Rome, mai timestamp locali ambigui.
- **Orari**: testo HH:MM a 24 ore. Il confronto avviene in minuti dalla mezzanotte.
- **Enumerazioni**: testo minuscolo con CHECK, non interi magici.
- **Booleani a tre stati**: yes / no / partial / unknown, perché «non indicato» non è «no».
- **Timestamp tecnici**: UTC in formato ISO con datetime('now').

## Gruppo A — dati editoriali

### sedi

Una riga per ogni luogo censito (18 al 14/12/2026). Le sedi che condividono un indirizzo restano righe distinte.

~~~sql
CREATE TABLE sedi (
  id                  TEXT PRIMARY KEY,
  nome                TEXT NOT NULL,
  nome_breve          TEXT NOT NULL,
  categoria           TEXT NOT NULL
                      CHECK (categoria IN ('biblioteca', 'dipartimento', 'sede-esterna', 'altro')),
  gestore             TEXT,
  indirizzo           TEXT NOT NULL,
  lat                 REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng                 REAL NOT NULL CHECK (lng BETWEEN -180 AND 180),
  geo_precisione      TEXT NOT NULL
                      CHECK (geo_precisione IN ('edificio', 'civico', 'complesso', 'piazza')),
  geo_fonte           TEXT NOT NULL,
  posti_totali        INTEGER NOT NULL CHECK (posti_totali >= 0),
  climatizzata        TEXT NOT NULL CHECK (climatizzata IN ('yes','no','partial','unknown')),
  climatizzata_nota   TEXT,
  wifi                TEXT NOT NULL CHECK (wifi IN ('yes','no','partial','unknown')),
  wifi_nota           TEXT,
  accessibile         TEXT NOT NULL CHECK (accessibile IN ('yes','no','partial','unknown')),
  accessibile_nota    TEXT,
  prese               TEXT NOT NULL CHECK (prese IN ('yes','no','partial','unknown')),
  accesso             TEXT NOT NULL CHECK (accesso IN ('yes','no','partial','unknown')),
  note                TEXT,
  orari_validi_da     TEXT NOT NULL,
  orari_validi_a      TEXT NOT NULL,
  orari_pubblicati_da TEXT,
  festivi             TEXT NOT NULL DEFAULT 'unknown'
                      CHECK (festivi IN ('unknown', 'closed')),
  orari_fonte         TEXT NOT NULL,
  orari_fonte_url     TEXT NOT NULL,
  orari_verificati_il TEXT NOT NULL,
  CHECK (orari_validi_a >= orari_validi_da)
);
~~~

posti_totali deve coincidere con la somma di sale.posti: è un invariante applicativo, verificato dal seed e dai test, non un CHECK SQL (SQLite non consente sottoquery nei CHECK).

### sale

~~~sql
CREATE TABLE sale (
  id           INTEGER PRIMARY KEY,
  sede_id      TEXT NOT NULL REFERENCES sedi(id) ON DELETE CASCADE,
  nome         TEXT NOT NULL,
  posti        INTEGER NOT NULL CHECK (posti >= 0),
  piano        TEXT,
  climatizzata INTEGER NOT NULL DEFAULT 0 CHECK (climatizzata IN (0, 1)),
  UNIQUE (sede_id, nome, piano)
);

CREATE INDEX idx_sale_sede ON sale (sede_id);
~~~

Più sale possono avere lo stesso nome su piani diversi (è il caso reale della Biblioteca di Economia): la coppia nome + piano le distingue.

### orari_settimanali

~~~sql
CREATE TABLE orari_settimanali (
  id       INTEGER PRIMARY KEY,
  sede_id  TEXT NOT NULL REFERENCES sedi(id) ON DELETE CASCADE,
  giorno   INTEGER NOT NULL CHECK (giorno BETWEEN 1 AND 7),  -- 1 = lunedì, 7 = domenica
  apre     TEXT NOT NULL CHECK (apre GLOB '[0-2][0-9]:[0-5][0-9]'),
  chiude   TEXT NOT NULL CHECK (chiude GLOB '[0-2][0-9]:[0-5][0-9]'),
  ordine   INTEGER NOT NULL DEFAULT 0,
  UNIQUE (sede_id, giorno, apre, chiude)
);

CREATE INDEX idx_orari_sede_giorno ON orari_settimanali (sede_id, giorno);
~~~

Un giorno senza righe è un giorno di chiusura documentata. Se una fascia ha chiude <= apre, attraversa la mezzanotte e viene normalizzata aggiungendo 1440 minuti in fase di calcolo.

### periodi e periodi_orari

I periodi sostituiscono l'orario settimanale (per esempio l'orario estivo ridotto).

~~~sql
CREATE TABLE periodi (
  id        INTEGER PRIMARY KEY,
  sede_id   TEXT NOT NULL REFERENCES sedi(id) ON DELETE CASCADE,
  etichetta TEXT NOT NULL,
  dal       TEXT NOT NULL,
  al        TEXT NOT NULL,
  CHECK (al >= dal)
);

CREATE TABLE periodi_orari (
  id        INTEGER PRIMARY KEY,
  periodo_id INTEGER NOT NULL REFERENCES periodi(id) ON DELETE CASCADE,
  giorno    INTEGER NOT NULL CHECK (giorno BETWEEN 1 AND 7),
  apre      TEXT NOT NULL CHECK (apre GLOB '[0-2][0-9]:[0-5][0-9]'),
  chiude    TEXT NOT NULL CHECK (chiude GLOB '[0-2][0-9]:[0-5][0-9]'),
  ordine    INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_periodi_sede ON periodi (sede_id, dal, al);
CREATE INDEX idx_periodi_orari ON periodi_orari (periodo_id, giorno);
~~~

### chiusure

Chiusure documentate, anche superiori a un giorno (festività natalizie).

~~~sql
CREATE TABLE chiusure (
  id        INTEGER PRIMARY KEY,
  sede_id   TEXT NOT NULL REFERENCES sedi(id) ON DELETE CASCADE,
  etichetta TEXT NOT NULL,
  dal       TEXT NOT NULL,
  al        TEXT NOT NULL,
  CHECK (al >= dal),
  UNIQUE (sede_id, dal, al)
);

CREATE INDEX idx_chiusure_sede ON chiusure (sede_id, dal, al);
~~~

### aperture_straordinarie

Un'apertura straordinaria ha un elenco di date e una o più fasce, esattamente come nel dataset.

~~~sql
CREATE TABLE aperture_straordinarie (
  id        INTEGER PRIMARY KEY,
  sede_id   TEXT NOT NULL REFERENCES sedi(id) ON DELETE CASCADE,
  etichetta TEXT NOT NULL
);

CREATE TABLE aperture_date (
  straordinaria_id INTEGER NOT NULL
                   REFERENCES aperture_straordinarie(id) ON DELETE CASCADE,
  data             TEXT NOT NULL,
  PRIMARY KEY (straordinaria_id, data)
);

CREATE TABLE aperture_fasce (
  id               INTEGER PRIMARY KEY,
  straordinaria_id INTEGER NOT NULL
                   REFERENCES aperture_straordinarie(id) ON DELETE CASCADE,
  apre             TEXT NOT NULL CHECK (apre GLOB '[0-2][0-9]:[0-5][0-9]'),
  chiude           TEXT NOT NULL CHECK (chiude GLOB '[0-2][0-9]:[0-5][0-9]')
);

CREATE INDEX idx_aperture_date_data ON aperture_date (data);
~~~

La precedenza di calcolo (aperture straordinarie → chiusure → periodi → settimanale) è descritta in [ARCHITECTURE.md](ARCHITECTURE.md): è una regola del motore, non un vincolo del database.

### fonti

Fonti consultate, per sede o globali (le tre fonti primarie del dataset).

~~~sql
CREATE TABLE fonti (
  id            INTEGER PRIMARY KEY,
  sede_id       TEXT REFERENCES sedi(id) ON DELETE CASCADE,
  ambito        TEXT NOT NULL CHECK (ambito IN ('sede', 'globale')),
  etichetta     TEXT NOT NULL,
  url           TEXT NOT NULL,
  consultata_il TEXT NOT NULL,
  CHECK ((ambito = 'sede' AND sede_id IS NOT NULL)
      OR (ambito = 'globale' AND sede_id IS NULL))
);

CREATE INDEX idx_fonti_sede ON fonti (sede_id);
~~~

### punti_interesse e foto_crediti

~~~sql
CREATE TABLE punti_interesse (
  id             TEXT PRIMARY KEY,
  nome           TEXT NOT NULL,
  tipo           TEXT NOT NULL CHECK (tipo IN ('monumento', 'trasporti', 'servizi')),
  indirizzo      TEXT,
  lat            REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng            REAL NOT NULL CHECK (lng BETWEEN -180 AND 180),
  geo_precisione TEXT NOT NULL,
  geo_fonte      TEXT NOT NULL,
  note           TEXT
);

CREATE TABLE foto_crediti (
  id               INTEGER PRIMARY KEY,
  sede_id          TEXT REFERENCES sedi(id) ON DELETE CASCADE,
  poi_id           TEXT REFERENCES punti_interesse(id) ON DELETE CASCADE,
  file_640         TEXT NOT NULL,
  file_1200        TEXT NOT NULL,
  didascalia       TEXT NOT NULL,
  autore           TEXT NOT NULL,
  licenza          TEXT NOT NULL,
  licenza_url      TEXT NOT NULL,
  pagina_fonte     TEXT NOT NULL,
  titolo_originale TEXT,
  modifiche        TEXT NOT NULL,
  larghezza        INTEGER,
  altezza          INTEGER,
  CHECK ((sede_id IS NULL) <> (poi_id IS NULL))
);

CREATE INDEX idx_foto_sede ON foto_crediti (sede_id);
~~~

Le licenze ammesse sono elencate in [IMAGE_CREDITS.md](IMAGE_CREDITS.md); una foto senza licenza verificata non entra nel database.

## Gruppo B — dati operativi

### valutazioni

~~~sql
CREATE TABLE valutazioni (
  id            INTEGER PRIMARY KEY,
  sede_id       TEXT NOT NULL REFERENCES sedi(id) ON DELETE CASCADE,
  voto          REAL NOT NULL CHECK (voto >= 0 AND voto <= 10),
  device_hash   TEXT NOT NULL CHECK (length(device_hash) = 64),
  creato_il     TEXT NOT NULL DEFAULT (datetime('now')),
  aggiornato_il TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (sede_id, device_hash)
);

CREATE INDEX idx_valutazioni_sede ON valutazioni (sede_id);
CREATE VIEW v_valutazioni_medie AS
  SELECT sede_id,
         ROUND(AVG(voto), 2) AS media,
         COUNT(*) AS totale
  FROM valutazioni
  GROUP BY sede_id;
~~~

**Decimali.** Il voto è un numero reale tra 0 e 10, ma **ammesso solo a passi di 0,5**: lo slider dell'interfaccia ha passo 0,5 e il server applica comunque `Math.round(score * 2) / 2` prima di scrivere. Il server rifiuta valori non finiti o fuori intervallo; non è previsto alcun voto con due decimali. La media è `AVG(voto)` arrotondata a **un decimale** (`Math.round(media * 10) / 10`). La vista `v_valutazioni_medie` qui sotto arrotonda a due decimali perché è un esempio di schema: l'API usa un decimale.

**Visualizzazione con la virgola.** Il database conserva il punto decimale; l'interfaccia mostra la virgola italiana tramite Intl.NumberFormat('it-IT'). La funzione `formatRating` di `src/lib/format.ts` usa una cifra decimale: 7,5 si legge «7,5» e una media di 7,46 diventa «7,5». UI e API mostrano quindi lo stesso numero di decimali; non c'è alcun disallineamento da correggere.

**Perché device_hash.** Il client genera un UUID casuale (chiave fsm.device.v1 in localStorage) e lo manda come header x-device-id. Il server calcola SHA-256 con un sale segreto e salva solo l'hash: due richieste dello stesso dispositivo producono lo stesso hash, ma l'hash non permette di risalire all'UUID. Il vincolo UNIQUE rende il voto modificabile ma non duplicabile per sede, e mine restituisce il voto già espresso. Senza account non è possibile garantire «un voto per persona»: è una mitigazione, non una certezza, ed è così che va comunicata.

### segnalazioni

~~~sql
CREATE TABLE segnalazioni (
  id               INTEGER PRIMARY KEY,
  sede_id          TEXT REFERENCES sedi(id) ON DELETE SET NULL,
  messaggio        TEXT NOT NULL CHECK (length(messaggio) BETWEEN 10 AND 2000),
  contatto         TEXT CHECK (contatto IS NULL OR length(contatto) <= 200),
  stato            TEXT NOT NULL DEFAULT 'pending'
                   CHECK (stato IN ('pending', 'accepted', 'rejected')),
  creato_il        TEXT NOT NULL DEFAULT (datetime('now')),
  moderato_il      TEXT,
  nota_moderazione TEXT
);

CREATE INDEX idx_segnalazioni_stato ON segnalazioni (stato, creato_il);
~~~

sede_id è nullable: una segnalazione può riguardare l'app in generale. ON DELETE SET NULL conserva la segnalazione se una sede viene rimossa; il nome della sede va comunque copiato nel messaggio o recuperato dallo storico.

Le segnalazioni **non modificano i dati ufficiali**: lo stato accettato significa «verificata e presa in carico», non «dato corretto». La correzione passa da una modifica al dataset e da una nuova fonte.

### log_moderazione

~~~sql
CREATE TABLE log_moderazione (
  id               INTEGER PRIMARY KEY,
  segnalazione_id  INTEGER NOT NULL REFERENCES segnalazioni(id) ON DELETE CASCADE,
  azione           TEXT NOT NULL CHECK (azione IN ('accettata', 'rifiutata', 'nota')),
  stato_precedente TEXT,
  stato_nuovo      TEXT,
  nota             TEXT,
  creato_il        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_log_segnalazione ON log_moderazione (segnalazione_id, creato_il);

CREATE TRIGGER log_moderazione_append_only_update
BEFORE UPDATE ON log_moderazione
BEGIN
  SELECT RAISE(ABORT, 'log_moderazione è in sola scrittura');
END;

CREATE TRIGGER log_moderazione_append_only_delete
BEFORE DELETE ON log_moderazione
BEGIN
  SELECT RAISE(ABORT, 'log_moderazione è in sola scrittura');
END;
~~~

Il log è append-only per scelta: la storia della moderazione non si riscrive. L'unica eccezione è la cancellazione a cascata della segnalazione, che rimuove le righe collegate.

## Schema effettivamente creato

`server/db.ts` esegue all'avvio un blocco `CREATE TABLE IF NOT EXISTS` su un file SQLite (cartella `DATA_DIR`, default `data/app`, file `DB_PATH`), con `journal_mode = WAL` e `foreign_keys = ON`. Le tabelle reali sono quattro e i nomi differiscono dallo schema logico: la colonna della sede si chiama `venue_id` (non `sede_id`) e non esiste chiave esterna verso `sedi`, perché le sedi non sono nel database ma in `data/venues.json`. L'integrità referenziale verso il dataset è garantita dal codice: il server valida l'id contro l'elenco ricavato da `data/venues.json` prima di scrivere.

~~~sql
CREATE TABLE impostazioni (
  chiave TEXT PRIMARY KEY,
  valore TEXT NOT NULL
);

CREATE TABLE valutazioni (
  venue_id      TEXT NOT NULL,
  device_hash   TEXT NOT NULL,
  voto          REAL NOT NULL CHECK (voto >= 0 AND voto <= 10),
  creato_il     TEXT NOT NULL,
  aggiornato_il TEXT NOT NULL,
  PRIMARY KEY (venue_id, device_hash)
);

CREATE TABLE segnalazioni (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id    TEXT,
  venue_name  TEXT,
  messaggio   TEXT NOT NULL,
  contatto    TEXT,
  device_hash TEXT NOT NULL,
  ip_hash     TEXT NOT NULL,
  creato_il   TEXT NOT NULL,
  stato       TEXT NOT NULL DEFAULT 'pending'
              CHECK (stato IN ('pending', 'accepted', 'rejected'))
);

CREATE INDEX idx_segnalazioni_stato ON segnalazioni (stato, creato_il DESC);

CREATE TABLE registro_admin (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  azione    TEXT NOT NULL,
  dettaglio TEXT NOT NULL,
  creato_il TEXT NOT NULL
);
~~~

Corrispondenze e scostamenti rispetto allo schema logico:

| Schema logico | Implementazione | Scostamento |
| --- | --- | --- |
| `sedi`, `sale`, `orari_settimanali`, `periodi`, `chiusure`, `aperture_straordinarie`, `fonti` | nessuna tabella | restano in `data/venues.json` |
| `punti_interesse`, `foto_crediti` | nessuna tabella | nel dataset |
| `valutazioni` con `id` e `UNIQUE` | chiave primaria composta `(venue_id, device_hash)`, senza `id` | l'unicità è strutturale, non un indice separato |
| `v_valutazioni_medie` (due decimali) | nessuna vista | la media è calcolata dalla query di `ratingSummary` e arrotondata a un decimale |
| `segnalazioni` con `moderato_il` e `nota_moderazione` | solo `stato` | lo storico della moderazione sta in `registro_admin` |
| `log_moderazione` con trigger append-only | `registro_admin` | log generico, non legato alla singola segnalazione |
| — | `impostazioni` | contiene il sale del dispositivo (`device_salt`), creato al primo avvio |

Vincoli applicati nel codice e non nel DDL: messaggio tra 10 e 1200 caratteri, contatto fino a 200, `device_hash` e `ip_hash` sempre presenti, `stato` modificabile solo verso `pending`, `accepted` o `rejected`. La tabella `segnalazioni` conserva `venue_name` insieme a `venue_id`: se una sede sparisce dal dataset, la segnalazione resta leggibile. `ip_hash` è SHA-256 di indirizzo più sale e non permette di risalire all'IP; serve solo ai limiti di frequenza e alla diagnosi degli abusi.
## Query di riferimento

Riepilogo per la scheda sede:

~~~sql
SELECT COUNT(*) AS totale,
       ROUND(AVG(voto), 2) AS media,
       MAX(aggiornato_il) AS aggiornato_il
FROM valutazioni
WHERE sede_id = ?;
~~~

Voto del dispositivo:

~~~sql
SELECT voto FROM valutazioni WHERE sede_id = ? AND device_hash = ?;
~~~

Inserimento o modifica del voto in una sola istruzione:

~~~sql
INSERT INTO valutazioni (sede_id, voto, device_hash)
VALUES (?, ?, ?)
ON CONFLICT (sede_id, device_hash)
DO UPDATE SET voto = excluded.voto, aggiornato_il = datetime('now');
~~~

Coda di moderazione con nome della sede:

~~~sql
SELECT s.id, s.sede_id, v.nome AS sede, s.messaggio, s.contatto, s.creato_il
FROM segnalazioni s
LEFT JOIN sedi v ON v.id = s.sede_id
WHERE s.stato = 'pending'
ORDER BY s.creato_il
LIMIT 100;
~~~

Moderazione atomica (stato + traccia):

~~~sql
BEGIN;
UPDATE segnalazioni
SET stato = ?, moderato_il = datetime('now'), nota_moderazione = ?
WHERE id = ? AND stato = 'pending';
INSERT INTO log_moderazione (segnalazione_id, azione, stato_precedente, stato_nuovo, nota)
VALUES (?, ?, 'pending', ?, ?);
COMMIT;
~~~

## Migrazioni e seed

Non esistono ancora migrazioni. Il piano, da introdurre prima di un deploy pubblico (oggi lo schema è creato in modo idempotente all'avvio, senza numeri di versione):

1. Un file SQL per versione (server/migrations/0001_schema.sql, 0002_seed_statico.sql, …), applicati in ordine e una sola volta.
2. Versione tracciata con PRAGMA user_version; ogni migrazione gira in transazione e aggiorna il numero di versione.
3. Seed dei dati editoriali generato da data/venues.json, con checksum del file e della versione del dataset: se il checksum non cambia, il seed non riscrive nulla.
4. Backup del file SQLite prima di ogni migrazione; in D1 si usa il meccanismo di backup del provider.
5. Nessuna migrazione distruttiva senza copia: le colonne si aggiungono, non si rinominano in place.

In D1 le istruzioni PRAGMA journal_mode e PRAGMA foreign_keys non si eseguono come in locale: il motore gestisce journal e chiavi esterne. Il DDL deve quindi restare portabile, senza dipendere da PRAGMA.

## Cosa non è ancora realizzato

- Lo schema fisico copre solo valutazioni, segnalazioni, impostazioni e log di moderazione: le tabelle editoriali del gruppo A non esistono.
- Non esistono file di migrazione né seed: lo schema è creato all'avvio e non ha una versione tracciata con `PRAGMA user_version`.
- Nessuna politica di conservazione approvata: il contatto facoltativo va cancellato dopo la moderazione e le segnalazioni chiuse non vanno tenute indefinitamente. La durata esatta è una decisione ancora aperta e non viene inventata qui.
- Nessun test di integrità sul database: i controlli su posti dichiarati, sovrapposizioni di date e fasce duplicate sono previsti nel seed.
- Nessuna tabella D1: il deploy Cloudflare non è stato eseguito.


---

## D1 (Cloudflare) — schema e differenze

Il backend di produzione usa **Cloudflare D1** con lo stesso modello del database locale: la migrazione è in `migrations/0001_init.sql` (tabelle `impostazioni`, `valutazioni`, `segnalazioni`, `registro_admin`, `rate_events` + indice `idx_segnalazioni_stato` + indice `idx_rate_chiave`). Implementazione: `functions/_lib/core.ts`.

- **Niente PRAGMA**: `journal_mode` e `foreign_keys` non servono/non si impostano su D1; le tabelle non usano chiavi esterne.
- **Tipi e date**: stessi campi; date in ISO 8601 UTC (come in locale); `voto` reale 0–10, arrotondato a 0,5 lato server.
- **`rate_events`** (nuova): una riga per tentativo ammesso (`chiave`, `creato_il`); il limite conta le righe nella finestra (`chiave` + `creato_il >= since`). Le righe più vecchie di 24 ore vengono rimosse dalla pulizia periodica. È il rate limit "distribuito": vale per tutte le istanze del Worker, non per una singola memoria di processo.
- **Retention**: a ogni `POST /api/reports` e `GET /api/admin/reports` vengono rimosse le segnalazioni (e il log admin) più vecchie di **180 giorni** e gli eventi di rate limit più vecchi di 24 ore. Il contatto facoltativo viene azzerato quando la segnalazione passa ad `accepted` o `rejected` (resta solo se `pending`).
- **Salt e hash**: `device_salt` è creato al primo uso (32 byte casuali, `crypto.getRandomValues`) e salvato in `impostazioni` con `INSERT OR IGNORE`; `device_hash` = SHA-256(`deviceId + ":" + salt`), `ip_hash` = SHA-256(`ip + ":ip:" + salt`) tramite WebCrypto (`crypto.subtle`), come in locale con `node:crypto`.
- **Migrazioni**: `npm run db:migrate:local` (D1 locale in `.tmp/pages-state`), `npm run db:migrate:remote` (D1 remoto, dopo `wrangler d1 create` e `database_id` in `wrangler.toml`). `wrangler d1 execute ... --local --persist-to .tmp/pages-state` per ispezioni.
- **Test**: `npm run test:worker` verifica il contratto completo su `wrangler pages dev` + D1 locale, compresi media/upsert, limiti, moderazione, cancellazione del contatto, retention (riga inserita con data 2025) e Turnstile con chiavi di test.
