# Ferrara Study Map

[![CI](https://github.com/20eurosono20euro/AULFER/actions/workflows/ci.yml/badge.svg)](https://github.com/20eurosono20euro/AULFER/actions/workflows/ci.yml) [![Repository](https://img.shields.io/badge/GitHub-20eurosono20euro%2FAULFER-181717?logo=github)](https://github.com/20eurosono20euro/AULFER)

**Repository pubblico**: <https://github.com/20eurosono20euro/AULFER> (licenza MIT; `main`). **Sito online**: <https://ferrara-study-map.pages.dev> (Cloudflare Pages + Functions + D1; redeploy del 19/12/2026 16:01, deployment `d584f3b8` (prima 15:23 `5fd054b6`, 14:45 `32d49ee7`, 14:30 `2a136890`, 13:40 `6f250c99`, 11:31 con 3 FAIL → fix 11:42); verifica post-deploy 28 PASS / 0 FAIL / 0 SKIP).

**Ferrara Study Map** è una web app progressiva (PWA) per trovare dove studiare a Ferrara: mostra su una mappa le sale studio, le biblioteche, i dipartimenti e i poli didattici dell'Università degli Studi di Ferrara, con gli orari pubblicati dagli enti e lo stato di apertura calcolato sul fuso orario `Europe/Rome`.

Il progetto è indipendente, non ha pubblicità, non richiede account e non usa servizi di tracciamento. Non è un servizio ufficiale dell'Università: in caso di difformità valgono sempre le comunicazioni ufficiali degli enti.

## A chi serve

- **Studenti e studentesse** che cercano un posto libero tra una lezione e l'altra, o che devono capire se una sala è ancora aperta prima di attraversare la città.
- **Chi studia a Ferrara fuori sede**, che ha bisogno di un riferimento unico per biblioteche, dipartimenti e sedi esterne (compreso il polo di Cona).
- **Chi gestisce o aggiorna le informazioni**: la documentazione in `docs/` descrive dati, fonti, schema e regole di calcolo, così che il dataset possa essere corretto senza ambiguità.

## Cosa si può fare

- **Mappa interattiva in stile Apple Mappe** con tutte le sedi censite, i punti salienti della città (Castello Estense, Duomo, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale e stazione ferroviaria) e la propria posizione, su richiesta. La cartografia è uno stile MapLibre dedicato (`public/map-style.json`): terra calda, acqua azzurro polvere, parchi salvia, edifici con bordi morbidi, strade avorio con cordolo caldo, etichette in italiano. Nel tema scuro la mappa usa una variante notturna completa (`public/map-style-dark.json`).
- **Vista 3D degli edifici**: il pulsante con l'icona a strati inclina la camera (57°, rotazione −21°) e mostra gli edifici estrusi con le altezze dei dati cartografici, con una rampa di colore legata all'altezza reale e luce dedicata; la si ruota con due dita (touch), Ctrl + trascina o tasto destro (mouse), Maiusc + frecce (tastiera); un secondo tocco riporta in pianta. Anche la scena 3D cambia con il tema.
- **Marchio originale**: libro aperto che si chiude in una punta di segnaposto, su tessera terracotta; nel tema scuro la tessera si schiarisce per staccare dal fondo notturno; presente in interfaccia, favicon, icone PWA e immagine di anteprima social.
- **Tema chiaro/scuro automatico**: segue l'impostazione del dispositivo (chiaro/scuro) e cambia in tempo reale; in Info → «Aspetto» si può forzare Automatico / Chiaro / Scuro (la scelta resta solo nel browser). Contrasto WCAG AA verificato in entrambi i temi.
- **Interfaccia «Quiet map» (revisione 15)**: superfici solide, un solo accento terracotta su CTA e tab attiva, Inter per tutta la UI (serif solo nel wordmark), niente maiuscole decorative; elenco compatto («Categoria · Via», posti filtrati), filtri in una riga, dettaglio con 1 CTA e 5 gruppi richiudibili (Orari aperti), Info in 5 gruppi richiudibili, POI senza doppio pannello; tema chiaro/scuro invariato.
- **Sezione OPEN**: le sedi aperte adesso secondo l'orario pubblicato, con evidenza di quelle che chiudono entro 30 minuti.
- **Scheda di ogni sede**: indirizzo, orari della settimana, sale e postazioni, servizi dichiarati, fonti con data di consultazione, foto con attribuzione, valutazione della comunità e modulo di segnalazione.
- **Stato di apertura trasparente**: ogni stato dichiara la fonte e il dettaglio (per esempio «Chiude alle 19:00» oppure «Apre domani alle 09:00»). Quando la fonte ufficiale non documenta un giorno, la scheda scrive «Orario non indicato».

> **Avvertenza sul linguaggio.** L'app non conosce in tempo reale l'affollamento né le chiusure straordinarie non annunciate: lo stato è sempre **«aperta secondo l'orario pubblicato»**, mai «aperta in tempo reale». Gli orari possono cambiare senza preavviso; prima di un viaggio importante conviene verificare sulla fonte ufficiale.

## Stato del progetto

Questo repository è in sviluppo attivo. La tabella riassume che cosa è già presente e verificato al **19 dicembre 2026** (dopo restyling, redesign «Quiet map», fix 3D della zona Castello e pubblicazione); le voci non ancora complete sono dichiarate come tali, senza abbellimenti.

| Area | Stato | Note |
| --- | --- | --- |
| Dataset `data/venues.json` | Completo | 18 sedi, 1.635 postazioni, 6 punti di interesse (5 monumenti + stazione); orari, sale, servizi, fonti, foto e geometrie. |
| Motore orari (`src/lib/hours.ts`) | Completo e testato | 15 test unitari superati (fuso orario, ora legale, festività, chiusure, periodi estivi, stati). |
| Interfaccia React | Completa e verificata | Shell (`src/main.tsx`/`src/App.tsx`), mappa 2D/3D, elenco, schede sede, valutazioni, segnalazioni e pannello di moderazione; build di produzione verde. Rifinitura UI (revisione 9): segnaposto più grandi e area di tocco 52×52 px su telefono, transizioni (foglio in vetro, cursore scorrevole nel segmentato, ingresso progressivo della scheda, hover lift), placeholder foto leggibile nel tema scuro. **Mappa colorata e 3D visibile (revisione 10)**: acqua azzurra, parchi verdi, tetti terracotta, strade ambra, POI colorati per categoria; edifici 3D in terracotta con rampa per altezza, altezza ×1,4 e opacità piena (prima beige su beige). **Credito dati senza cerchio «i» (revisione 12)**: rimosso il cerchio «i» dell'attribuzione MapLibre; riga statica sempre visibile con i 3 link obbligatori (© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap), 11 px, contrasto 9,3:1 chiaro / 10,2:1 scuro; in overlay lascia il posto al toast 3D per 2,8 s e torna dopo, in colonna resta visibile. **Hardening pre-pubblicazione (revisione 13)**: ricerca tollerante (accenti, categorie, sinonimi «aula/sala/studio/posti»), filtri coerenti tra Mappa e Aperto, privacy riscritta (IP in chiaro verso Cloudflare/Turnstile, hash con sale nel DB: 24 h per i limiti, 180 gg per le segnalazioni; titolare/contatti via issue GitHub), rate limit admin 10/15 min su tutte le rotte e `ADMIN_TOKEN` ≥ 24 caratteri, quota segnalazioni consumata dopo validazione/Turnstile, header di sicurezza anche su `/api/*`, cache in `_headers`, miniature 160 px, preconnect alle tessere, timeout 20 s sui GLB con toast di fallback. **Sito online (revisione 16/17)**: pubblicato su **https://ferrara-study-map.pages.dev** (Cloudflare Pages + Functions + D1, deploy 19/12 13:40, `6f250c99`; verifica post-deploy 28 PASS / 0 FAIL / 0 SKIP; primo deploy 11:31 con 3 FAIL poi risolti in 11:42, storia in `docs/PUBLICATION.md`). **Redesign UI «Quiet map» (revisione 15)**: design system v3 — superfici solide (niente vetro/blur né gradienti decorativi), Inter per tutta la UI e Instrument Serif solo per il wordmark, niente maiuscole né trattini decorativi, terracotta solo su CTA e barretta della tab attiva, pallino+testo al posto delle pillole piene; header ridotto (172 px a 390, 153 a 320 e sui telefoni corti ≤640, 180 in colonna, 109 in orizzontale), filtri in una riga scorrevole, card 108–131 px con «Categoria · Via» e posti filtrati; dettaglio con 1 CTA e 5 sottogruppi richiudibili (Orari aperti), Info in 5 gruppi richiudibili (full-page in colonna), Admin a schede sotto 760 px, POI senza doppio pannello e credito dati visibile. Dettagli in `docs/BRAND.md` §8, `docs/QA.md` §20 e design review in `docs/reviews/`. **Revisione 20 — D2/D4/D5 chiusi, modelli 3D sul footprint reale** (`ebd79b1`): Diamanti sul footprint reale a uncino (tetto ad anello, 1.284 bugne su facciate su strada, 6 cantonali, portale est, 82 finestre; 6.216 tri/461.392 B), Municipale con portale e 6 finestre sul muro reale lato piazza, tetti di Duomo e Ragione sul footprint (non più OBB), portico Ragione sulla catena reale (18 colonne) e finestre Duomo sul muro reale; 5 modelli **16.920 tris / 1.062.784 B**, manifest 5.631 B (sha1 nuovi), deploy 16:01 `d584f3b8` (6 file), verifica 28/28; restano D6/P3, facciata Duomo sull'OBB (≤ 2,2 m) e torri separate. **Revisione 19 — modelli 3D con cache-busting (`?v=sha1`) e manifest fresco** (`cde8222`): il GLB del Castello (e degli altri 4 monumenti) ora arriva davvero ai client che avevano già visitato il sito: `sha1` di 12 hex nel manifest (5.632 B) + URL `?v=sha1`, manifest `no-store`/`NetworkFirst`/precache, GLB `CacheFirst` su `fsm-landmarks-v2` (30 gg) con HTTP `max-age=2592000` sicuro perché versionato, header `no-cache` sul manifest; chi aveva il GLB vecchio lo aggiorna al primo reload con la SW nuova; geometria, maschere e UI invariati. **Revisione 18 — legenda della mappa, riapertura nelle sedi chiuse, icona Inquadra** (`3051a71`): nuovo controllo «Legenda della mappa» (dialogo con 8 righe: 4 stati delle sedi, monumenti/POI, parchi, acqua, posizione, vista 3D; colori da `MARKER_PALETTES`/`MAP_AREA_COLORS`; Esc/X/tocco fuori, focus che torna al pulsante); in «Aperto adesso» le sedi chiuse mostrano «Apre lunedì alle 08:00» al posto della distanza e l'elenco «Chiuse o da verificare» è ordinato per riapertura (`nextOpeningKey`); «Inquadra tutte le sedi» è un'icona (`FitIcon`) e i controlli mappa sono 4 (posizione, 3D, inquadra, legenda). **Revisione 17 — 3D della zona Castello e rifiniture UI**: `building-3d` non copre più i monumenti (maschera `distance` in `map3d.ts` su 14 poligoni/MultiPolygon in `src/data/monument-masks.json`: 45 edifici OSM spenti — Castello 19, Duomo 11, Municipale 10, Ragione 4, Diamanti 1; niente z-fighting); portale e ponte del Castello ricostruiti sul lato sud-ovest (ponticello OSM way 265042968), non più in acqua; GLB ricostruiti con Blender (Castello 4.616 tris/259.548 B, totale 23.748 tris/1.607.568 B); UI: titolo foglio «Dove studiare», 12 px su brand-sub/tab/etichetta 3D, empty state con «Azzera ricerca e filtri», «Aperto adesso» compatto con 0 sedi, focus ring sul canvas, igiene token/CSS. **Monumenti 3D (revisione 11)**: Castello Estense (4 torri + fossato), Cattedrale di San Giorgio, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale modellati con **Blender** da footprint e altezze OpenStreetMap e resi in 3D con Three.js (solo in 3D, caricamento pigro, fallback). Restyling del 18/12/2026: design system in `src/styles.css`, font locali Inter + Instrument Serif, logo originale (`docs/BRAND.md`), layout adattivo (overlay / colonna) verificato su 16 viewport da 320×568 a 2560×1440; tema chiaro/scuro automatico con mappa notturna; vista 3D completata (rampa per altezza, gesti verificati, scena scura). |
| Backend (`server/`) | Funzionante in locale | `server/index.ts` e `server/db.ts` implementano valutazioni, segnalazioni, moderazione protetta da token e servizio degli asset, con Node 22 e `node:sqlite`. Collaudo sotto carico non eseguito. |
| Backend di produzione (Cloudflare) | Pronto e verificato in locale | `functions/api/[[path]].ts` + `functions/_lib/core.ts` (Pages Functions + D1): stesso contratto del server Node, Turnstile, rate limit distribuito **atomico** (`rate_events`: 40/ora device + 60/ora rete sui voti, 6/ora per IP sulle segnalazioni, 10/15 min su **tutte** le rotte admin, token ≥ 24 caratteri), retention 180 giorni, contatto cancellato alla moderazione, **nessun IP in chiaro** (solo hash con sale); `migrations/0001_init.sql` e `wrangler.toml`; **50/50** verifiche con `npm run test:worker` su `wrangler pages dev` + D1 locale; header di sicurezza anche su `/api/*`; **sito online** dal 19/12 13:40 (deployment `6f250c99`, verifica 28/28) |
| PWA | Configurata e verificata in Chromium | Manifest, service worker e cache definite in `vite.config.ts`; precache di 22 voci uniche (~2.632,5 KiB effettivi sulla build di deploy, incl. 3 icone app ~249 KB; il log di build riporta 25 voci / 2.389,35 KiB per 3 duplicati e senza le icone del manifest): app shell, font, stili mappa chiaro e scuro, worker, route, funzionamento offline della shell verificato con Playwright. L'installabilità su dispositivo fisico non è stata provata; manifest e icone restano chiari. |
| Icone PWA e logo | Presenti | `public/icons/` contiene `icon-192.png`, `icon-512.png` e `icon-maskable-512.png`; ci sono anche `public/apple-touch-icon.png`, `public/favicon.svg`, `public/favicon-32.png` e `public/og-image.png`, generati da `public/favicon.svg` con `npm run icons` (Playwright/Chromium). |
| Test end-to-end | Configurati ed eseguiti | `playwright.config.ts` con profili `mobile` (iPhone SE), `desktop` (1440×900) e `api`: 14 file di test (`app`, `detail`, `a11y`, `pwa`, `responsive`, `theme`, `three-d`, `ui`, `map-colors`, `landmarks3d`, `attribution`, `hardening`, `api`, `admin`), 203 test; esito finale 203/203 sulla build **senza sitekey** (19/12 13:44, 8,4 min; l'E2E va eseguita senza `VITE_TURNSTILE_SITE_KEY`, come fanno `npm run test:e2e` e la CI: con la sitekey il modulo segnalazioni richiede Turnstile e in locale il widget non si carica). Esiti e storia delle esecuzioni in `docs/QA.md`. |
| Licenza | MIT | File `LICENSE` presente (testo MIT, 2026); foto e cartografia hanno licenze proprie, documentate in `docs/IMAGE_CREDITS.md`. |
| Notice di terze parti | Presenti | `THIRD_PARTY_NOTICES.txt` (49 pacchetti con testi di licenza letti da `node_modules`, font OFL, dati OSM/OpenMapTiles/OpenFreeMap, foto Wikimedia), generato da `npm run notices`, servito a `/THIRD_PARTY_NOTICES.txt` e linkato in Info → Note legali |
| Deploy | **Online** | **https://ferrara-study-map.pages.dev** su Cloudflare Pages + Pages Functions + D1 (redeploy 19/12/2026 16:01, deployment `d584f3b8`; 6 file: 4 GLB + manifest + `sw.js`; `npm run publish:verify` → 28 PASS / 0 FAIL / 0 SKIP). Storia: primo deploy 11:31 con 3 FAIL, fix 11:42, 13:40 (`6f250c99`), 14:30 (`2a136890`), 14:45 (`32d49ee7`), 16:01 (`d584f3b8`, revisione 19). Backend, Turnstile, notice, retention e D1 attivi; `npm run publish`/`publish:verify` in `docs/PUBLISH_RUNBOOK.md`. |
| Approvazione MASTER | **Approvato** | Revisione indipendente in `MASTER_REVIEW.md`: **9,5/10** (> 9) — §15 (verifica indipendente finale, build 21:50) e §16 (9,5 confermato, build 22:11; 199/199 E2E); revisione 13 hardening pre-pubblicazione (build 19/12 00:03: 203/203 E2E su 14 file, 50/50 worker, 15/15 unit), revisione 15 redesign UI «Quiet map» (build 19/12 01:48: 203/203 E2E su 14 file, 50/50 worker, 15/15 unit; design review indipendente AFTER **8,5/10 prodotto / 8/10 «non-sembra-generato»**, da 6,5/5,5; 3 P1 e P2 credito POI applicati nella build finale) e audit indipendenti in `docs/reviews/` (QA 9,5/10; sicurezza 0 P0/P1; UX 8,2/10 con riserve; performance 0 P0; monumenti 6,5/10 con 2 P1 dichiarati); percorso 7,8 → 9,5, nessun difetto di prodotto aperto; pubblicazione **online** dal 19/12 13:40, ultimo redeploy 16:01 (revisione 18: legenda, riapertura, icona Inquadra; deployment `d584f3b8`, verifica 28/28; revisione 17: fix 3D Castello + rifiniture UI, `6f250c99`); il fix layout `3051a71` (controlli compatti in orizzontale) è in corso di redeploy |

## Requisiti

- **Node.js 22 o superiore** (`engines.node: ">=22"` in `package.json`): il backend locale usa il modulo integrato `node:sqlite`.
- **npm** con lockfile (`package-lock.json`).
- **Python 3 con Pillow** solo per rigenerare le foto (`npm run data:photos`); non serve per avviare l'app.
- **Chromium di Playwright** (`npx playwright install chromium`) per i test end-to-end e per `npm run icons` (generazione delle icone PNG dal marchio SVG).

## Avvio locale

```bash
npm install
npm run dev          # interfaccia Vite su http://localhost:5173
npm run dev:api      # backend Node con watch su http://127.0.0.1:8787, in un secondo terminale
npm run serve        # backend Node su http://127.0.0.1:8787, senza watch
npm run test:unit    # 15 test unitari del motore orari
```

L'interfaccia funziona anche senza backend: legge il dataset statico e mostra mappa e schede. Senza backend restano inattivi solo valutazioni, segnalazioni e moderazione, e le relative chiamate a `/api` mostrano un messaggio di errore leggibile. In sviluppo Vite inoltra `/api` a `http://127.0.0.1:8787`, indirizzo configurabile con la variabile `API_TARGET`.

### Test end-to-end (Playwright)

I test sono configurati in `playwright.config.ts` e vivono in `tests/e2e/`. Servono i browser Playwright e una build di produzione, perché il server di test serve `dist/`:

```bash
npx playwright install chromium   # una volta sola: scarica il browser
npm run test:e2e                  # esegue prima la build (pre-hook) e poi i test
```

Playwright avvia da solo il backend di test su `http://127.0.0.1:8791` con `DATA_DIR=.tmp/e2e-data` e un `ADMIN_TOKEN` di test, quindi non serve tenere acceso `npm run dev:api`. La suite contiene 14 file: `app.spec.ts` (mappa, ricerca e filtri, scheda, tab, hash sconosciuto), `detail.spec.ts` (lightbox, tab, slider del voto, segnalazione, deep link), `a11y.spec.ts` (h1, nomi accessibili, contrasto calcolato, focus visibile, tablist, focus trap), `pwa.spec.ts` (manifest, service worker, offline, font locali), `responsive.spec.ts` (16 viewport da 320×568 a 2560×1440, foglio, orizzontale, resize, mappa 3D reale, credito dati), `theme.spec.ts` (tema automatico e cambio a runtime, scelta manuale e persistenza, contrasto dei token nei due temi, layout scuro), `three-d.spec.ts` (camera, rampa per altezza, rotazione mouse/tastiera, toast, round-trip con la scheda, tablet/orizzontale, tastiera e riduci-movimento), `ui.spec.ts` (segnaposto e area di tocco, transizioni, placeholder scuro), `map-colors.spec.ts` (palette colorata e 3D a pixel), `landmarks3d.spec.ts` (monumenti 3D: posizione a pixel, GLB, fallback), `attribution.spec.ts` (credito dati senza cerchio «i»: 3 link, contrasto, toast/colonna/errore), `hardening.spec.ts` (ricerca tollerante e filtri coerenti Mappa/Aperto, privacy/copy/miniature; nella revisione 15 apre tutti i gruppi Info), `api.spec.ts` (validazione, limiti, moderazione, worker e CSP) e `admin.spec.ts` (login e moderazione dall'interfaccia). Gli esiti sono registrati in `docs/QA.md`. I test che dipendono dalla rete (mappa 3D, tessere) si saltano con motivazione esplicita se `tiles.openfreemap.org` non è raggiungibile. Il backend Cloudflare (Pages Functions + D1) ha una verifica dedicata: `npm run test:worker` (50 controlli su `wrangler pages dev` con D1 locale, chiavi Turnstile di test e bundle di produzione delle Functions; nessun account richiesto). Il repository include anche `.github/workflows/ci.yml`: a ogni push esegue unit, `notices:check`, build, `test:worker` e la suite E2E su GitHub Actions; **nessun deploy automatico**.

Comandi disponibili:

| Comando | Cosa fa | Stato verificato il 18/12/2026 |
| --- | --- | --- |
| `npm install` | Installa le dipendenze | Eseguito |
| `npm run dev` | Avvia Vite (porta 5173) con proxy `/api` verso `http://127.0.0.1:8787` | Avviato: Vite serve l'app; le funzioni che chiamano `/api` richiedono il backend acceso |
| `npm run dev:api` | Avvia il backend in watch mode con `tsx` | Eseguibile; la moderazione richiede `ADMIN_TOKEN`, altrimenti `/api/admin/*` risponde 503 |
| `npm run serve` | Avvia il backend Node | Eseguibile con le stesse condizioni di `dev:api` |
| `npm run build` | Typecheck e build di produzione | Verde (revisione 20): **build di deploy** (con `VITE_TURNSTILE_SITE_KEY`) `index-CloZo5YL.js` 1.453.776 B (gzip 400.789), `index-D0vw3OQF.css` 125.104 B (gzip 20.970), precache 25 voci / 2.396,21 KiB (log); **build di test** (senza sitekey, E2E/CI) `index-XzbU6g0m.js` 1.453.752 B (gzip 400.767), stesso CSS, precache 25 voci / 2.396,19 KiB. Worker MapLibre 525 kB, chunk 3D fuori precache (`three.core` 371 kB, `three.module` 331 kB, `GLTFLoader` 44 kB raw), 5 modelli **GLB 1.062.784 B / 16.920 tri** (Castello 259.548 B, Duomo 45.892 B, Diamanti 461.392 B, Ragione 114.936 B, Municipale 181.016 B) + `models-src` 4,5 MB, manifest 5.631 B con `sha1`, stili mappa 60,5 kB ciascuno, font, icone, `og-image.png`, `_headers` e `_routes.json` |
| `npm run typecheck` | Solo `tsc --noEmit` | Verde il 18/12/2026 |
| `npm run test:unit` | Test del motore orari con `tsx --test` | **15 test su 15 superati** |
| `npm run test:e2e` | Build (pre-hook `pretest:e2e`) e test Playwright | Eseguito: 203 test (14 file) sui profili `mobile`, `desktop` e `api`, **203/203 passed** (8,3 min, build 19/12 16:02 **senza sitekey**; 203 test invariati; `landmarks3d.spec.ts` auto-coerente su sha1/tris/bounds (nessun file di test modificato in rev20); su build con sitekey il test del modulo segnalazioni fallisce per Turnstile attivo: non è un bug, l'E2E va eseguita senza `VITE_TURNSTILE_SITE_KEY`); includono `ui.spec.ts` (segnaposto/transizioni, placeholder piatto, foglio solido), `map-colors.spec.ts` (palette colorata e 3D a pixel), `landmarks3d.spec.ts` (monumenti 3D Blender/Three: posizione a pixel, GLB, fallback), `hardening.spec.ts` (ricerca/filtri coerenti, privacy/copy/miniature, gruppi Info) e `detail.spec.ts` (gruppo «Segnala un problema»); dettaglio in `docs/QA.md` §9 e §14–§21 |
| `npm run test:worker` | Avvia `wrangler pages dev` con D1 locale e verifica il backend Cloudflare | **50/50** verifiche: contratto API (voti, segnalazioni, moderazione), rate limit atomico (40/ora, 6/ora, 10/15 min su tutte le rotte admin con reset dopo login valido e `ADMIN_TOKEN` ≥ 24 caratteri; 12 report paralleli → 6+6; 60 voti paralleli → 40+20; tetto 60/ora per rete; 3 nuovi controlli SEC-01), Turnstile (passa/rifiuta/mancante; fail-open senza secret), privacy (contatto cancellato; nessun IP in chiaro nel DB), retention 180 giorni, bundle Functions |
| `npm run dev:worker` | Backend Cloudflare in locale (porta 8793, D1 in `.tmp/pages-state`) | Richiede `npm run db:migrate:local` la prima volta; utile per provare le Functions senza account |
| `npm run db:migrate:local` / `db:migrate:remote` | Applica `migrations/0001_init.sql` a D1 locale / remoto | Locale eseguito; il remoto richiede l'account Cloudflare e il `database_id` in `wrangler.toml` |
| `npm run notices` | Rigenera `THIRD_PARTY_NOTICES.txt` e la copia in `public/` | Eseguito: 49 pacchetti, 99 KB |
| `npm run deploy:preflight` | Controlli prima del deploy (notice, build, `database_id` D1, autenticazione wrangler); non stampa segreti | Eseguito: si ferma correttamente finché `database_id` è il placeholder, con i passi da seguire |
| `npm run deploy:pages` | Preflight + `wrangler pages deploy` | Eseguito il 19/12/2026 16:01 (deployment `d584f3b8`; 6 file; `publish:verify` 28 PASS / 0 FAIL / 0 SKIP; prima 13:40 `6f250c99`) |
| `npm run publish:check` | Controlli di pre-pubblicazione senza side effect | Eseguito: ok (nessuna credenziale richiesta) |
| `npm run publish:dry` | Simula l'intero percorso di `publish` senza creare nulla | Eseguito: ok senza auth (auth → D1 → migrazioni → Pages → Turnstile → segreti → build → deploy → verify) |
| `npm run publish` | Percorso unico di pubblicazione (runbook: `docs/PUBLISH_RUNBOOK.md`) | Eseguito il 19/12/2026 13:40 e 16:01 (auth → D1 → migrazioni → Pages → Turnstile → segreti → build → deploy → verify; deployment `d584f3b8`; prima `6f250c99`) |
| `npm run publish:verify` | Verifica HTTP post-deploy (`scripts/verify-deploy.mjs`) | Eseguito sul sito online: **28 PASS / 0 FAIL / 0 SKIP** (in locale, senza dominio: 21 PASS / 7 SKIP) |
| `npm run photos:thumbs` | Rigenera le miniature 160 px in `public/photos/*-160.webp` | Eseguito: 14 file, ~68 KB |
| `npm run notices:check` | Verifica che `THIRD_PARTY_NOTICES.txt` sia aggiornato (senza riscriverlo) | Eseguito: 49 pacchetti, 99 KB |
| `npm test` | `test:unit` seguito da `test:e2e` | Esegue 15 test unitari e poi la suite end-to-end; richiede i browser Playwright installati |
| `npm run icons` | Genera icone PWA, `apple-touch-icon`, `favicon-32` da `public/favicon.svg` (Playwright/Chromium) | Eseguito: PNG 192, 512, maskable-512, 180 e 32 px presenti; `og-image.png` generata a parte con `.tmp/og.mjs` |
| `npm run data:photos` | Converte le foto originali in WebP e aggiorna il dataset | Richiede `research/photos/raw/` e Pillow |
| `npm run models` | Rigenera i 5 modelli 3D dei monumenti con **Blender 4.2 LTS** (headless) | Richiede `blender` nel PATH (4.2 LTS); riscrive `public/models/landmarks/*.glb`, `manifest.json` e `models-src/*.blend`; dettagli in `docs/LANDMARKS_3D.md` |

Nota tecnica: `node --test tests/unit/hours.test.ts` **non** funziona, perché il test importa `src/lib/time` senza estensione e Node non risolve il percorso da solo. Il comando corretto è `npm run test:unit` (che usa `tsx`). Anche i test end-to-end hanno un prerequisito poco ovvio: senza `npx playwright install chromium` falliscono subito con l'errore di browser mancante, e senza una build valida il server di test non trova `dist/`.

## Struttura del progetto

```text
.
├── data/
│   ├── venues.json        # dataset statico: sedi, orari, sale, servizi, fonti, foto, POI
│   └── landmarks.json     # footprint e altezze OSM dei 5 monumenti modellati in 3D (ODbL)
│   └── landmarks.json     # footprint e altezze OSM dei 5 monumenti modellati in 3D (ODbL)
├── docs/                  # architettura, schema dati, fonti, foto, servizi esterni, registro, note di rilascio
│   ├── PUBLISH_RUNBOOK.md # pubblicazione in un comando (npm run publish) e verifica post-deploy
│   └── reviews/           # audit indipendenti: QA, sicurezza, UX, performance, monumenti 3D, coerenza documentale, design review (BEFORE/AFTER)
├── functions/             # Pages Functions (/api/*) per Cloudflare: api/[[path]].ts + _lib/core.ts (D1, Turnstile, rate limit, retention)
├── migrations/            # migrazioni D1: 0001_init.sql
├── models-src/            # sorgenti Blender (.blend) dei 5 monumenti 3D
├── scripts/blender/       # build_landmarks.py: modellazione procedurale con Blender 4.2 LTS
├── scripts/build-monument-masks.mjs # genera src/data/monument-masks.json da data/landmarks.json (npm run masks)
├── public/
│   ├── icons/             # icone PWA: 192, 512 e maskable-512 px
│   ├── photos/            # 39 file WebP: 13 immagini in tre misure (160, 640 e 1200 px)
│   ├── fonts/             # Inter e Instrument Serif (woff2, subset latino) + licenze OFL
│   ├── favicon.svg        # marchio originale (sorgente delle icone)
│   ├── map-style.json     # stile cartografico MapLibre in stile Apple Mappe
│   ├── map-style-dark.json # variante notturna (generata da scripts/build-map-style-dark.mjs)
│   ├── models/landmarks/  # 5 GLB (Castello, Duomo, Diamanti, Ragione, Municipale) + manifest.json + attribuzione ODbL
│   ├── _headers           # header di sicurezza/cache per Cloudflare Pages (CSP con Turnstile)
│   ├── _routes.json       # solo /api/* alle Functions; statici dalla piattaforma
│   ├── THIRD_PARTY_NOTICES.txt # copia servita delle notice (generata)
│   └── og-image.png       # anteprima social 1200×630
├── research/              # materiale di ricognizione: foto originali, note, esiti del geocoding
├── scripts/               # icone, derivati e miniature delle foto, misure, smoke test, screenshot, check-worker, deploy-pages, cloudflare-publish/verify-deploy, notice, build-map-style-dark
├── .github/workflows/ci.yml # CI: unit, notice, build, Worker+D1, E2E (nessun deploy)
├── wrangler.toml          # configurazione Cloudflare Pages + binding D1 (database_id da impostare dopo la creazione)
├── .env.example           # variabili per il deploy (nessun valore reale)
├── THIRD_PARTY_NOTICES.txt # licenze di terze parti (generato da npm run notices)
├── src/
│   ├── components/        # mappa, barra superiore, schede, pannelli, moduli
│   ├── data/dataset.ts    # caricamento tipizzato di venues.json
│   ├── data/monument-masks.json # maschere building-3d dei 5 monumenti (14 poligoni; generato da npm run masks)
│   ├── lib/               # orari, tempo, routing, API, geometria, formattazione, stile mappa
│   ├── pages/             # InfoPage e AdminPage
│   ├── styles.css         # design system v3 «Quiet map» e stili base
│   ├── styles-detail.css  # dettaglio sede (importato da VenueDetail)
│   ├── styles-info.css    # pagina Info (importato da InfoPage)
│   ├── styles-admin.css   # pannello moderazione (importato da AdminPage)
│   ├── lib/map3d.ts       # vista 3D: cielo, luce, estrusione edifici
│   └── types.ts           # tipi condivisi del dataset
├── server/                # backend locale: HTTP e schema SQLite
├── tests/
│   ├── unit/              # test del motore orari (tsx + node:test)
│   └── e2e/               # 14 spec Playwright: app, detail, a11y, pwa, responsive, theme, three-d, ui, map-colors, landmarks3d, attribution, hardening, api, admin
├── index.html             # documento HTML, manifest, meta e fallback noscript
├── playwright.config.ts   # profili mobile/desktop/api, server di test su porta 8791
├── vite.config.ts         # Vite, React, PWA/Workbox, proxy API
├── LICENSE                # testo della licenza MIT
├── docs/BRAND.md          # marchio, palette, tipografia, file generati
├── docs/QA.md             # verifiche, misure, difetti corretti, limiti
├── MASTER_REVIEW.md       # revisione indipendente e punteggio di approvazione
└── package.json
```

Il dataset è **statico e versionato**: l'app non interroga il sito dell'università a runtime. Gli orari, le sale e i servizi sono trascritti dalle fonti ufficiali e congelati in `venues.json`; solo valutazioni e segnalazioni passano dalle API dinamiche.

## Stack

| Livello | Tecnologia | Perché |
| --- | --- | --- |
| Interfaccia | React 19 + TypeScript | Componenti tipizzati, nessun framework CSS |
| Build | Vite 8 | Avvio rapido, build ES2022, proxy `/api` in sviluppo |
| Mappa | MapLibre GL JS 6 | Mappa vettoriale senza chiavi API |
| Stile mappa | `public/map-style.json` (54 layer + 7 applicativi, ispirato ad Apple Mappe) su tessere OpenFreeMap | Gratuito e senza token; palette e gerarchia personalizzate; dati © OpenStreetMap contributors |
| Marchio e tipografia | SVG originale + Inter e Instrument Serif auto-ospitati (SIL OFL) | Identità riconoscibile, resa uguale su ogni sistema, nessun CDN di font |
| PWA | `vite-plugin-pwa` + Workbox | Cache dell'app, fallback offline e aggiornamento automatico |
| Backend locale | Node 22 + `node:sqlite` | Un solo processo, database locale, nessuna dipendenza esterna; in produzione è previsto Workers + D1 |
| Deploy previsto | Cloudflare Pages + Workers + D1 | Costo ricorrente zero entro i limiti gratuiti |

La mappa non richiede chiavi: lo stile è un file locale (`/map-style.json`) che usa le tessere vettoriali di OpenFreeMap (`https://tiles.openfreemap.org/planet`) e i glifi (`Noto Sans`) dai server di OpenFreeMap. Il credito dati è una riga statica sempre visibile (`.map-credit`: `© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap`, tre link, 11 px), senza il cerchio «i» di MapLibre: in overlay lascia il posto al toast 3D per 2,8 s e torna dopo, in colonna resta visibile; in caricamento/errore il credito è nell'avviso. La vista 3D usa il layer `building-3d` con le altezze dei dati cartografici: dettagli in [`research/map/MAP_STYLE_NOTES.md`](research/map/MAP_STYLE_NOTES.md).

## Dati, orari e affidabilità

Le informazioni sono trascritte da tre fonti primarie. Il dataset è stato compilato il **10 dicembre 2026** e verificato il **15 dicembre 2026** (la pagina delle sale studio dichiarava «ultimo aggiornamento: 15/12/2026»); `meta.generatedAt` è allineato al 15/12/2026.

1. **Unife — Le sale studio di Unife** (pagina ufficiale, aggiornata al 15/12/2026 alla data della verifica): <https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio>
2. **MyBiblioUnife — schede delle biblioteche**: <https://biblioteche.unife.it/>
3. **MyBiblioUnife — aperture straordinarie delle festività natalizie**: <https://biblioteche.unife.it/SebinaOpac/news/aperture-straordinarie-festivita-natalizie/1116?locale=it>

Regole di calcolo, precedenze e casi limite sono descritti in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md); l'elenco puntuale delle fonti per sede è in [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md).

**Che cosa significa lo stato:**

| Stato mostrato | Significato |
| --- | --- |
| Aperto | Aperta adesso secondo l'orario pubblicato |
| Chiude a breve | Mancano 30 minuti o meno alla chiusura |
| Chiuso | Fuori orario, chiusa oggi oppure chiusura documentata; se nota è indicata la prossima apertura |
| Orario non indicato | La fonte non documenta l'orario per oggi (tipicamente un giorno festivo) |
| Orari da verificare | Il periodo di validità degli orari pubblicati è terminato |

**Gli orari possono cambiare** per festività, sessioni d'esame, lavori o decisioni dell'ente. L'app riporta solo ciò che è stato pubblicato e non corregge né interpreta le comunicazioni ufficiali. Prima di spostarti, controlla la pagina ufficiale: <https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio>. Le chiusure e le aperture straordinarie natalizie 2026/27 di Dipartimento di Giurisprudenza e Complesso di S. Maria della Consolazione sono state allineate all'avviso 1116 (25–27/12, 1–3/1, 6/1 per Giurisprudenza; 25–27/12, 1/1 e 6/1 per S. Maria).

### Come segnalare un orario errato

Ogni scheda prevede il modulo **«Segnala un'informazione errata»**: la segnalazione arriva alla moderazione e **non modifica da sola i dati ufficiali**, che vengono corretti solo dopo la verifica della fonte. Se il modulo non è raggiungibile (backend non avviato o rete assente), l'unico riferimento autorevole resta la pagina MyBiblioUnife indicata sopra.

Non è stato inventato alcun canale di contatto: il progetto non pubblica un indirizzo email finché non esisterà un recapito verificato e presidiato.

## Licenze

- **Codice**: licenza **MIT**, con testo completo in [`LICENSE`](LICENSE) e campo `license` di `package.json`. Copyright 2026 dei contributori di Ferrara Study Map.
- **Font**: Inter e Instrument Serif, SIL Open Font License 1.1; testi delle licenze in `public/fonts/OFL-Inter.txt` e `public/fonts/OFL-InstrumentSerif.txt`.
- **Foto**: immagini da Wikimedia Commons con licenze CC BY-SA 4.0, CC0 o pubblico dominio. Autore, licenza, collegamento alla pagina Commons e modifiche applicate sono elencati in [`docs/IMAGE_CREDITS.md`](docs/IMAGE_CREDITS.md) e nella scheda di ogni luogo. Le foto mostrano l'edificio che ospita la sede, non necessariamente la sala studio.
- **Dati cartografici**: © OpenStreetMap contributors (ODbL), tessere e stile © OpenFreeMap e © OpenMapTiles; credito dati statico sempre visibile nella mappa (`© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap`, tre link; nessun cerchio «i» da aprire).
- **Dati su orari e sale**: trascritti dalle pagine pubbliche dell'Università; restano di titolarità degli enti che li pubblicano.

## Privacy in breve

Nessun account, nessun cookie di profilazione e nessun tracciamento. Il server calcola un **hash con sale** dell'indirizzo IP del richiedente e lo conserva solo nella segnalazione, per limitare abusi: l'indirizzo in chiaro non viene salvato né registrato nei log dell'applicazione. L'unico cookie è quello tecnico di sessione della moderazione (`fsm_admin`), mai impostato per i visitatori. La geolocalizzazione viene richiesta solo quando si preme il pulsante «La mia posizione» e resta nel browser. Per valutazioni e segnalazioni viene conservato un identificativo casuale del dispositivo, non riconducibile alla persona, con l'unico scopo di impedire voti duplicati e consentire la modifica del proprio voto.

## Cosa non è stato verificato

Questa è la parte più importante da leggere con attenzione:

- **Regole di accesso alle sale**: iscrizione, badge, prenotazione o limiti di ingresso non sono pubblicati per tutte le sedi. Dove la fonte non lo dice, la scheda riporta «Non indicato»; non è stato dedotto nulla.
- **Prese elettriche**: la disponibilità di prese non è documentata per nessuna delle 18 sedi.
- **Politica nei giorni festivi**: le fonti non dichiarano in modo univoco se una sede chiuda o apra con orario ridotto nei festivi; il motore tratta questi giorni come «orario non indicato».
- **Affollamento e posti liberi**: non esistono dati pubblici in tempo reale; l'app non li stima.
- **Foto**: per 8 sedi non è stata trovata un'immagine con licenza libera e verificabile; le foto disponibili ritraggono gli edifici, non gli interni delle sale.
- **Test su dispositivo fisico**: non è stata eseguita una prova su iPhone o Android reali; layout, safe area e installazione PWA sono verificati solo a livello di codice, di build e con misure DOM in Chromium headless, non con un'installazione vera. Anche la vista 3D non è stata provata su GPU o telefoni reali: prestazioni e consumi non sono misurati.
- **Verifica visiva umana**: le schermate sono state valutate con misure (geometria, contrasto calcolato, computed style) e artefatti PNG, non con un giudizio visivo umano sistematico; cfr. `docs/QA.md` §1 e `MASTER_REVIEW.md`.
- **Copertura dei test end-to-end**: 14 file, 203 test su Chromium headless (profili `mobile`, `desktop`, `api`; includono `ui.spec.ts` per segnaposto/area di tocco, transizioni e placeholder scuro, `map-colors.spec.ts` per palette colorata, contrasto etichette e 3D misurato a pixel, `landmarks3d.spec.ts` per i monumenti 3D: posizione a pixel, validità GLB, fallback, e `attribution.spec.ts` per il credito dati: niente cerchio i, 3 link, contrasto, toast/colonna/errore, `hardening.spec.ts` per ricerca/filtri coerenti, privacy/copy/miniature — nella revisione 15 apre i gruppi Info, `detail.spec.ts` apre «Segnala un problema»); nessuna esecuzione su WebKit o Firefox, nessun test con screen reader o axe, nessuna prova su hardware fisico. La matrice responsive copre 16 viewport da 320×568 a 2560×1440.
- **Design review indipendente (19/12/2026)**: BEFORE 6,5/10 prodotto e 5,5/10 «non sembra generato» (header 226 px/26,8%, Info 10 sezioni/998 parole/5,74 schermate, dettaglio 3,16 schermate, 20 blur, 41 ombre, 12 gradienti, serif in 7 ruoli, 18 pillole piene, card 105,8 px) → AFTER **8,5/10 prodotto e 8/10 «non-sembra-generato»**, APPROVATO per la pubblicazione con 3 P1 e 2 P2; i 3 P1 e il P2 del credito con POI sono applicati in build 01:48; in revisione 17 anche P2 #5 (igiene token/CSS, 12 px su brand-sub/tab/3D, «Aperto adesso» compatto con 0 sedi, focus ring canvas, «Dove studiare»); restano P3 opzionali (`docs/reviews/DESIGN_REVIEW_BEFORE.md`, `DESIGN_REVIEW_AFTER.md`, indice in `docs/reviews/README.md`).
- **Fix 3D zona Castello e stato monuments (19/12/2026, revisione 17)**: l'estrusione generica `building-3d` è ora mascherata sui 5 monumenti (45 edifici OSM spenti; niente z-fighting) e portale/ponte del Castello sono sul lato sud-ovest; restano aperti P2/P3 dell'audit: Diamanti sul footprint reale (D2), portale/finestre Municipale (D4), tetti su OBB Duomo/Ragione (D5), metrica/torri (P3).
- **Audit indipendenti (18/12/2026)**: QA revisione 12 **9,5/10** (0 P0/P1/P2); sicurezza **0 P0/P1** (SEC-01/02 chiusi in revisione 13; restano P3 documentati); UX **8,2/10 con riserve** (3 P1 chiusi in revisione 13; restano P2: mappa non protagonista su telefoni bassi, tap area link credito, empty «Aperto» tagliato, scoperta monumenti 3D, focus canvas); performance **0 P0** (compressione GLB da verificare post-deploy); monumenti 3D **6,5/10** — P1 (a) maschera `building-3d` e P2 D3 portale/ponte Castello **risolti in revisione 17**; restano P1 (b) Diamanti sul footprint reale, D4/D5 e P3. Indice in [`docs/reviews/README.md`](docs/reviews/README.md).
- **Backend e moderazione**: il server esiste e risponde in locale, ma non è stato provato sotto carico né su Cloudflare; i limiti di frequenza e l'anti-voto-duplicato sono implementati, non verificati in condizioni reali. Il voto viene arrotondato a mezzo punto (0,5): le medie mostrate hanno un decimale, non due.
- **Qualità dei dati**: alcune coordinate sono state geocodificate automaticamente e possono cadere sul civico o sul complesso invece che sull'ingresso esatto; i dettagli sono in `docs/DATA_SOURCES.md`.

## Documentazione

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — architettura frontend, modello dati, logica degli orari, PWA, backend, accessibilità e prestazioni.
- [`docs/DATABASE.md`](docs/DATABASE.md) — schema logico, tipi, vincoli, indici, migrazioni e differenze tra dataset statico e database dinamico.
- [`docs/DEVELOPMENT_LOG.md`](docs/DEVELOPMENT_LOG.md) — cronologia tecnica del lavoro, correzioni applicate e verifiche eseguite.
- [`docs/RELEASE_NOTES.md`](docs/RELEASE_NOTES.md) — contenuto della versione 1.1.0 (restyling, mappa 3D, logo, font, layout adattivo), dati inclusi e limiti noti.
- [`docs/BRAND.md`](docs/BRAND.md) — marchio, costruzione, palette, varianti, tipografia e file generati.
- [`docs/QA.md`](docs/QA.md) — verifiche eseguite, matrice 16 viewport, contrasto misurato, difetti trovati e corretti, limiti residui.
- [`research/map/MAP_STYLE_NOTES.md`](research/map/MAP_STYLE_NOTES.md) — stile cartografico, palette, layer, vista 3D e come si modifica.
- [`research/notes/MAP_UX_RESEARCH.md`](research/notes/MAP_UX_RESEARCH.md) — ricerca su servizi comparabili, gap analysis e decisioni di design.
- [`MASTER_REVIEW.md`](MASTER_REVIEW.md) — revisione indipendente, punteggi e verdetto di approvazione.
- [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md) — fonte ufficiale per ogni sede, campi documentati e non, geocoding, verifiche mancanti.
- [`docs/IMAGE_CREDITS.md`](docs/IMAGE_CREDITS.md) — crediti fotografici, licenze, file sorgente e istruzioni per sostituire un'immagine.
- [`docs/EXTERNAL_SERVICES.md`](docs/EXTERNAL_SERVICES.md) — servizi esterni e limiti dei piani gratuiti.
- [`docs/PUBLISH_RUNBOOK.md`](docs/PUBLISH_RUNBOOK.md) — pubblicazione Cloudflare in un comando (`npm run publish`), verifica post-deploy e rollback.
- [`docs/reviews/README.md`](docs/reviews/README.md) — indice degli audit indipendenti (QA, sicurezza, UX, performance, monumenti 3D, coerenza documentale).
- [`FERRARA_STUDY_MAP_CHECKLIST.md`](FERRARA_STUDY_MAP_CHECKLIST.md) — checklist di verifica requisito per requisito, con stato reale e prove.
- [`LICENSE`](LICENSE) — testo della licenza MIT.

## Contribuire

Prima di modificare orari, indirizzi o servizi: aprire la fonte ufficiale, annotare URL e data di consultazione, aggiornare `data/venues.json` e aggiungere la fonte in `docs/DATA_SOURCES.md`. Non inserire stime: se un dato non è pubblicato, il valore corretto è «Non indicato».

Le modifiche al motore orari devono mantenere verdi i test (`npm run test:unit`) e rispettare la precedenza descritta in `docs/ARCHITECTURE.md`.
