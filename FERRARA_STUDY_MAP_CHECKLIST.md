# FERRARA STUDY MAP — Checklist di verifica

Verifica requisito per requisito rispetto al prompt master (`FERRARA_STUDY_MAP_PROMPT.txt`, v2.0) e alle direttive successive del committente. Data: **18 dicembre 2026**, versione **1.1.0** (build locale verde **19/12 00:03**, non pubblicata).

Legenda: **Fatto** = realizzato; **Verificato** = misurato/testato con prova riproducibile; **Non fatto** = assente o incompleto; **Non verificabile qui** = dipende da risorse esterne o da prove umane/fisiche non disponibili. Le prove rimandano a file e comandi; nessuna voce è dichiarata senza evidenza.

## A. Fase 1 — Analisi e pianificazione

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Analisi del dominio: dove studiare a Ferrara, fonti ufficiali | Fatto | `docs/DATA_SOURCES.md`, `research/geo/SOURCES.md`, `research/notes/` |
| Analisi servizi comparabili (mappe, atenei, occupazione) | Verificato | `research/design/COMPARISON.md`, `research/design/PATTERNS.md`, sintesi in `research/notes/MAP_UX_RESEARCH.md`; 7 servizi, URL consultati il 16/12/2026; limiti dichiarati (nessuna visione) |
| Gap analysis e strategia di restyling | Verificato | `research/notes/MAP_UX_RESEARCH.md` §3–4 (16 decisioni tracciate) |
| Ricerca UX/UI dedicata (richiesta del committente) | Verificato | `research/notes/MAP_UX_RESEARCH.md` + `research/design/*` |
| Piano di lavoro e ruoli | Fatto | `docs/DEVELOPMENT_LOG.md`, task condivisi della sessione |

## B. Fase 2 — Ricerca sedi e orari

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| 18 sedi censite (biblioteche, dipartimenti, poli, sedi esterne) | Verificato | `data/venues.json`: 18 sedi, 1.635 posti; `docs/DATA_SOURCES.md` |
| Orari settimanali, periodi, chiusure, aperture straordinarie | Verificato | Dataset + `src/lib/hours.ts`; 15/15 test unitari |
| Chiusure natalizie 2026/27 di Giurisprudenza e S. Maria | Fatto (18/12/2026) | Aggiunte in `data/venues.json` (`hours.closures`); `docs/DATA_SOURCES.md` |
| URL ufficiale valido | Fatto (18/12/2026) | `…/article/le-sale-studio-di-unife/sale-studio` in dataset, fonti e documenti; vecchio URL rimosso da 41 riferimenti |
| Nota avviso 1116 corretta (orari nel testo, non solo locandina) | Fatto | `data/sources.json`; `docs/DATA_SOURCES.md` |
| Nessun dato inventato; «Non indicato» dove non documentato | Verificato | Campi `unknown` per accesso/prese; testi «Non indicato» in UI; `docs/DATA_SOURCES.md` §limiti |
| 6 POI di riferimento (revisione 14) | Verificato | Duomo, Castello Estense, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale, Stazione in `data/venues.json`; Lidl rimosso su richiesta; coordinate dei 3 palazzi = footprint OSM dei modelli 3D; `hardening.spec.ts` |
| Extra (6 spazi comunali) valutati e esclusi con motivazione | Verificato | `research/notes/EXTRA_VENUES_DECISION.md` |
| Data di riferimento coerente (compilato 10/12, verificato 15/12, `generatedAt` 15/12) | Fatto | Dataset 1.1.0, `docs/DATA_SOURCES.md`, `README.md` |

## C. Fase 3 — Foto e licenze

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Foto verificate con licenza libera (solo Wikimedia Commons) | Verificato | 13 soggetti, 39 WebP (160 + 640 + 1200 px); `research/photos/PHOTOS.json`, `docs/IMAGE_CREDITS.md` |
| Attribuzione e modifiche nella scheda di ogni luogo | Verificato | Crediti su hero, dettaglio «Crediti della foto», `docs/IMAGE_CREDITS.md` |
| Nessuna immagine da fonti non licenziate (bibliofe/Unife escluse) | Fatto | `research/photos/PHOTO_NOTES.md` |
| Verifica contenuto immagini | Non verificabile qui | Nessun input immagini: 5 record a confidenza «media»; limite dichiarato in `PHOTO_NOTES.md` §0/§12.5 e `docs/QA.md` |

