# FERRARA STUDY MAP — Checklist di verifica

Verifica requisito per requisito rispetto al prompt master (`FERRARA_STUDY_MAP_PROMPT.txt`, v2.0) e alle direttive successive del committente. Data: **18 dicembre 2026**, versione **1.1.0** (build locale verde, non pubblicata).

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
| 4 POI di riferimento | Verificato | Duomo, Castello, Stazione, Lidl in `data/venues.json` |
| Extra (6 spazi comunali) valutati e esclusi con motivazione | Verificato | `research/notes/EXTRA_VENUES_DECISION.md` |
| Data di riferimento coerente (compilato 10/12, verificato 15/12, `generatedAt` 15/12) | Fatto | Dataset 1.1.0, `docs/DATA_SOURCES.md`, `README.md` |

## C. Fase 3 — Foto e licenze

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Foto verificate con licenza libera (solo Wikimedia Commons) | Verificato | 13 soggetti, 26 WebP (1200 + 640 px); `research/photos/PHOTOS.json`, `docs/IMAGE_CREDITS.md` |
| Attribuzione e modifiche nella scheda di ogni luogo | Verificato | Crediti su hero, dettaglio «Crediti della foto», `docs/IMAGE_CREDITS.md` |
| Nessuna immagine da fonti non licenziate (bibliofe/Unife escluse) | Fatto | `research/photos/PHOTO_NOTES.md` |
| Verifica contenuto immagini | Non verificabile qui | Nessun input immagini: 5 record a confidenza «media»; limite dichiarato in `PHOTO_NOTES.md` §0/§12.5 e `docs/QA.md` |

## D. Fase 4 — Architettura, UI/UX, restyling

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Architettura documentata (frontend, dati, orari, PWA, backend, sicurezza, accessibilità, prestazioni) | Verificato | `docs/ARCHITECTURE.md` (368 righe) |
| Schema dati e database | Verificato | `docs/DATABASE.md`; `server/db.ts` |
| **Palette/identità** coerente, contrasto, toni desaturati | Verificato | Token in `src/styles.css`; contrasto misurato su 5 viste, 0 violazioni, minimo 4,80:1 (`docs/QA.md` §5); `docs/BRAND.md` |
| **Mappa** stile Apple Mappe: edifici, strade, parchi, verde, acqua, etichette, gerarchia | Verificato | `public/map-style.json` (54 layer + 7 applicativi = 61 nell istanza), `research/map/MAP_STYLE_NOTES.md`; rendering verificato con query sui layer (272 edifici, 22 acqua, 3 parchi, 171+610+214+172 strade, 9 ferrovie); etichette mappa tutte ≥ 5,2:1 |
| **Mappa 3D** (richiesta esplicita del committente) | Verificato | Pulsante con etichetta visibile «3D» (64×44); pitch 57°, bearing −21°, `building-3d` visibile con 276 edifici a 1440×900 e 184 a 390×844 (foglio a peek 232 px: sheetTop 550, header 226, mappa visibile 324 px), ritorno a pitch 0 e layer nascosto; toast informativo; test E2E dedicati (desktop + telefono); `research/map/MAP_STYLE_NOTES.md` §4 |
| **Logo originale** (icona + lockup, chiaro/scuro, integrato) | Verificato | `BrandMark` (tile/mono), favicon, icone PWA, apple-touch, `og-image.png`; `docs/BRAND.md`; `AppBar`/`InfoPage` |
| **Layout** ordinato, gerarchia, spaziature, componenti, mappa+UI armonici | Verificato | `src/styles.css` riscritto; `docs/QA.md` §4 (16 viewport, 0 overflow, 0 sovrapposizioni); foglio di default a peek (324 px di mappa a 390×844); hero desktop 860×484 con titolo y 508, stato 589, azioni 625 e segmentato 693 entro la piega; prima scheda intera a ogni viewport |
| **Tipografia** moderna e coerente, gerarchia chiara, nessun font straniero | Verificato | Inter + Instrument Serif (OFL, auto-ospitati), preload; **scala chiusa a 8 dimensioni** (11/13/15/16/17/22/28/36 px, token `--fs-*`), minimo 11 px; **raggi chiusi a 6 valori** (10/12/16/22/28/999 px, token `--radius-*`); `docs/BRAND.md` §6, `docs/QA.md` §8 |
| **Layout adattivo a tutti i telefoni/PC/monitor** (direttiva del committente) | Verificato | Due modalità (overlay / colonna) decise dallo spazio; 16 viewport 320×568→2560×1440; orizzontale; resize a runtime; nessuna funzione nascosta; `tests/e2e/responsive.spec.ts`, `docs/QA.md` §4 |
| UI interamente in italiano, date/ore italiane, fuso Europe/Rome, voto con virgola in UI e numero in DB | Verificato | Testi UI; `format.ts`; `hours.ts`; test unitari |
| Impaginazione responsive senza dipendere da un modello | Verificato | `initialSnap()` e media query per spazio; nessun riferimento a device specifici nel codice |
| Tema chiaro (scuro non supportato), marchio utilizzabile su entrambi i fondi | Fatto | Scelta dichiarata in `docs/BRAND.md` §4 |

## E. Fase 5 — Sviluppo locale

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Build di produzione | Verificato | `npm run build`: tsc 0 errori, `vite build` verde; `dist/` aggiornata il 18/12/2026 |
| PWA installabile: manifest, service worker, icone, offline shell | Verificato in Chromium | `tests/e2e/pwa.spec.ts` (manifest, icone, SW, offline, font); precache 19 voci; `docs/QA.md` §2 |
| Funzioni: mappa, ricerca, filtri, elenco, scheda, orari, stato live, preferiti? (non previsti), geolocalizzazione su consenso, indicazioni, condivisione, rating, segnalazione, admin | Verificato | `tests/e2e/app.spec.ts`, `detail.spec.ts`, `admin.spec.ts`; `docs/QA.md` §7 |
| Accesso moderazione dalla UI | Verificato | Bug GET/POST corretto; `admin.spec.ts` 2/2 (login errato, valido, elenco, accetta/scarta) |
| Backend locale: API, DB SQLite, limiti, sessioni, CSP, header | Verificato | `tests/e2e/api.spec.ts`; `curl`; `docs/QA.md` §3 |
| Foto tocco per ingrandimento (lightbox) | Verificato | `.hero-zoom` → `.lightbox` con focus trap; `detail.spec.ts` |
| Tocco sul marker apre il pannello corretto | Verificato | Layer `venues-points` hit area 9 px; marker + scheda; selezione POI; `docs/QA.md` §7 |
| Elementi touch adeguati (≥ 44 px) | Verificato | Matrice 16 viewport: minimo 44×44 su `.tab`, `.chip`, `.icon-btn`, `.sheet-grip`, zoom 44×44, attribuzione 44×44, clear ricerca 44×44, 3D 64×44; nessuna eccezione; `docs/QA.md` §4 |
| Nessuna regressione funzionale dopo il restyling | Verificato | Suite E2E completa (7 file, 159 test, 159/159 passed) + 15/15 unitari; esito in `docs/QA.md` §9 |

## F. Fase 6 — Test e cicli di miglioramento

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Test unitari motore orari | Verificato | 15/15 (`npm run test:unit`) |
| Test E2E: mappa, ricerca, filtri, scheda, tab, hash, deep link | Verificato | `app.spec.ts`, `detail.spec.ts` |
| Test accessibilità (h1, nomi, contrasto, focus, tablist, focus trap) | Verificato | `a11y.spec.ts` (nessun `test.fail` residuo) |
| Test PWA (manifest, SW, offline, font) | Verificato | `pwa.spec.ts` |
| Test responsive (16 viewport, orizzontale, resize, 3D, drag, errore tessere) | Verificato | `responsive.spec.ts` (42 test × 2 profili) |
| Test API (validazione, limiti, moderazione, worker/CSP) | Verificato | `api.spec.ts` |
| Test admin UI | Verificato | `admin.spec.ts` |
| Cicli di correzione documentati | Verificato | `docs/QA.md` §3 (22 voci tra difetti dell app, dati e test), `docs/DEVELOPMENT_LOG.md`; prima revisione MASTER 7,8/10 → correzioni D1–D16 → seconda revisione |
| Limiti dichiarati (no dispositivi fisici, no Safari/Firefox, no screen reader, no 3D su GPU reali) | Fatto | `docs/QA.md` §1 e §10; `README.md` |

## G. Fase 7 — QA e approvazione MASTER

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Report QA completo | Fatto | `docs/QA.md` |
| Revisione MASTER indipendente su schermate e misure | Fatto | `MASTER_REVIEW.md`: prima revisione 7,8/10 NON APPROVATO (16 difetti D1–D16); re-revisione 8,8/10 (R1–R8); terza 9,1/10 (R1–R7 risolti, R8 parziale); **quinta e finale: APPROVATO 9,2/10** (§10, build 15:43, 18/12/2026), con **R8/L2/L5 chiusi**, L4 dichiarato e nessun difetto di prodotto aperto |
| Punteggio finale **> 9/10** | **9,2/10 — APPROVATO** | `MASTER_REVIEW.md` §10 (quinta revisione indipendente, build 15:43, 18/12/2026): soglia > 9 superata; 159/159 E2E rieseguiti dal revisore. La pubblicazione resta comunque non eseguita perché altri cancelli (G2, G3, G5–G10) sono aperti |
| Nessuna pubblicazione prima di completezza, test e approvazione | Rispettato | Nessun deploy eseguito; `docs/PUBLICATION.md` §cancelli |

## H. Fase 8 — Pubblicazione (NON eseguita)