## D. Fase 4 — Architettura, UI/UX, restyling

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Architettura documentata (frontend, dati, orari, PWA, backend, sicurezza, accessibilità, prestazioni) | Verificato | `docs/ARCHITECTURE.md` |
| Schema dati e database | Verificato | `docs/DATABASE.md`; `server/db.ts` |
| **Palette/identità** coerente, contrasto, toni desaturati | Verificato | Token in `src/styles.css`; contrasto misurato su 5 viste, 0 violazioni, minimo 4,80:1 (`docs/QA.md` §5); `docs/BRAND.md` |
| **Mappa** stile Apple Mappe: edifici, strade, parchi, verde, acqua, etichette, gerarchia | Verificato | `public/map-style.json` (54 layer + 7 applicativi = 61 nell'istanza), `research/map/MAP_STYLE_NOTES.md`; rendering verificato con query sui layer (272 edifici, 22 acqua, 3 parchi, 171+610+214+172 strade, 9 ferrovie); etichette mappa tutte ≥ 5,2:1 |
| **Mappa 3D** (richiesta esplicita del committente) | **Verificato e completato** (revisione 5) | Pulsante con etichetta visibile «3D» (64×44); pitch 57°, bearing −21°, zoom 15,2; `building-3d` con **rampa di colore per altezza reale** (`render_height`) e gradiente verticale, luce 0,90/0,72, cielo chiaro/scuro; edifici: 276 (1440×900), 198 (768×1024), 184 (390×844), 166 (320×568), 149 (844×390), 76 (568×320); ritorno a pitch 0/bearing 0/layer `none`; gesti verificati: due dita (touch), **Ctrl + trascina** o tasto destro (mouse), **Maiusc + frecce** (tastiera) — Maiusc + trascina NON ruota (toast corretto); modalità scura; marker in 3D → scheda → 3D ancora attiva; tastiera e riduci-movimento; test `three-d.spec.ts` (6×2) + 2 in `responsive.spec.ts`; `research/map/MAP_STYLE_NOTES.md` §4, `docs/QA.md` §12 |
| **Logo originale** (icona + lockup, chiaro/scuro, integrato) | Verificato | `BrandMark` (tile/mono), favicon, icone PWA, apple-touch, `og-image.png`; **tessera chiara `#b54c31→#9a3b26→#7a2c1b` e scura `#c96243→#b24a30→#983c26`** via token `--brand-*`, simbolo crema `#fbf4e6` (4,90–6,37:1), variante `mono` `currentColor`; favicon/icone restano chiare (nota); `docs/BRAND.md`; `AppBar`/`InfoPage` |
| **Layout** ordinato, gerarchia, spaziature, componenti, mappa+UI armonici | Verificato | `src/styles.css` riscritto; `docs/QA.md` §4 (16 viewport, 0 overflow, 0 sovrapposizioni); foglio di default a peek (324 px di mappa a 390×844); hero desktop 860×484 con titolo y 508, stato 589, azioni 625 e segmentato 693 entro la piega; prima scheda intera a ogni viewport |
| **Tipografia** moderna e coerente, gerarchia chiara, nessun font straniero | Verificato | Inter + Instrument Serif (OFL, auto-ospitati), preload; **scala chiusa a 8 dimensioni** (11/13/15/16/17/22/28/36 px, token `--fs-*`), minimo 11 px; **raggi chiusi a 6 valori** (10/12/16/22/28/999 px, token `--radius-*`); `docs/BRAND.md` §6, `docs/QA.md` §8 |
| **Layout adattivo a tutti i telefoni/PC/monitor** (direttiva del committente) | Verificato | Due modalità (overlay / colonna) decise dallo spazio; 16 viewport 320×568→2560×1440; orizzontale; resize a runtime; nessuna funzione nascosta; `tests/e2e/responsive.spec.ts`, `docs/QA.md` §4 |
| UI interamente in italiano, date/ore italiane, fuso Europe/Rome, voto con virgola in UI e numero in DB | Verificato | Testi UI; `format.ts`; `hours.ts`; test unitari |
| Impaginazione responsive senza dipendere da un modello | Verificato | `initialSnap()` e media query per spazio; nessun riferimento a device specifici nel codice |
| **Tema chiaro e scuro automatico** dal dispositivo + scelta manuale, marchio su entrambi i fondi | **Verificato** | `src/lib/theme.ts`: `auto` (default, `prefers-color-scheme`, cambio a runtime) / `light` / `dark`; Info → «Aspetto» (chip 44 px, `aria-pressed`, nota `aria-live`); `localStorage['fsm-theme']`; mappa scura dedicata (`map-style-dark.json`, 54 layer), palette scura di marker/etichette, scena 3D scura, logo scuro, icone MapLibre schiarite; contrasto: chiaro 0 fail min 4,80, **scuro 0 fail min 6,32**, etichette mappa scure 8,24–14,93; test `theme.spec.ts` (5×2); `docs/QA.md` §11, `docs/BRAND.md` §3 |

## E. Fase 5 — Sviluppo locale

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Build di produzione | Verificato | `npm run build`: tsc 0 errori, `vite build` verde; `dist/` aggiornata il 18/12/2026 (build 19/12 00:03) |
| PWA installabile: manifest, service worker, icone, offline shell | Verificato in Chromium | `tests/e2e/pwa.spec.ts` (manifest, icone, SW, offline, font); precache 22 voci uniche (~2.611,10 KiB effettivi, incl. 3 icone app ~249 KB; log build: 25 voci / 2.367,96 KiB); `docs/QA.md` §2 |
| Funzioni: mappa, ricerca, filtri, elenco, scheda, orari, stato live, preferiti? (non previsti), geolocalizzazione su consenso, indicazioni, condivisione, rating, segnalazione, admin | Verificato | `tests/e2e/app.spec.ts`, `detail.spec.ts`, `admin.spec.ts`; `docs/QA.md` §7 |
| Accesso moderazione dalla UI | Verificato | Bug GET/POST corretto; `admin.spec.ts` 2/2 (login errato, valido, elenco, accetta/scarta) |
| Backend locale: API, DB SQLite, limiti, sessioni, CSP, header | Verificato | `tests/e2e/api.spec.ts`; `curl`; `docs/QA.md` §3 |
| Foto tocco per ingrandimento (lightbox) | Verificato | `.hero-zoom` → `.lightbox` con focus trap; `detail.spec.ts` |
| Tocco sul marker apre il pannello corretto | Verificato | Layer `venues-points` hit area 9 px; marker + scheda; selezione POI; `docs/QA.md` §7 |
| Elementi touch adeguati (≥ 44 px) | Verificato | Matrice 16 viewport: minimo 44×44 su `.tab`, `.chip`, `.icon-btn`, `.sheet-grip`, zoom 44×44, credito dati statico con link inline (esente da 44 px, WCAG 2.5.8), clear ricerca 44×44, 3D 64×44; nessuna eccezione; `docs/QA.md` §4 |
| Nessuna regressione funzionale dopo il restyling | Verificato | Suite E2E completa (**14 file, 203 test, 203/203 passed**, build 19/12 00:03) + **50/50 verifiche Worker+D1** (`npm run test:worker`) + 15/15 unitari; esito in `docs/QA.md` §9 e §13–§18 |

## F. Fase 6 — Test e cicli di miglioramento

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Test unitari motore orari | Verificato | 15/15 (`npm run test:unit`) |
| Test E2E: mappa, ricerca, filtri, scheda, tab, hash, deep link | Verificato | `app.spec.ts`, `detail.spec.ts` |
| Test accessibilità (h1, nomi, contrasto, focus, tablist, focus trap) | Verificato | `a11y.spec.ts` (nessun `test.fail` residuo) |
| Test PWA (manifest, SW, offline, font) | Verificato | `pwa.spec.ts` |
| Test responsive (16 viewport, orizzontale, resize, 3D, drag, errore tessere) | Verificato | `responsive.spec.ts` (42 test × 2 profili) |
| Test tema chiaro/scuro | Verificato | `theme.spec.ts` (5 test × 2 profili): automatico + cambio runtime, scelta manuale/persistenza, 23 coppie di contrasto, layout scuro 6 viewport + dettaglio/Info, F1 con bundle ritardato |
| Test 3D dedicati | Verificato | `three-d.spec.ts` (6 test × 2 profili): camera/rampa/ritorno, rotazione mouse+tastiera, toast/sovrapposizioni a 390, round-trip con la scheda, 768×1024 e 568×320 (toast vs controlli e credito dati), tastiera + riduci-movimento |
| Test API (validazione, limiti, moderazione, worker/CSP) | Verificato | `api.spec.ts` |
| Test admin UI | Verificato | `admin.spec.ts` |
| Test backend Cloudflare (Pages Functions + D1) | Verificato | `npm run test:worker` → **50/50** su `wrangler pages dev` + D1 locale: contratto API (voti, segnalazioni, moderazione, cookie), rate limit atomico (12 report paralleli → 6+6; 60 voti paralleli → 40+20), tetto 60/ora per rete, **rate limit admin 10/15 min su tutte le rotte admin + reset dopo login valido (3 nuovi check SEC-01)**, Turnstile (passa/rifiuta/mancante; fail-open senza secret), privacy (contatto cancellato; nessun IP in chiaro nel DB), retention 180 giorni, bundle Functions; `scripts/check-worker.mjs` |
| Segnaposto e area di tocco su telefono | Verificato | `MapCanvas.tsx`: raggio 10,5 (13 selezionato), alone 16/21, bordo 2,8, etichette 11,5–15 px, area di tocco **52×52 px** con scelta del più vicino; desktop invariato (7/9, 20×20); `ui.spec.ts`: tocco a `25 px apre, clic desktop a `30 px no |
| Transizioni e UI moderna | Verificato | Foglio in vetro, pillola tabbar animata, cursore scorrevole nel segmentato, hover lift, ingresso scheda (`detail-in` + `hero-in` + `rise-in`), `dot-pulse`, `zoom-in`, `toast-in`; riduci-movimento/trasparenza; `ui.spec.ts` |
| Placeholder foto nel tema scuro | Verificato | Token `--photo-empty-*` scuri; icona `#e08a6c` su `#33251e` → contrasto ≥ 4,5:1 (5,5:1); `ui.spec.ts` legge il CSS reale |
| Mappa colorata (revisione 10) | Verificato | Acqua `#9fd0ec`/`#12465f`, parchi `#c3e0ad`/`#1a3a27`, edifici `#f0d6b4`/`#3d3229`, strade ambra `#f9d38f`/`#8a6a36`, POI colorati per categoria (`match` su `class`), etichette colorate con alone; contrasto etichette 6,04–12,29 chiaro / 9,66–14,93 scuro; `validateStyleMin` 0 errori; `map-colors.spec.ts` + `.artifacts/restyle/rev10-*.png` |
| 3D visibile (revisione 10) | Verificato | Rampa terracotta `#fbe7c8→#9c4a24` / `#7a5236→#f5b273`, altezza `max(7, render_height×1,4)` (esagerazione dichiarata), opacità 1, luce 1,0/0,9, cielo `#a9ccea`/`#0a1524`; pixel terracotta 2D 0,07% → 3D 16,7% (390 chiaro), 10,5% (1440 chiaro), 44,6%/43,0% (scuro); 184/276 edifici, pitch 57°, zoom ≥ 15,2; `map-colors.spec.ts` |
| Monumenti 3D (revisione 11) | Verificato | 5 monumenti modellati con **Blender 4.2.3 LTS** (`scripts/blender/build_landmarks.py`, sorgenti `models-src/*.blend`, GLB in `public/models/landmarks/`, 23.700 tri, 1,60 MB) da footprint/altezze OSM (`data/landmarks.json`); resi con Three.js in custom layer MapLibre (`landmarks-3d`) solo in 3D, lazy load, fallback; `landmarks3d.spec.ts` 2×2: 3.412–3.716 px di differenza a 1440 e 2.576–2.763 a 390 a seconda di frame/timing (sonda QA/lead vs revisore §15; il test asserisce ≥1.600 / ≥800; on/on2 = 0), Castello 74k px a zoom 17,2, GLB validati, fallback ok; `docs/LANDMARKS_3D.md` |
| Prima scheda intera su telefoni con «Chiude presto» | Verificato | Fix solo sulla scheda (sheetTop/header invariati): `@media (max-width: 412px)` `.card` padding 9 px e `.card-foot` margin-top 4 px → 360–400: body 133,4 ≥ card max 131,3; 412: 105,8; 413+: invariato. `@media (max-width: 359px)`: a 320 nascosto l'orario dettagliato nel piè (resta pillola + posti) + gap 4×6 → body 117,2 ≥ card max 107,6. Probe 12 viewport: `firstFits` e `fitsAll` ovunque, sheetTop invariati; suite 199/199 all'epoca (oggi 203/203 su 14 file, build 19/12 00:03) |
| Credito dati senza cerchio «i» (revisione 12) | Verificato | Rimosso il controllo attribuzione MapLibre (nessun `.maplibregl-ctrl-attrib` / `-button`); riga statica `.map-credit` con `© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap` (3 link, `target=_blank rel=noopener`, `role=note`, 11 px, vetro); overlay: in basso a sinistra sopra il foglio (390: 10–360 × 523–544; 320/360/375: 2 righe), nascosta durante il toast 3D (2,8 s) e in loading/errore (credito nell'avviso); colonna: in basso a destra (1440: 1076–1426 × 867–888; 768: 416–754 × 976–1012), visibile anche durante il toast; contrasto 9,3:1 chiaro / 10,2:1 scuro; nessuna sovrapposizione in 15 viewport; `attribution.spec.ts` 2×2 = 4; suite 203/203 |
| Notice di terze parti | Verificato | `THIRD_PARTY_NOTICES.txt` + copia in `public/` (49 pacchetti, testi di licenza da `node_modules`, font OFL, dati OSM/OpenMapTiles/OpenFreeMap, foto Wikimedia); generato da `npm run notices`; `notices:check`; link in Info → Note legali |
| CI e preflight deploy | Verificato in locale | `.github/workflows/ci.yml` (unit, `notices:check`, build, Chromium, `test:worker`, E2E; nessun deploy automatico); `scripts/deploy-pages.mjs` (`deploy:preflight` verifica notice/build/`database_id`/auth, `deploy:pages` esegue il deploy); **pubblicazione in un comando** `scripts/cloudflare-publish.mjs` (`publish:check`/`publish:dry`/`publish`) + `scripts/verify-deploy.mjs` (`publish:verify`, 21 PASS / 7 SKIP in locale), runbook `docs/PUBLISH_RUNBOOK.md` |
| Privacy, retention, Turnstile, rate limit distribuito | Verificato (lato tecnico) | `functions/_lib/core.ts`: retention 180 giorni, contatto azzerato alla moderazione, Turnstile `siteverify`, `rate_events` su D1; privacy aggiornata in Info; resta la conferma dell'utente sul testo privacy |
| Cicli di correzione documentati | Verificato | `docs/QA.md` §3 (40 voci tra difetti dell'app, dati e test), `docs/QA.md` §18 (hardening revisione 13), `docs/DEVELOPMENT_LOG.md`; prima revisione MASTER 7,8/10 → correzioni D1–D16 → seconda revisione |
| **Hardening pre-pubblicazione (revisione 13)** | **Verificato** (build 19/12 00:03) | **SEC-01**: rate limit admin 10/15 min su **tutte** le rotte admin (`GET /api/admin/reports`, `POST /api/admin/reports/:id`, `POST /api/admin/session`, stesso bucket `admin:<ipHash>`), reset del bucket dopo un login valido, `ADMIN_TOKEN` ≥ 24 caratteri (Node allineato); worker **50/50** (3 nuovi check: limiter GET reports, token valido non bloccato, limiter moderazione). **SEC-02**: Info → Privacy riscritta (Cloudflare e Turnstile ricevono l'IP in chiaro; il DB conserva solo hash con sale: 24 h per il limite di frequenza, 180 gg nelle segnalazioni; voti anonimi con hash tecnico del dispositivo; cookie tecnico `fsm_admin`; titolare/contatti via issue GitHub); `RatingPanel` allineato. **SEC-04**: quota segnalazioni 6/ora consumata solo dopo validazione e Turnstile. **SEC-06**: cache in `_headers` per `/models/landmarks/*` (30 gg), `/fonts/*` (1 anno immutable), `/map-style*.json` (1 h), `/og-image.png` (7 gg), `THIRD_PARTY_NOTICES.txt` (1 gg), favicon/apple-touch (7 gg). **SEC-07**: header di sicurezza anche su `/api/*` (CSP `default-src 'none'`, HSTS, `X-Frame-Options DENY`, `Referrer-Policy`, `Permissions-Policy`, nosniff). **UX P1**: ricerca tollerante (accenti, categorie, sinonimi «aula/sala/studio/posti»), filtri coerenti Mappa/Aperto, nota POI Lidl, empty «Aperto» invariato. **PERF**: miniature 160 px (13 file, 68 KB; 10 richieste in lista ~50 KB invece di ~409 KB), preconnect `tiles.openfreemap.org`, GLB con timeout 20 s + `parseAsync` e toast di fallback, rimossa regola CSS morta. `hardening.spec.ts` 2×2 = 4; 203/203 E2E (14 file), 50/50 worker, 15/15 unit, contrasto DOM 0 fail (Info 65); audit indipendenti in `docs/reviews/` |
| Punti salienti: via il Lidl, dentro i tre palazzi (revisione 14) | Verificato | Rimosso `lidl-oroboni`; aggiunti Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale (subtype monumento; coordinate = footprint OSM dei modelli 3D; indirizzi reali) → 6 POI: Duomo, Castello, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale, Stazione. 5/5 monumenti ora POI/etichettati (a zoom 14,5: Palazzo dei Diamanti, Castello, Duomo; Ragione e Municipale zoomando); nessun Lidl in mappa/dati (querySourceFeatures('pois') sulla sorgente); `hardening.spec.ts` aggiornato; suite 203/203 |
| Limiti dichiarati (no dispositivi fisici, no Safari/Firefox, no screen reader, no 3D su GPU reali, no dita reali sul touch, splash/icone PWA chiari) | Fatto | `docs/QA.md` §10; `README.md` |

## G. Fase 7 — QA e approvazione MASTER

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Report QA completo | Fatto | `docs/QA.md` |
| Revisione MASTER indipendente su schermate e misure | Fatto | `MASTER_REVIEW.md`: prima revisione 7,8/10 NON APPROVATO (16 difetti D1–D16); re-revisione 8,8/10 (R1–R8); terza 9,1/10 (R1–R7 risolti, R8 parziale); quinta 9,2/10 (R8/L2/L5 chiusi); **sesta: APPROVATO 9,3/10** (§11, build 16:43, 18/12/2026: 3D completata, tema chiaro/scuro, 179/179 E2E del revisore); F1/T1 e residui doc chiusi nella build 17:13 (addendum, 181/181); **§12**: revisione preparazione pubblicazione → prodotto 9,3/10, R1–R3 da chiudere; **§13: APPROVATO 9,4/10** (build 18:45: rifinitura UI, R1–R3 chiusi, 187/187 E2E e 47/47 worker del revisore); D1/D2 e commit 6 chiusi con addendum (build 19:13); **§15: APPROVATO 9,5/10** (verifica finale indipendente, build 21:50: monumenti 3D, mappa colorata, fix 320–400 e Info verificati; 195/195 E2E doppia run, 47/47 worker; pubblicazione PRONTA; D1 doc chiusi); **§16: APPROVATO 9,5/10 confermato** (build 22:11: credito dati senza cerchio «i», `attribution.spec.ts` 2×2, suite 199/199, 47/47 worker); **revisione 13 (hardening, build 19/12 00:03)**: 203/203 E2E (14 file), 50/50 worker, 15/15 unit; audit indipendenti in `docs/reviews/` (QA 9,5/10; sicurezza 0 P0/P1; UX 8,2/10 con riserve; performance 0 P0; monumenti 6,5/10 con 2 P1 dichiarati) |
| Punteggio finale **> 9/10** | **9,5/10 — APPROVATO** | `MASTER_REVIEW.md` §15 (verifica indipendente finale, 18/12/2026, build 21:50) e §16 (9,5/10 confermato, build 22:11; §13: 9,4 su build 18:45): soglia > 9 superata (percorso 7,8 → 8,8 → 9,1 → 9,2 → 9,3 → 9,4 → **9,5**); 195/195 E2E in due run (revisore 5,9 min + lead 7,3 min) e 47/47 worker rieseguiti dal revisore; revisione 12 (credito dati senza cerchio «i», build 22:11): 199/199 E2E (13 file), 47/47 worker, 15/15 unit; revisione 13 (hardening, build 19/12 00:03): 203/203 E2E (14 file), 50/50 worker, 15/15 unit; pubblicazione PRONTA, manca solo l'autorizzazione Cloudflare (`npm run publish`) |
| Backend portabile su Cloudflare (G6–G9) | **Fatto** | `functions/api/[[path]].ts` + `functions/_lib/core.ts` su D1, `migrations/0001_init.sql`, `wrangler.toml`; 50/50 verifiche; rate limit `rate_events` atomico + tetto per rete + 10/15 min su tutte le rotte admin (SEC-01); Turnstile server+client; header di sicurezza anche su `/api/*` (SEC-07); nessun IP in chiaro |
| Rilievi revisione §12 (R1–R3, R5–R10) e audit sicurezza (SEC-01/02/04/06/07) | **Chiusi** | R1 IP admin hash + prune; R2 rate limit atomico (verificato in parallelo); R3 tetto 60/ora per rete; HSTS, notice nel precache, cookie non autenticante, fail-open documentato, doc allineati; **in revisione 13**: SEC-01 rate limit admin su tutte le rotte + token ≥ 24; SEC-02 privacy riscritta; SEC-04 quota dopo validazione/Turnstile; SEC-06 cache `_headers`; SEC-07 header su `/api/*`; restano P3 SEC-05/08–17 documentati in `docs/reviews/SECURITY_AUDIT.md` |
| Notice licenze (G5) | **Fatto** | `THIRD_PARTY_NOTICES.txt` + copia servita + link in Info |
| Privacy/retention (G10) | **Fatto lato tecnico** | 180 giorni, contatto cancellato alla moderazione, retention opportunistica su D1; conferma utente sul testo prima del go-live |
| Account GitHub/Cloudflare (G2–G3) | **GitHub fatto; Cloudflare in corso** | GitHub: repo pubblico **https://github.com/20eurosono20euro/AULFER**, push via SSH (chiave autenticata come `20eurosono20euro`), branch `main` con storia completa (progetto + commit iniziale + merge + doc post-push), CI GitHub Actions (run 8, 9, 10 verdi; run 11 in corso). Cloudflare: **unico cancello aperto**; account/API token o `wrangler login` ancora da fornire; `npm run publish` pronto (`publish:dry` ok senza auth) |
| Deploy su `*.pages.dev` | **Non eseguito** | Pronto `npm run publish` (auth → D1 → migrazioni → Pages → Turnstile → segreti → build → deploy → verify; `docs/PUBLISH_RUNBOOK.md`) o `npm run deploy:pages` / collegamento Git; restano D1 remoto, segreti, widget Turnstile, verifiche §6 (`publish:verify`: 21 PASS / 7 SKIP in locale) |
| Nessuna pubblicazione prima di completezza, test e approvazione | Rispettato | Nessun deploy eseguito; `docs/PUBLICATION.md` §cancelli |

## H. Fase 8 — Pubblicazione (NON eseguita)

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Stack gratuito (0 € ricorrenti) e limiti verificati | Fatto (ricerca) | `docs/EXTERNAL_SERVICES.md`: Cloudflare Pages/Workers/D1, GitHub, OpenFreeMap, Turnstile; limiti e clausole; nessun «gratis per sempre» |
| Procedura di pubblicazione e cancelli | Fatto | `docs/PUBLICATION.md` (G1–G12, procedura A–I, rollback, checklist) |
| Porting backend su Workers + D1 | **Fatto** | `functions/api/[[path]].ts` + `functions/_lib/core.ts` su D1, stesso contratto del server Node; `50/50` con `npm run test:worker`; dettagli in `docs/PUBLICATION.md` §1.1 e §3 (Fase F) |
| Turnstile / protezione anti-abuso in produzione | **Fatto lato codice** | Verifica server-side (`siteverify`) + widget client (`ReportForm`) con chiavi di test; in produzione vanno creati widget e segreti (`docs/PUBLICATION.md` G8) |
| Repository Git pubblico e dominio `*.pages.dev` | **Repository fatto; dominio non fatto** | Repo pubblico: **https://github.com/20eurosono20euro/AULFER** (branch `main`, commit fino a `5ad80ba`, CI `.github/workflows/ci.yml`). Dominio `*.pages.dev`: richiede Cloudflare (D1, Turnstile, segreti, deploy) |
| Notice di terze parti nel bundle o pagina «Licenze» | **Fatto** | `THIRD_PARTY_NOTICES.txt` (49 pacchetti) + copia servita, link in Info → Note legali e nel precache; `notices:check` in CI e preflight (`docs/EXTERNAL_SERVICES.md` §8.2, §8.4) |
| Cancellazione automatica delle segnalazioni a 180 giorni | **Fatto lato backend Cloudflare** | `prune()` in `functions/_lib/core.ts`: retention 180 giorni (24 h su `rate_events`), contatto azzerato alla moderazione; verificato in `test:worker` 50/50; il server Node locale non applica la pulizia (dati di test in `.tmp/e2e-data`) |

## I. Documenti richiesti

| Documento | Stato |
| --- | --- |
| `FERRARA_STUDY_MAP_PROMPT.txt` (copia del prompt master) | Presente |
| `FERRARA_STUDY_MAP_CHECKLIST.md` (questo file) | Presente |
| `MASTER_REVIEW.md` | Presente |
| `README.md` | Presente, aggiornato 18/12/2026 |
| `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/DATA_SOURCES.md`, `docs/IMAGE_CREDITS.md`, `docs/DEVELOPMENT_LOG.md`, `docs/RELEASE_NOTES.md`, `docs/EXTERNAL_SERVICES.md`, `docs/PUBLICATION.md`, `docs/PUBLISH_RUNBOOK.md`, `docs/BRAND.md`, `docs/QA.md`, `docs/reviews/README.md` (+ 6 report di audit) | Presenti |
| `research/map/MAP_STYLE_NOTES.md`, `research/notes/MAP_UX_RESEARCH.md`, `research/design/COMPARISON.md`, `research/design/PATTERNS.md` | Presenti |
| `LICENSE` (MIT) | Presente |
| `data/sources.json`, `research/photos/PHOTOS.json`, `research/photos/PHOTO_NOTES.md`, `research/notes/CHRISTMAS_2026.md` | Presenti |

## J. Direttive specifiche del committente

| Direttiva | Stato | Evidenza |
| --- | --- | --- |
| «Non costruirla solo per iPhone SE 2020, ma per tutti i telefoni e PC in commercio, monitor e risoluzioni: adattarsi soggettivamente» | **Soddisfatta** | Due modalità layout guidate dallo spazio; 16 viewport 320→2560 px; orizzontale; resize; nessuna funzione nascosta; `docs/QA.md` §4 |
| «Aggiungere la mappa 3D» | **Soddisfatta** | 3D reale con estrusione, rampa per altezza, luce e scena scura; gesti verificati (Ctrl/tasto destro, Maiusc+frecce, due dita); round-trip con la scheda; test E2E dedicati; `research/map/MAP_STYLE_NOTES.md` §4, `docs/QA.md` §12 |
| «Modalità dark/light che si adatta al dispositivo» | **Soddisfatta** | Tema automatico da `prefers-color-scheme` con cambio a runtime + forzatura in Info; mappa, 3D, logo e icone adattati; contrasto AA in entrambi i temi; test dedicati; `docs/QA.md` §11 |
| Restyling completo (palette, mappa Apple-like, logo originale, layout, tipografia, analisi prima dell'implementazione) | **Soddisfatta** | `src/styles.css`, `public/map-style.json` + `map-style-dark.json`, `BrandMark`+icone, `docs/BRAND.md`, `research/notes/MAP_UX_RESEARCH.md` |
| Punteggio MASTER finale > 9 | **9,5/10 — APPROVATO** (`MASTER_REVIEW.md` §15, verifica indipendente finale build 21:50; §16: 9,5/10 confermato, build 22:11); revisione 13: 203/203 E2E, 50/50 worker, audit in `docs/reviews/` | Revisione indipendente; pubblicazione subordinata solo all'autorizzazione Cloudflare (`npm run publish`) |
| Budget 0 € ricorrenti, solo free tier verificati | Rispettato nel progetto | Nessun servizio a pagamento introdotto; font locali; stile locale; OpenFreeMap keyless; limiti in `docs/EXTERNAL_SERVICES.md` |
| Nessuna pubblicazione prima di completezza, test e approvazione | Rispettato | Nessun deploy; cancelli in `docs/PUBLICATION.md` |
| Tutto in italiano | Verificato | UI, documenti, commenti; `lang="it"` |

## K. Cosa manca per pubblicare (sintesi onesta)

**Fatto e verificato in locale** (build 19/12 00:03): **punti salienti** (revisione 14: 6 POI — Duomo, Castello, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale, Stazione; Lidl rimosso; coordinate dei 3 palazzi = footprint OSM; 5/5 monumenti etichettati sulla mappa), **hardening pre-pubblicazione (revisione 13)** — SEC-01 rate limit admin 10/15 min su tutte le rotte + reset dopo login valido + `ADMIN_TOKEN` ≥ 24 caratteri; SEC-02 privacy riscritta (IP in chiaro verso Cloudflare/Turnstile, hash con sale: 24 h / 180 gg; titolare via issue GitHub) e `RatingPanel` allineato; SEC-04 quota report dopo validazione/Turnstile; SEC-06 cache `_headers`; SEC-07 header di sicurezza su `/api/*`; UX P1 ricerca tollerante e filtri coerenti Mappa/Aperto; PERF miniature 160 px (13 file, 68 KB), preconnect, timeout 20 s GLB + toast fallback; `hardening.spec.ts` 2×2 = 4. **203/203 E2E** (14 file, ~7,5 min), **50/50 worker**, 15/15 unit, contrasto DOM 0 fail (Info 65; min 4,80/6,32). **Revisione 13** verificata anche dagli audit indipendenti (`docs/reviews/README.md`): QA 9,5/10 (0 P0/P1/P2), sicurezza 0 P0/P1 (SEC-01/02/04/06/07 chiusi; restano P3 documentati), UX 8,2/10 con riserve (3 P1 chiusi; restano P2), performance 0 P0 (compressione GLB da verificare post-deploy), monumenti 3D 6,5/10 con 2 P1 dichiarati (maschera `building-3d`, Diamanti sul footprint reale). Restano: **credito dati senza cerchio «i»** (riga statica `.map-credit` con i 3 link; `attribution.spec.ts` 2×2; contrasto 9,3:1/10,2:1; nessun `.maplibregl-ctrl-attrib`), **monumenti 3D** (Castello, Duomo, Diamanti, Ragione, Municipale; Blender + Three.js; `landmarks3d.spec.ts`), **mappa colorata e 3D terracotta** (`map-colors.spec.ts`), fix 320–400, **revisione indipendente §15: APPROVATO 9,5/10** (build 21:50) e **§16: 9,5/10 confermato** (build 22:11; 199/199 anche nella run del revisore), **CI green** (run 8, 9, 10 verdi; run 11 sul commit revisione 13 in corso), repository pubblico su GitHub (**https://github.com/20eurosono20euro/AULFER**, branch `main`, push via SSH, CI attiva), backend Cloudflare pronto e verificato in locale (50/50), notice 49 pacchetti + modelli ODbL, documenti allineati; pubblicazione in un comando (`npm run publish`, `docs/PUBLISH_RUNBOOK.md`; `publish:dry` ok senza auth, `publish:verify` locale 21 PASS / 7 SKIP).

**Manca ancora** (unico cancello: **G2, autorizzazione Cloudflare**):

1. Account Cloudflare dell'utente: Account ID + API token minimale (o `npx wrangler login` su questa macchina); il repository GitHub è già pubblico e popolato (**https://github.com/20eurosono20euro/AULFER**). Poi `npm run publish` esegue auth → D1 create/`database_id` in `wrangler.toml` → migrazioni remote → progetto Pages → widget Turnstile → segreti `ADMIN_TOKEN`/`TURNSTILE_SECRET_KEY` → build con `VITE_TURNSTILE_SITE_KEY` → deploy → verify; `npm run publish:dry` simula tutto senza credenziali.
2. D1 remoto: `wrangler d1 create ferrara-study-map` → `database_id` in `wrangler.toml` → `npm run db:migrate:remote` (lo fa `publish`).
3. Widget Turnstile reale sul dominio `*.pages.dev`: Site Key (build `VITE_TURNSTILE_SITE_KEY`) e Secret Key (segreto `TURNSTILE_SECRET_KEY`); `ADMIN_TOKEN` (≥ 24 caratteri) come segreto (li crea `publish`).
4. Deploy su Cloudflare Pages e verifiche post-deploy (`docs/PUBLICATION.md` §6; `npm run publish:verify`: 21 PASS / 7 SKIP in locale, con i 7 SKIP attesi senza dominio pubblico).
5. Conferma dell'utente sul testo privacy riscritto (G10, SEC-02) e sulle notice.
6. **P1/P2 aperti dagli audit** (non bloccanti per il deploy; dettaglio in `docs/reviews/README.md`): monumenti 3D — maschera `building-3d` sui 5 monumenti, Diamanti sul footprint reale, ancoraggi portale/ponte Castello e portale/finestre Municipale, tetti su OBB Duomo/Ragione (P1/P2); UX — mappa non protagonista su telefoni bassi, tap area link credito 15 px (O1 accettato: esente inline, miglioramento opzionale), empty «Aperto» tagliato dopo le 22:00, scoperta monumenti 3D, focus canvas (P2); sicurezza — P3 SEC-05/08/09/10/11/12/13/14/15/16/17; compressione GLB da verificare post-deploy; 404.html/soft-404 Cloudflare.
7. Verifica su dispositivi fisici (iOS/Android/tablet), Safari/WebKit e Firefox; prova 3D su GPU reali; Lighthouse e misure di rete mobile; eventuale revisione visiva umana degli screenshot (`.artifacts/restyle/`, `.artifacts/master-restyle/`, `.artifacts/ux-audit/`).