| Requisito | Stato | Evidenza / note |
| --- | --- | --- |
| Stack gratuito (0 € ricorrenti) e limiti verificati | Fatto (ricerca) | `docs/EXTERNAL_SERVICES.md`: Cloudflare Pages/Workers/D1, GitHub, OpenFreeMap, Turnstile; limiti e clausole; nessun «gratis per sempre» |
| Procedura di pubblicazione e cancelli | Fatto | `docs/PUBLICATION.md` (G1–G12, procedura A–I, rollback, checklist) |
| Porting backend su Workers + D1 | **Non fatto** | `server/` usa `node:sqlite`/`node:fs`; piano in `docs/PUBLICATION.md`; bloccante per pubblicare |
| Turnstile / protezione anti-abuso in produzione | **Non fatto** | Previsto, non implementato (`docs/ARCHITECTURE.md` §Sicurezza) |
| Repository Git pubblico e dominio `*.pages.dev` | **Non fatto** | Richiede credenziali GitHub/Cloudflare del committente; nessun `.git` nel progetto |
| Notice di terze parti nel bundle o pagina «Licenze» | **Non fatto** | `LICENSE` e OFL presenti; notice JS non incluse; `docs/EXTERNAL_SERVICES.md` §8.4; bloccante per pubblicare |
| Cancellazione automatica delle segnalazioni a 180 giorni | **Non fatto** | Dichiarata nell'informativa; non implementata nel backend locale; da chiudere prima della pubblicazione |

## I. Documenti richiesti

| Documento | Stato |
| --- | --- |
| `FERRARA_STUDY_MAP_PROMPT.txt` (copia del prompt master) | Presente |
| `FERRARA_STUDY_MAP_CHECKLIST.md` (questo file) | Presente |
| `MASTER_REVIEW.md` | Presente |
| `README.md` | Presente, aggiornato 18/12/2026 |
| `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/DATA_SOURCES.md`, `docs/IMAGE_CREDITS.md`, `docs/DEVELOPMENT_LOG.md`, `docs/RELEASE_NOTES.md`, `docs/EXTERNAL_SERVICES.md`, `docs/PUBLICATION.md`, `docs/BRAND.md`, `docs/QA.md` | Presenti |
| `research/map/MAP_STYLE_NOTES.md`, `research/notes/MAP_UX_RESEARCH.md`, `research/design/COMPARISON.md`, `research/design/PATTERNS.md` | Presenti |
| `LICENSE` (MIT) | Presente |
| `data/sources.json`, `research/photos/PHOTOS.json`, `research/photos/PHOTO_NOTES.md`, `research/notes/CHRISTMAS_2026.md` | Presenti |

## J. Direttive specifiche del committente

| Direttiva | Stato | Evidenza |
| --- | --- | --- |
| «Non costruirla solo per iPhone SE 2020, ma per tutti i telefoni e PC in commercio, monitor e risoluzioni: adattarsi soggettivamente» | **Soddisfatta** | Due modalità layout guidate dallo spazio; 16 viewport 320→2560 px; orizzontale; resize; nessuna funzione nascosta; `docs/QA.md` §4 |
| «Aggiungere la mappa 3D» | **Soddisfatta** | 3D reale con estrusione, verificata; toggle in `.map-controls`; test E2E; `research/map/MAP_STYLE_NOTES.md` §4 |
| Restyling completo (palette, mappa Apple-like, logo originale, layout, tipografia, analisi prima dell'implementazione) | **Soddisfatta** | `src/styles.css`, `public/map-style.json`, `BrandMark`+icone, `docs/BRAND.md`, `research/notes/MAP_UX_RESEARCH.md` |
| Punteggio MASTER finale > 9 | **9,2/10 — APPROVATO** (`MASTER_REVIEW.md` §10; addendum del lead per le 2 segnalazioni documentali) | Revisione indipendente; pubblicazione subordinata |
| Budget 0 € ricorrenti, solo free tier verificati | Rispettato nel progetto | Nessun servizio a pagamento introdotto; font locali; stile locale; OpenFreeMap keyless; limiti in `docs/EXTERNAL_SERVICES.md` |
| Nessuna pubblicazione prima di completezza, test e approvazione | Rispettato | Nessun deploy; cancelli in `docs/PUBLICATION.md` |
| Tutto in italiano | Verificato | UI, documenti, commenti; `lang="it"` |

## K. Cosa manca per pubblicare (sintesi onesta)

1. Porting del backend a Workers + D1 (o scelta esplicita di un backend alternativo) e verifica reale su Cloudflare.
2. Turnstile o altra protezione anti-abuso; limiti di frequenza distribuiti (KV/Durable Objects).
3. Pagina o file delle notice di terze parti (MapLibre, React, Vite, Workbox).
4. Cancellazione automatica delle segnalazioni oltre i 180 giorni.
5. Repository Git e credenziali GitHub/Cloudflare del committente per il deploy su `*.pages.dev`.
6. Verifica su dispositivi fisici (iOS/Android/tablet), Safari/WebKit e Firefox; prova 3D su GPU reali; Lighthouse e misure di rete mobile.
7. Eventuale revisione visiva umana degli screenshot (`.artifacts/restyle/`, `.artifacts/master-restyle/`).

**Nessuna di queste voci è stata nascosta o dichiarata come fatta.**
