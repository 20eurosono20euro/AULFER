# QA e verifiche — restyling 18 dicembre 2026 e redesign UI «Quiet map» 19 dicembre 2026 (revisione 15: redesign UI; revisione 14: punti salienti; revisione 13: hardening; 203 test)

Registro delle verifiche sulla build di produzione dopo il restyling completo e dopo le correzioni chieste dalla revisione MASTER indipendente (`MASTER_REVIEW.md`). Ogni numero è misurato; ciò che non è stato verificato è dichiarato come limite.

## 1. Ambiente e limiti dichiarati

- Linux (Fedora), Node 22.23.2, npm 10.9.8, Chromium headless 1259 (Playwright 1.66.0).
- **Nessun dispositivo fisico** (telefono, tablet, Safari iOS, Firefox, GPU reali) è stato provato: solo Chromium headless con emulazione viewport e, per i profili `mobile` E2E, emulazione `iPhone SE` di Playwright.
- **Nessun input immagini**: il modello che valuta non «vede» gli screenshot. Le valutazioni estetiche si basano su computed style, palette, contrasto calcolato, geometria misurata e artefatti PNG salvati in `.artifacts/restyle/` e `.artifacts/master-restyle/` (ispezionabili da un umano).
- Le misure di layout sono prese con le richieste a `openfreemap.org` annullate (per non dipendere dalla rete): da ciò deriva l'unico errore console `Failed to load resource: net::ERR_FAILED` registrato in quella sonda. Con rete attiva gli errori console sono **0** e non ci sono risposte HTTP ≥ 400 (`.artifacts/restyle/map-probe.json`).

## 2. Build e pacchetto

`npm run build` → `tsc --noEmit` (0 errori) + `vite build` (18/12/2026):

| Artefatto | Peso | gzip |
| --- | --- | --- |
| `dist/index.html` | 2,8 kB | 1,1 kB |
| `dist/assets/index-*.js` (React + MapLibre; build di deploy `index-CloZo5YL.js`; build di test `index-XzbU6g0m.js`) | 1.454 kB | 401 kB |
| `dist/assets/index-*.css` (design system v3 + MapLibre; `index-D0vw3OQF.css`) | 125 kB | 21 kB |
| `dist/assets/maplibre-gl-worker-*.mjs` | 525 kB | — |
| Precache service worker | 22 voci uniche, ~2.639,3 KiB effettivi (misurati 2.702.663 B sulla build di test; deploy ≈2.702.687 B; incl. 3 icone app 248.963 B; log build: 25 voci / 2.396,21 KiB per 3 duplicati e senza le icone del manifest); build di test: 25 voci / 2.396,19 KiB | — |
| Stile chiaro `public/map-style.json` | 60,5 kB (54 layer; palette colorata, POI per categoria) | — |
| Stile scuro `public/map-style-dark.json` | 60,5 kB (54 layer, generato da `scripts/build-map-style-dark.mjs`) | — |
| Notice di terze parti `THIRD_PARTY_NOTICES.txt` | 99 KB (49 pacchetti, testi da `node_modules`, font OFL, dati, foto) | — |

- Il precache include JS, CSS, HTML, SVG, PNG, font woff2 (3 file, ~91 kB), `map-style.json` e `map-style-dark.json` (~60,5 kB ciascuno) e il worker MapLibre; esclude foto (`/photos/`), icone (`/icons/icon-*.png`) e `og-image.png`, che restano a runtime.
- Avviso Vite «chunk > 500 kB» noto e accettato: MapLibre è indispensabile alla prima schermata e viene caricato insieme all'app; non è stato introdotto un chunk separato per non rimandare la mappa.

## 3. Test automatici

### Unitari (motore orari)

`npm run test:unit` → **15/15 passed** (nessuna modifica al motore degli orari nel restyling).

### End-to-end (Playwright)

Progetti: `mobile` (iPhone SE, 375×667), `desktop` (1440×900), `api` (solo `api.spec.ts`). File (14): `app`, `detail`, `a11y`, `pwa`, `responsive`, `theme`, `three-d`, `ui`, `map-colors`, `landmarks3d`, `attribution`, `hardening`, `api`, `admin`.

**Esito della suite completa finale: vedi §9.**

Storia delle esecuzioni (per trasparenza):

| # | Ambito | Esito | Note |
| --- | --- | --- | --- |
| 1 | Tutta la suite (147) | 112 passed, 17 failed | prima esecuzione della suite nuova: difetti reali e test fragili individuati e corretti |
| 2 | 6 file (137) | 131 passed, 6 failed | rimanevano 2 problemi reali (transizione `reduced-motion`, layout orizzontale) e 4 test fragili |
| 3 | `admin` + `responsive` (74) | 72 passed, 2 failed | `responsive` verde; `admin` falliva per righe duplicate nel DB persistente (messaggio fisso) |
| 4 | `admin` (2) | 2 passed | messaggio univoco per esecuzione |
| 5 | Tutta la suite (147) | 145 passed, 2 failed | `admin` ancora 429 per IP fisso 203.0.113.77 saturo (6 segnalazioni/ora, DB persistente): corretto con IP casuale per run |
| 6 | `responsive`+`detail`+`a11y`+`app`+`admin` (130) | 106 passed, 24 failed | dopo le correzioni della revisione: 16 test di layout fallivano per aspettative del test sbagliate (pannello 270 px in orizzontale; chip che a capo) e 3 test nuovi da tarare; nessun difetto dell'app |
| 7 | Tutta la suite (155) | **155 passed, 0 failed** | dopo le correzioni della prima revisione: 8 nuovi test (errore tessere, 3D su telefono, drag del foglio, filtri a 320 px) e aspettative aggiornate; 2,1 minuti |
| 8 | Tutta la suite (159) | **159 passed, 0 failed** | dopo le correzioni R1–R7 della re-revisione: +4 test (tessere lente, ritorno automatico su evento online) e aspettative aggiornate; 2,4 minuti |
| 9 | Tutta la suite (159) | esito in §9 | chiusura R8 (scala tipografica e raggi), L2 (raggio 13 px) e L5 (messaggio «rete lenta»): nessun nuovo test, aggiornata l'asserzione su tessere lente |
| 10 | Tutta la suite (179) | **179 passed, 0 failed** | revisione 5: tema chiaro/scuro (8 test) e 3D dedicata (12 test); 9 file; 4,5 minuti |
| 11 | Tutta la suite (181) | **181 passed, 0 failed** | revisione 6: chiusura F1 (fallback scuro prima del JS) e T1 (toast in colonna sopra l'attribuzione); +2 test F1 e controlli attribuzione in colonna; 9 file; 4,7 minuti |
| 12 | Tutta la suite (181) | **181 passed, 0 failed** | preparazione pubblicazione (Worker+D1, Turnstile, retention, notice): build 18:01; 9 file; 4,6 minuti |
| 13 | Tutta la suite (187) | **187 passed, 0 failed** | revisione 9: rifinitura UI (`ui.spec.ts`: 3 test × 2 = 6) + chiusura R1–R3; build 18:45; 10 file; 5,5 minuti |
| 14 | Tutta la suite (187) | **187 passed, 0 failed** | chiusura D2 (frase privacy Cloudflare/Turnstile in Info) e D1 (doc); build 19:13; 10 file; 5,8 minuti |
| 15 | Tutta la suite (191) | **191 passed, 0 failed** | revisione 10: mappa colorata e 3D terracotta visibile (`map-colors.spec.ts` 2×2 = 4); build 20:35; 11 file; 5,9 minuti |
| 16 | Tutta la suite (195) | **195 passed, 0 failed** | revisione 11: monumenti 3D (Blender + Three.js, `landmarks3d.spec.ts` 2×2 = 4); build 21:50; 12 file; 7,3 minuti (all'epoca; oggi 199/199 su 13 file) |
| 17 | Tutta la suite (199) | **199 passed, 0 failed** | (storico) revisione 12: credito dati senza cerchio «i» (`attribution.spec.ts` 2×2 = 4: nessun `.maplibregl-ctrl-attrib`, riga statica `.map-credit` con 3 link, contrasto 9,3:1 chiaro / 10,2:1 scuro, nessuna sovrapposizione in 5 configurazioni, toast 3D/colonna/errore); build 22:11; 14 file; 8,4 minuti |
| 18 | Tutta la suite (203) | **203 passed, 0 failed** | (storico) revisione 13 hardening: `hardening.spec.ts` 2×2 = 4 (ricerca/filtri coerenti, privacy/copy/miniature); build 19/12 00:03; 14 file; ~7,5 min (run del lead) |
| 19 | Tutta la suite (203) | **203 passed, 0 failed** | revisione 15 redesign «Quiet map»: conteggio invariato (14 file, nessun test nuovo/rimosso); aggiornati `theme` (strip 378), `three-d` (378 + toast catturato all'apparizione, deterministico su CI lenta), `ui` (hover sobrio, placeholder piatto, foglio solido, tab), `responsive` (filtri a riga scorrevole), `hardening` (apre i gruppi Info), `detail` (apre «Segnala un problema»); build 19/12 01:48; 7,3 min |
| — | Worker + D1 (`npm run test:worker`) | **50/50** | `wrangler pages dev` + D1 locale: contratto API, media/upsert, rate limit (incluso admin 10/15 min su tutte le rotte + reset dopo login: 3 nuovi check SEC-01), Turnstile (chiavi di test che passa e che rifiuta), moderazione, privacy, retention |

### Difetti trovati e corretti durante il QA e la revisione MASTER

| # | Difetto | Gravità | Correzione |
| --- | --- | --- | --- |
| 1 | **Accesso amministratore impossibile dall'interfaccia**: `adminSession()` chiamava `GET /api/admin/session` invece di `POST` → 405 «Metodo non consentito» | alto | `POST` in `src/lib/api.ts`; nuovo `tests/e2e/admin.spec.ts` (login errato/valido, elenco, accetta/scarta) |
| 2 | **Errore tessere non gestito** (D1 della revisione): con `tiles.openfreemap.org` bloccato la mappa restava vuota senza avviso, `data-map="ready"` | alto | `MapCanvas` sorveglia `sourcedata` di `openmaptiles`: se dopo il `load` non arriva nessuna tessera entro 3 s → `data-map="error"`, avviso `role=alert` + «Riprova»; ritorno a ready se le tessere arrivano dopo; «Riprova» rimonta la mappa. Test E2E dedicato. `InfoPage`, `MAP_STYLE_NOTES`, `QA` allineati |
| 3 | **Titolo della scheda che invadeva la pillola di stato** in orizzontale (fino a 44 px a 568×320) | alto | `.card-foot` con pill + fatti sotto il titolo; `overflow-wrap:anywhere`; card compatte in orizzontale (foto 52, padding 9). Misura: 0 sovrapposizioni su tutte le 18 card a 320/375/568×320/667×375/768/1440 |
| 4 | **«Aperto ora» sempre fuori schermo** (chip in riga scorrevole con scrollbar nascosta, rotella inefficace) | medio | chip vanno a capo (tutte visibili da 360 px in su e in colonna); a ≤359 px e in orizzontale riga singola con sfumatura, rotella (`onWheel` → `scrollLeft`) e focus da tastiera; ordine: Tutti, Aperto ora, Biblioteca, Dipartimento, Sede esterna |
| 5 | **Trascinamento del foglio con mouse finiva sempre sullo snap di partenza** (offset in closure stantia) e il click dopo il drag cambiava di nuovo snap | medio | `offsetRef`/`movedRef`; `suppressClickRef`; verifica: peek→(su 40)→half→(su 80)→full→(giù 80)→half→(giù 50)→peek |
| 6 | **«Espandi/Riduci» no-op nel layout a colonna** | medio | `.sheet-toggle` nascosto in colonna (il foglio è già tutto visibile); in orizzontale `.sheet-head` nascosto e lista subito utilizzabile (prima scheda intera 119/119 a 568×320) |
| 7 | **Tab Informazioni/Valutazione a ~2080 px** dal titolo | medio | controllo segmentato spostato in alto, subito dopo stato e avvisi (390×844: y 415); le sezioni sono nel pannello Informazioni, la valutazione nel pannello Valutazione |
| 8 | **Tap target sotto 44 px**: zoom 40×40, attribuzione 24×24, clear ricerca 36×36 | medio | zoom 44×44, attribuzione compatta 44×44 (espandibile), clear 44×44, pulsante 3D 64×44 con etichetta «3D» visibile. Nessuna eccezione: tutti i controlli ≥44 |
| 9 | **Etichette mappa sotto 4,5:1**: strade 3,98/3,72, quartieri 4,25, acqua 3,31 | medio | colori più scuri: principali `#665a4d` (6,58), secondarie `#6b5f52` (6,10), quartieri `#6a5d50` (6,26), acqua `#4a6673` (5,56), parchi `#566b4e` (5,24) |
| 10 | **Numeri di contrasto errati in QA/BRAND** e conteggi imprecisi («61 layer», «24 classi») | medio | ricalcolati (terracotta 6,33/6,83; bianco su terracotta 6,94; minimo gradiente 6,00; brick-dark 9,53; aperto 6,52); «61 layer» = 54 JSON + 7 runtime; 25 classi POI |
| 11 | **`admin.spec.ts` non idempotente** (IP fisso + DB persistente → 429 dopo 3 run) | medio | IP finto casuale `198.51.100.x` e device univoco per run |
| 12 | **3D poco visibile su telefono** (a metà foglio la striscia mappa era 164 px) | basso | il 3D resta visibile in overlay: con il default `peek` la mappa a 390×844 mostra 320 px (prima 122 con il foglio a metà); toast informativo; test E2E a 390×844 |
| 13 | **Scheda aperta da «Aperto» chiudeva su `#/mappa`** | basso | `returnTab`: chiudendo si torna al tab di provenienza (`#/aperto`), verificato |
| 14 | **Copy**: «1 luoghi», «137 posti posti», migliaia senza separatore in questo ambiente | basso | «1 luogo»/«N luoghi», «1 sede aperta»/«N sedi aperte», `formatInteger` con punto («1.635»), rimosso il doppio «posti» in scheda e card |
| 15 | **Cielo blu morto** in `map3d.ts` e doppio `hide` del layer 3D | basso | `SKY_SPEC` desaturato; `applySceneTuning` non forza più la visibilità; solo `MapCanvas` nasconde il layer in 2D |
| 16 | **Micro-testi < 11 px, raggi e scala tipografica non chiusi, hero 16:10/3,48:1, pannello 430 px** | basso | testo minimo **11 px**; **scala tipografica chiusa a 8 dimensioni** (11/13/15/16/17/22/28/36, token `--fs-*`); **raggi 10/12/16/22/28/999** (token `--radius-*`, 50% per i cerchi); hero 16:9 (390×844: 390×219; 1440: 860×484); pannello 320–420 px (≥1800: 420) |
| 17 | **Accessibilità**: h1 mappa assente, focus trap lightbox assente, attribuzione senza focus visibile, doppio nome «Torna alla mappa» | medio (a11y) | `h1.sr-only`; focus trap + ripristino + `autoFocus`; outline dedicati (attribuzione terracotta, lightbox bianco); pulsante in alto «Chiudi la scheda» |
| 18 | **Attribuzione MapLibre espansa** su contenitori stretti/in errore | medio | `collapseAttribution` anche su `resize`/`error` e dopo 400 ms; attribuzione compatta 44×44 |
| 19 | **`reduced-motion` con transizioni a 0,01 ms** lasciava il foglio al frame precedente; `--sheet-h` aggiornato dopo il paint | medio/basso | `transition-duration: 0s` in reduced-motion; `useLayoutEffect` in `BottomSheet` e `AppBar` |
| 20 | **URL `#mappa` vs `#/mappa`** | basso | `navigate()` canonico con `#/`; `parseHash` accetta entrambe le forme |
| 21 | **Dati**: chiusure natalizie mancanti (Giurisprudenza, S. Maria), URL SALE-STUDIO non più valido in 41 punti, nota avviso 1116 errata | alto (dati) | `data/venues.json` 1.1.0 (chiusure, URL, `generatedAt` 15/12/2026); `data/sources.json` aggiornato; `DATA_SOURCES`, README, InfoPage allineati |
| 22 | **Test fragili** (non prodotto): `postReport` senza `x-device-id` → 400; service worker in `activating`; worker tra backtick nel bundle; `.sheet-grip` nascosto contato come `icon-btn`; assert su chip a capo; `pwa.spec.ts` con porta 8791 hardcoded | — | test corretti; `pwa.spec.ts` ora usa `response.url()` e `page.url()` (indipendente dalla porta, gira anche su 8792) |
| 23 | **Hero desktop 1440×810** (full-bleed 16:9): stato, azioni e tab sotto la piega (y 910/947/1015 a 1440×900) | medio | `.hero` desktop con `max-width: 860px; margin: 0 auto` → **860×484**; titolo y 508, stato 589, azioni 625, segmentato 693 (build 15:43): tutto entro la piega; a 390×844 hero 390×219 |
| 24 | **Numeri QA/CHECKLIST non allineati** alle misure (390 3D, peek 320, prima scheda, hero, contrasto, «Aperto ora», breakdown §9, orario build) | medio | rimisurato tutto sulla build 15:43 e riscritti §4–§9; vedi anche la tabella «Numeri verificati» qui sotto |
| 25 | **Mappa poco protagonista** al primo caricamento (390×844: striscia 122 px con foglio a metà) | medio | in overlay il foglio parte sempre da `peek`: a 390×844 la mappa visibile è **324 px** (header 226, foglio 550–782); 414×896: 376 px; 430×932: 412 px; 375×667: 147 px; 320×568: 137 px. Il foglio si allarga con il chip o la maniglia |
| 26 | **Watchdog tessere solo dopo `load`**: tessere lente → «Caricamento…» a 10 s; ritorno automatico non riprodotto | basso/medio | watchdog armato **alla creazione** (8 s) oltre che dopo il load (3 s); lo stato `ready` si raggiunge solo con almeno una tessera di base; a **5 s** di attesa l'avviso di caricamento segnala la rete lenta («Caricamento lento della mappa…»); con tessere ritardate 6 s: a 5 s il messaggio «lento», mappa pronta entro 20 s (~20 s con ~20 richieste su 6 connessioni); se la connessione torna (evento `online`) la mappa si ricrea da sola; «Riprova» resta. Test E2E: «tessere lente (6 s)» e «se la connessione torna» |
| 27 | **R5–R8**: brand-sub «1 luoghi»; attribuzione duplicata (6 link); toast 3D sopra le schede; pannello 440 a ≥1800; thumb 64 vs 62 | basso | brand-sub «1 luogo»/«N luoghi»; attribuzione dal solo TileJSON (3 link: OpenFreeMap, © OpenMapTiles, OpenStreetMap), controllo MapLibre nascosto in caricamento/errore dove il credito è nell'avviso (nessun doppione); toast dentro `.map-pane` sopra il foglio (390: y 469–542, foglio 550; su 3D a 390 la mappa visibile è 324 px); pannello max 420; thumb 62 (56 a ≤359, 52 in orizzontale). Scala tipografica e raggi: prima parziali, **chiusi nella revisione 4** (vedi riga 28) |
| 28 | **R8 (scala tipografica e raggi) + L2 (raggio 13 px) + L5 (nessun messaggio per rete lenta)** | basso | **R8 chiuso**: scala chiusa a 8 dimensioni (11/13/15/16/17/22/28/36 px) con token `--fs-*`; raggi 10/12/16/22/28/999 con token `--radius-*`; **L2**: `12px 13px 0 0` → `var(--radius-sm) var(--radius-sm) 0 0`; **L5**: messaggio «Caricamento lento della mappa…» dopo 5 s di attesa (watchdog creazione a 8 s), verificato nel test «tessere lente (6 s)». Header ricalcolate (153/213/226/109/231) e tutti i numeri aggiornati |
| 29 | **Tema scuro assente** (era un limite dichiarato) e 3D con colore piatto + toast che citava il gesto sbagliato («Maiusc + trascina») | medio | **Tema chiaro/scuro** automatico dal dispositivo (e forzabile da Info: Automatico/Chiaro/Scuro, persistente); stile mappa scuro dedicato, palette scura di segnaposto/etichette/POI, scena 3D scura, marchio con tessera schiarita; **3D**: rampa di colore legata a `render_height`, gradiente verticale, luce 0.9/0.72; toast corretto in «Ctrl + trascina» (verificato: Shift+drag non ruota, Ctrl/right-drag sì; Maiusc+frecce ruotano/inclinano); in colonna il toast va in basso a destra dentro la mappa (non tocca i controlli). Dettagli in §11–§12 |
| 30 | **3D coperta solo da 2 test** (desktop + 390×844) e nessun test su gesti, tastiera, riduci-movimento, tablet/orizzontale, round-trip con la scheda | basso | nuovo `tests/e2e/three-d.spec.ts`: 6 test × 2 profili (camera/rampa/ritorno, rotazione mouse+tastiera, 390×844 con toast e nessuna sovrapposizione, marker in 3D → scheda → 3D ancora attiva, 768×1024 e 568×320, tastiera + reduced-motion); `tests/e2e/theme.spec.ts`: 5 × 2 (auto+runtime, scelta manuale/persistenza, contrasto token, layout scuro 6 viewport + dettaglio/Info, F1 pre-JS) |
| 31 | **F1 — lampo chiaro prima del JS in tema scuro** (con bundle ritardato 1,2 s, a 500 ms `body` era chiaro: la media query copriva solo `html`) | basso/medio | fallback scuro esteso a `body` (`html:not([data-theme]) body`) e due `meta theme-color` con `media` (chiaro `#9a3b26`, scuro `#161513`), aggiornati dal JS. Verificato con bundle ritardato 1,8 s: a 500 ms `data-theme` assente, `html` e `body` `rgb(22,21,19)`, meta scuro `#161513`, `#root` vuoto; a bundle caricato `data-theme=dark`, entrambi i meta `#161513`, stile Dark. Test «F1» in `theme.spec.ts` |
| 32 | **T1 — toast 3D copre l'attribuzione in colonna** per 2,8 s (48×38 px a 1440/768; 42×34 a 844/568) | basso | in colonna il toast sale a `bottom: 66px` (sopra l'attribuzione, 44 px + 14 px dal bordo): 568×320 → 371–556 × 181–254 (attribuzione 514–558 × 266–310, gap 12); 768×1024 → 478–756 × 903–958 (attribuzione 708–752 × 966–1010, gap 8); 844×390 → 529–832 × 269–324 (attribuzione 790–834 × 336–380, gap 12); 1440×900 → 1108–1428 × 779–834 (attribuzione 1380–1424 × 842–886, gap 8); nessuna sovrapposizione con controlli o pannello; test colonna esteso a `toast` vs `attrib` |
| 33 | **Pubblicazione non possibile**: backend Node (`node:sqlite`, `node:fs`) non eseguibile su Cloudflare; niente Turnstile, rate limit condiviso, retention automatica, notice licenze | medio (go-live) | **Worker + D1**: `functions/api/[[path]].ts` + `functions/_lib/core.ts` (stesso contratto API, 47/47 verifiche con `npm run test:worker` (all'epoca; oggi 50/50) su `wrangler pages dev` + D1 locale), `migrations/0001_init.sql`, `wrangler.toml`; **Turnstile** server-side + widget client (chiavi di test); **rate limit** su tabella D1 `rate_events` (40/ora, 6/ora, 10/15 min); **retention** 180 giorni + contatto cancellato alla moderazione; **notice** `THIRD_PARTY_NOTICES.txt` + link in Info; `_headers`/`_routes.json`/CSP. Dettagli in §13 e `docs/PUBLICATION.md` §0–§1.1 |
| 34 | **Segnaposto piccoli su telefono**: raggio 7 px, area di tocco ±9 px (utile 17 px), difficili da centrare col pollice | medio (UX mobile; richiesta utente) | `touchLike` in `MapCanvas.tsx`: su telefono raggio 10,5 (13 selezionato), alone 16/21 (opacità 0,24), bordo 2,8, POI 6/2,2, etichette 11,5–15 px, area di tocco **52×52 px** con scelta del segnaposto più vicino; desktop invariato (7/9, 20×20). Verificato in `ui.spec.ts`: 390×844 tocco a 25 px apre la scheda; 1440 clic a 30 px no, al centro sì |
| 35 | **Transizioni e UI datate**: cambi di stato secchi, niente cursore nel segmentato, nessuna elevazione, foglio piatto | basso/medio (percezione; richiesta utente) | Foglio in vetro (`--glass-strong` + blur 24) e `--ease-spring`; tabbar con pillola attiva `tab-pop`; segmentato con cursore scorrevole (`:has`, fallback senza); hover lift −2 px su schede/pulsanti/icone con `--shadow-float`; ingresso scheda `detail-in` + hero `hero-in` + `rise-in` a cascata (45–180 ms); `dot-pulse`, `zoom-in`, `toast-in`; reduced-motion con `animation-delay: 0s`; reduced-transparency su `.sheet`. Verificato in `ui.spec.ts` |
| 36 | **Tema scuro: placeholder foto chiaro su fondo scuro** (8 sedi senza foto): gradiente fisso `#fbf1ea → #f7ebe4` e icona `--brick` schiarita `#e08a6c` → contrasto reale `1,8:1, non rilevato dalla scansione precedente perché lo script assumeva un fondo scuro per `.card-photo-empty` | medio (leggibilità, tema scuro) | Token `--photo-empty-1/2/border` (scuro `#33251e/#3a241c/#4a2e23`); icona `#e08a6c` su fondo scuro → **≥ 4,5:1** (misurato in `ui.spec.ts` sul CSS reale, `5,5:1) |
| 37 | **Backend (revisione §12)**: R1 IP admin in chiaro in `rate_events`; R2 rate limit non atomico (12 report paralleli → 9 ok; 60 voti → 60 ok); R3 `x-device-id` scelto dal client senza tetto per IP; R5–R10 bassi (cookie morto, HSTS, notice non in precache, fail-open Turnstile, doc stale) | medio (prontezza go-live) | R1: chiave `admin:<hash(ip + sale)>` + `prune()` anche su login admin e voti; dump D1 (.sqlite + -wal) senza IP in chiaro. R2: `INSERT … SELECT … WHERE COUNT < max` atomico → 12 paralleli = 6×200 + 6×429; 60 paralleli = 40×200 + 20×429. R3: tetto per rete **60/ora** sui voti (40 device A + 20 device B → 429). R5–R10: HSTS in `_headers`; notice nel precache (25 voci all'epoca; oggi 22 voci uniche); cookie `fsm_admin` documentato non autenticante (cookie-only → 401); fail-open senza secret testato; doc allineati. `test:worker` **47/47** (all'epoca; oggi 50/50) |
| 38 | **3D solo estrusione generica**: nessun monumento riconoscibile; richiesta utente «continua a migliorare il 3d serviti d programm per la modellazione 3d precisa» | medio (resa 3D; richiesta utente) | **Revisione 11**: 5 monumenti modellati con **Blender 4.2.3 LTS** (`scripts/blender/build_landmarks.py`, sorgenti `models-src/*.blend`, GLB in `public/models/landmarks/`, manifest) da footprint/altezze OSM; resi con **Three.js** in custom layer MapLibre (`src/lib/landmarks3d.ts`) solo in 3D, lazy load, rimossi in 2D, fallback; verificati a pixel (`landmarks3d.spec.ts` 2×2: 3.412–3.716 px di differenza a 1440 e 2.576–2.763 px a 390 a seconda di frame/timing, il test asserisce ≥1.600 / ≥800; on/on2 = 0; centroidi sui monumenti, Castello 74k px a zoom 17,2; fallback ok) |
| 42 | **Monumenti 3D: precisione** (audit indipendente `docs/reviews/LANDMARKS_3D_AUDIT.md`, 6,5/10): P1 (a) estrusione generica `building-3d` più alta dei modelli (Diamanti 32,2 m vs 23,2 m: sporge ~35 px; a bearing 90 copre il 46,6% del modello); P1 (b) Diamanti costruito sull'OBB 51,6×52 m (2.680 m²) invece del footprint OSM (1.016 m²): tetto/bugne/finestre fuori footprint; P2 portale/ponte Castello in acqua/fuori fossato, portale/finestre Municipale, tetti su OBB Duomo/Ragione; P3 minori | medio (resa 3D) | **Aperto, dichiarato** (nessun P0; posizione/orientamento/scala 9/10, GLB 9/10, modellazione 5,5/10). Da chiudere in un ciclo successivo: maschera `building-3d` sui 5 monumenti + Diamanti sul footprint reale + ancoraggi portale/ponte; dettagli e misure nel report |
| 39 | **Prima scheda non intera su telefoni 320–400 px quando la prima sede ha titolo su 2 righe e stato «Chiude presto»**: piè di scheda su 2 righe (card 135–139 px > body 117–133 px); emerso alle 21:30, dipende dall'ora; un primo tentativo (spaziature di sheet-head/chips a ≤412) spostava lo sheetTop a 390 ed è stato ritirato | medio (UX telefoni) | Fix **solo sulla scheda** (sheet/head/chips/sheetTop/header invariati: 320→290, 360→346, 375→373, 390→550, 400→506, 412/413→621, 414→602, 430→638, 768/1440→231, 568×320→109): **≤412 px** `.card` padding 9 px e `.card-foot` margin-top 4 px → 360–400: body 133,4 ≥ card max **131,3**; 412: 105,8; 413+: 113,8. **≤359 px**: nascosto l'orario dettagliato nel piè (resta pillola + posti; orario nella scheda) + gap 4×6 → 320: body 117,2 ≥ card max **107,6**. Probe 12 viewport: `firstFits` e `fitsAll` veri ovunque; `theme.spec`, `responsive.spec`, `ui.spec` e suite 199/199 all'epoca (oggi 203/203 su 14 file, build 19/12 00:03) |
| 41 | **Hardening pre-pubblicazione (revisione 13)**: audit indipendenti (QA 9,5/10; sicurezza 0 P0/P1 con 3 P2; UX 8,2/10 con 3 P1; performance 0 P0; monumenti 6,5/10 con 2 P1) — SEC-01 rate limit admin limitato a `/session`; SEC-02 privacy non veritiera su IP verso Cloudflare/Turnstile; UX P1 ricerca senza accenti/categorie/sinonimi e filtri inerti su «Aperto»; PERF miniature 640 px per card da 62 px e precache/icone non dichiarate; 3D senza feedback su rete lenta | alto/medio (go-live) | **Revisione 13**: SEC-01 limiter su tutte le rotte admin + reset su login valido + `ADMIN_TOKEN` ≥ 24 (worker 50/50); SEC-02 Info → Privacy e `RatingPanel` riscritti (IP in chiaro verso Cloudflare/Turnstile, hash con sale: 24 h / 180 gg; titolare e contatti via issue GitHub); SEC-04 quota report dopo validazione+Turnstile; SEC-06 cache `_headers`; SEC-07 header di sicurezza su `/api/*`; UX P1 ricerca tollerante + filtri coerenti Mappa/Aperto + nota POI Lidl; PERF miniature 160 px (14 file, 68 KB), preconnect, timeout 20 s GLB + toast fallback, CSS morto rimosso; `hardening.spec.ts` 2×2; 203/203 E2E (14 file), 50/50 worker, 15/15 unit; dettagli §18 e `docs/reviews/` |
| 40 | **Il cerchio «i» dell'attribuzione MapLibre** — richiesta utente: «rimuovi questa parte (il cerchio con le i all'interno) che indica da dove sono state prese le mappe» | medio (richiesta esplicita; vincolo legale di attribuzione) | **Revisione 12**: rimosso il controllo attribuzione MapLibre (nessun `.maplibregl-ctrl-attrib` / `.maplibregl-ctrl-attrib-button`; niente popup da aprire); al suo posto la riga statica `.map-credit` con i 3 link obbligatori (© OpenStreetMap contributors, OpenMapTiles, OpenFreeMap), sempre visibile sopra il foglio in overlay e in basso a destra in colonna, nascosta solo durante il toast 3D in overlay (2,8 s) e in caricamento/errore (dove il credito è nell'avviso); 11 px, vetro, contrasto 9,3:1 chiaro / 10,2:1 scuro; verificata in 5 configurazioni + toast/colonna/errore (`attribution.spec.ts` 2×2 = 4) |
| 43 | **UI «AI-looking» e sovraccarica** (design review BEFORE 00:18–00:31: 6,5/10 prodotto, 5,5/10 «non sembra generato»): header 226 px (26,8%) a 390, filtri su 2 righe, Info 10 sezioni/998 parole/5,74 schermate, dettaglio 3,16 schermate, 20 `backdrop-filter`, 41 ombre, 12 gradienti, serif in 7 ruoli, micro-label 11 px uppercase con trattino, 18 pillole piene, card 105,8 px/~25 parole, «posti» non filtrati, POI sovrapposto a foglio/credito | alto (percezione/qualità) | **Revisione 15 «Quiet map»** (build 01:48): design system v3 in `src/styles.css` + `styles-detail/info/admin.css`; superfici solide (0 blur/0 gradienti decorativi), Inter per tutta la UI e Instrument Serif solo wordmark, 0 uppercase, terracotta solo CTA/barretta tab, 1 ombra soft + sheet, pallino+testo al posto delle pillole piene; header 172 px (153 a 320 e 360×640; 180 in colonna; 109 in orizzontale), strip 378 px a 390, sheetTop invariato; filtri 1 riga con «Tutti» sticky; card 108/111/131 px, «Categoria · Via», posti filtrati (`shownSeats`); dettaglio 1 CTA + Orari aperti + 5 sottogruppi (1,87 schermate/99 parole); Info 5 gruppi (1,49 schermate/174 parole a 390; full-page in colonna); Admin a schede sotto 760 px; POI senza doppio pannello, credito visibile; contrasto 0 fail (85/174/103/68/5; min 4,80/6,32); `hardening`/`detail`/`theme`/`three-d`/`ui`/`responsive` aggiornati, 203/203 (14 file), 50/50 worker, 15/15 unit; design review AFTER **8,5/10 prodotto, 8/10 non-sembra-generato**, P1 applicati in build 01:48; dettagli §20 e `docs/reviews/DESIGN_REVIEW_*.md` |
| 44 | **3D «tutta buggata» nella zona del Castello** (segnalazione utente): l'estrusione generica `building-3d` (OSM × 1,4) copriva i modelli con lo stesso footprint: Castello 19 parti OSM (torri 48/44/34 m → fino a 67 m vs modello 35,2 m), Duomo 18–35 m → 49 m vs 21,2 m, Municipale 30/29 m → 42/40,6 m vs 31,2/30,2 m, Ragione 26 m → 36,4 vs 27,2, Diamanti 23 m → 32,2 vs 23,2; z-fighting sulle pareti. Portale e ponte del Castello su lato OBB SE, in acqua (portale a 11,0 m dalle mura; ponte 18,2 m dal muro, 1,1 m fuori dal fossato) | alto (resa 3D; richiesta utente) | **Revisione 17** (`811bbd9`): maschera `building-3d` (`distance` su 14 poligoni/MultiPolygon di `src/data/monument-masks.json`, generato da `npm run masks`; `BUILDING_HEIGHT_SPEC` e colore base 2D dentro la maschera): 45 edifici OSM spenti (Castello 19, Duomo 11, Municipale 10, Ragione 4, Diamanti 1); portale e ponte del Castello ricostruiti sul lato SW (ponticello OSM way 265042968): portale in pietra sul muro di cinta (7,6 m, apertura 5,6 m), ponte fino al bordo del fossato (impalcato 5,0 m, parapetti 0,58–1,02 m); GLB ricostruiti (Castello 4.616 tri/259.548 B; totale 23.748 tri/1.607.568 B); pixel cambiati vs 01:48: 1440 b0 371.930, b90 262.616, piazza 344.519, 390 50.759; D1/D3 risolti, D2/D4/D5/P3 aperti; dettagli §21 e `docs/LANDMARKS_3D.md` §8 |
| 45 | **Rifiniture UI** (richiesta utente «migliora anche la ui»; residui design review AFTER): titolo foglio «Sale studio» (ripetuto con brand-sub), 11 px su brand-sub/tab/etichetta 3D, empty ricerca/filtri senza reset, «Aperto adesso» con 0 sedi senza contesto, canvas senza focus ring, token/CSS morti (19 token chiaro/16 scuro, `.update-banner`) | basso/medio (percezione) | **Revisione 17** (`811bbd9`): titolo foglio **«Dove studiare»** (brand-sub resta «Ferrara · sale studio»; su Aperto «Aperto adesso»); **12 px** su `.brand-sub`, `.tab`, `.map-3d-label` (token `--fs-12`; credito/legale/FIT restano 11 px; header invariato 172/153/180/109); empty state con scheda tenue + pulsante 44 px «Azzera ricerca e filtri» (azzera query/categorie/onlyOpen, funziona su Mappa e Aperto); «Aperto adesso» con 0 sedi: blocco compatto «Nessuna sede aperta in questo momento» + heading «Chiuse o da verificare» (a 390 la prima scheda chiusa è visibile, 36 px; a 320 20 px); focus ring `2.5px var(--brick)` sul canvas; rimossi 19 token chiaro/16 scuro non usati e regola morta `.update-banner`; micro-polish (`::selection`, focus ricerca, `.btn:active`, hover chip/tab, `text-wrap: balance`, scrollbar-color, `.poi-address` wrap); geometrie invariate, contrasto 0 fail (85/174/103/68/5; min 4,80/6,32); `ui.spec.ts` invariato, nessun test modificato |
| 46 | **UI: legenda assente, colori della mappa non spiegati; riapertura non visibile in «Aperto adesso»; «Inquadra» a testo** (richiesta utente «migliora anche la ui», secondo giro): nessun modo per capire cosa significano i colori dei cerchi e delle aree; nelle sedi chiuse non si vede quando riaprono e l'elenco non è ordinato per riapertura; il controllo «Inquadra tutte le sedi» è l'unico a testo «FIT» | basso/medio (percezione, orientamento) | **Revisione 18** (`3051a71`, build 16:01): legenda della mappa (dialogo solido con 8 righe: 4 stati delle sedi, monumenti/POI, parchi, acqua, posizione, vista 3D; colori da `MARKER_PALETTES`/`MAP_AREA_COLORS`; Esc/X/tocco fuori, focus gestito; 358×665 @390, 288×536 @320, 390×629 @1440); in «Aperto adesso» le sedi chiuse mostrano «Apre lunedì alle 08:00» (`.card-next`) e l'elenco «Chiuse o da verificare» è ordinato per riapertura (`nextOpeningKey`; senza apertura prevista in fondo); «Inquadra tutte le sedi» a icona `FitIcon`; controlli mappa = 4 (posizione, 3D, inquadra, legenda), nessuna sovrapposizione; 203/203 E2E (8,3 min; aggiornati `responsive`, `a11y`, `app`), 50/50 worker, 15/15 unit; deploy 16:01 `d584f3b8`, verifica 28/28; dettagli §22 |
| 47 | **Dopo un aggiornamento del modello 3D il client mostra ancora il GLB vecchio** (reclamo utente ripetuto: «la parte 3d è tutta buggata nella zona del castello» anche dopo i fix 3D verificati su browser puliti): GLB con URL stabile `/models/landmarks/castello-estense.glb`, `Cache-Control: public, max-age=2592000` (30 gg), manifest letto con `fetch(cache: "force-cache")` e precached, service worker `CacheFirst` su `/models/landmarks/` (cache `fsm-landmarks`): stesso URL = stessa chiave anche dopo un nuovo deploy. Nuovo deploy → nuova SW + nuovo JS (maschera, auto-reload) ma GLB vecchio per 30 gg; finché il vecchio JS era in esecuzione tornavano anche le estruzioni OSM non mascherate. Non era geometria (rev17 corretta) ma cache del client | alto (l'utente vedeva ancora il 3D rotto) | **Revisione 19** (`cde8222`): `scripts/blender/build_landmarks.py` genera `sha1` (12 hex) per ogni modello + `cacheBust` e `generated: 2026-12-19` nel manifest (5.632 B); `src/lib/landmarks3d.ts`: manifest con `cache: "no-store"`, GLB richiesti come `file + "?v=" + sha1`; `vite.config.ts`: manifest `NetworkFirst` (`fsm-landmarks-manifest`, timeout 4 s) prima della regola modelli, modelli `CacheFirst` su `fsm-landmarks-v2` (maxEntries 24, 30 gg); `public/_headers`: `manifest.json` → `no-cache` dopo `/models/landmarks/*` (live: `public, max-age=2592000, no-cache`, vince no-cache); test: `landmarks3d.spec.ts` (GLB con `?v=<12hex>`, sha1 nel manifest = sha1 del file), `verify-deploy.mjs` (28 check, manifest con sha1, GLB con `?v=sha1`); simulazione cliente stantio: vecchio GLB 256.148 B in `fsm-landmarks` → nuovo deploy → auto-reload → JS `index-CloZo5YL.js` → manifest 5.632 B → GLB `?v=8d13d2a437b3` 259.548 B → `fsm-landmarks-v2`; hook 5 modelli pronto. Deploy 16:01 `d584f3b8` ( 6 file), verifica 28/28; dettagli §23 e `docs/LANDMARKS_3D.md` §9 |
| 48 | **D2 — Diamanti costruiti sull'OBB 51,6×52 m (2.680 m²) invece del footprint OSM (1.016 m²)** (audit LANDMARKS: 3.108 punte su 3.108 fuori footprint, fino a 37 m; tetto/bugne/finestre fuori dal palazzo) | medio (precisione 3D) | **Revisione 20** (`ebd79b1`): tutto sul footprint reale a uncino (10 pt attorno al giardino): tetto `roof_follow` (`fsm_roof` max 0,4 m fuori; era 36,7); **1.284 bugne** solo sulle facciate su strada (erano 3.108; niente bugne su giardino/baia), **6 cantonali** sui vertici del footprint (A–F; prima 4 sull'OBB), portale est su Corso Ercole I d'Este al centro del lato D→E, **82 finestre** (2 file × 41) su tutte le facciate su strada; `fsm_stone` max 0,6 m (era 37,0), `fsm_dark` max 0,5 m (erano 588/588 vertici fuori); tris **6.216** (era 12.838), GLB **461.392 B** (era 996.064); bounds x −26,5..26,4 / y −29,2..33,8 |
| 49 | **D4 — Municipale: portale e finestre sull'OBB** (audit: 12/12 vertici del portale fuori, 492/492 delle finestre, media 8,5 m) | medio (precisione 3D) | **Revisione 20** (`ebd79b1`): portale e **6 finestre** (2 file × 3, passo 4,2 m) sul muro reale lato piazza (catena SE (26,44)→(59,−34), 85 m); portale nella posizione prevista (proiezione del vecchio centro OBB, ≈(36,6; 18,9)), max **0,4 m** fuori (era 4,2 m); finestre max **0,4 m** (erano 492/492 fuori); restano fuori solo le feritoie delle torri Vittoria/Orologio (torri separate: 32–33 m, atteso); tris **3.239** (era 3.335), GLB **181.016 B** (era 186.200) |
| 50 | **D5 — tetti Duomo/Ragione sull'OBB sospeso** (audit: Duomo 14/14 vertici fuori, max 14,9 m; Ragione 14/14, max 9,6 m) + portico Ragione e finestre Duomo sul lato OBB | medio (precisione 3D) | **Revisione 20** (`ebd79b1`): Duomo e Ragione con `roof_poly` sul footprint — Duomo `fsm_roof` max **0,5 m** (era 14,9), Ragione max **1,0 m** (era 9,6); Ragione: portico/colonne/loggia/finestre sulla **catena reale** del muro verso la piazza (17 campate, 18 colonne; `fsm_stone` max 0,9–1,2 m, era 10,2–10,3), fianchi con finestre sul muro reale; Duomo: finestre alte sui fianchi sul muro reale (`fsm_dark` max 2,2 m; restano i portali/rosone/facciata in pietra sull'OBB ruotato ≤ 2,2 m, noto e dichiarato); tris: Ragione 2.079 (era 2.258), GLB 114.936 B (era 123.716); Duomo 770 (era 701), GLB 45.892 B (era 42.040); restano D6/P3 e le torri separate (atteso) — dettagli §24 e `docs/LANDMARKS_3D.md` §10 |

Nota: le righe 8, 17, 18, 27 e 32 descrivono l'attribuzione MapLibre dell'epoca (cerchio «i» 44×44): dalla revisione 12 (riga 40) il controllo è rimosso e sostituito dalla riga statica `.map-credit` con 3 link.

Tra i difetti corretti, il n. 1 (accesso admin) e il n. 2 (errore tessere) non erano coperti dai test esistenti: sono stati scoperti con sonde browser reali e ora hanno test dedicati.

## 4. Layout adattivo — 16 viewport

> **Storico (revisione 14, build 00:03)**: la tabella e le note seguenti descrivono il layout **prima** del redesign di revisione 15. I valori correnti (header 172 a 390/375/400–430, 153 a 320 e a 360×640, 180 in colonna; mappa visibile 378/193/137 px; filtri in una riga scorrevole con «Tutti» sticky; card 108–131 px; prima card intera ovunque; sheetTop invariato) sono nel **§20** e nella tabella «Numeri verificati sulla build 19/12 13:44 (test) / 13:40 (deploy)».

Misura con `.tmp/measure_restyle.mjs` (richieste OpenFreeMap annullate), viewport da 320×568 a 2560×1440, portrait e landscape. Dati completi in `.artifacts/restyle/layout.json`; screenshot `WxH-mappa.png` nella stessa cartella.

| Viewport | Modalità | `snap` | Header | Sheet top | Controlli (x,y; w) | Zoom (x,y) | Overflow | Tap min | Sovrapposizioni |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 320×568 | overlay | peek | 153 | 290 | 12,163; 168 | 264,163 | 0 | 44 | nessuna |
| 360×640 | overlay | peek | 213 | 346 | 12,223; 168 | 304,223 | 0 | 44 | nessuna |
| 375×667 | overlay | peek | 226 | 373 | 12,236; 168 | 319,236 | 0 | 44 | nessuna |
| 390×844 | overlay | peek | 226 | 550 | 12,236; 168 | 334,236 | 0 | 44 | nessuna |
| 414×896 | overlay | peek | 226 | 602 | 12,236; 168 | 358,236 | 0 | 44 | nessuna |
| 430×932 | overlay | peek | 226 | 638 | 12,236; 168 | 374,236 | 0 | 44 | nessuna |
| 568×320 | colonna | — | 109 | 109 | 284,156; 64 | 512,12 | 0 | 44 | nessuna |
| 667×375 | colonna | — | 109 | 109 | 294,211; 64 | 611,12 | 0 | 44 | nessuna |
| 844×390 | colonna | — | 109 | 109 | 368,226; 64 | 788,12 | 0 | 44 | nessuna |
| 768×1024 | colonna | — | 231 | 231 | 340,854; 64 | 704,20 | 0 | 44 | nessuna |
| 834×1194 | colonna | — | 231 | 231 | 340,1024; 64 | 770,20 | 0 | 44 | nessuna |
| 1024×768 | colonna | — | 231 | 231 | 399,598; 64 | 960,20 | 0 | 44 | nessuna |
| 1280×800 | colonna | — | 231 | 231 | 440,630; 64 | 1216,20 | 0 | 44 | nessuna |
| 1440×900 | colonna | — | 231 | 231 | 440,730; 64 | 1376,20 | 0 | 44 | nessuna |
| 1920×1080 | colonna | — | 232 | 232 | 440,910; 64 | 1856,20 | 0 | 44 | nessuna |
| 2560×1440 | colonna | — | 237 | 237 | 440,1270; 64 | 2496,20 | 0 | 44 | nessuna |

Note:

- **Snap iniziale**: in overlay il foglio parte sempre da `peek` (mappa protagonista); in colonna il foglio è statico. `half` e `full` si raggiungono con la maniglia o il chip. `data-snap` in overlay: 320–430 → `peek`; in colonna resta `half` come valore inerte.
- **Nessuna funzione nascosta**: controlli, zoom, credito dati, ricerca, filtri, tab e schede sono visibili in tutti i 16 viewport. Il credito dati lascia il posto al toast 3D in overlay (2,8 s) e torna dopo; in colonna restano entrambi. Uniche eccezioni: il foglio a schermo intero in overlay (`data-snap="full"`, che copre la mappa per scelta) e lo stato di errore della mappa (`data-map="error"`), che nasconde controlli e zoom inutili e mostra «Riprova»; durante il caricamento e in errore il credito dati è nell'avviso (nessun doppione).
- **Nessuna sovrapposizione** tra intestazione, foglio, controlli, zoom, credito dati, avviso e tabbar (controllo automatico su coppie di rettangoli, tolleranza 0,5 px), verificata anche per lo stato di caricamento/errore.
- **Nessun overflow orizzontale** e nessun testo troncato fra `brand-title`, `brand-sub`, `tab`, titolo del foglio.
- **Tap target**: `.tab`, `.chip`, `.icon-btn`, `.sheet-grip` ≥ 44×44; zoom 44×44 (entrambi), pulsante 3D 64×44, clear ricerca 44×44; il credito dati è una riga statica con link inline (esente da 44 px, WCAG 2.5.8); ricerca alta 44–46 px con font 16 px. Minimo misurato 44×44.
- **Prima scheda interamente visibile** nel foglio a ogni viewport (altezza reale della card / spazio visibile, `fits: true`): 320×568 **107,6 px** (max tra le 18 card; regola ≤359 px); 360–400: body 133,4 ≥ card max **131,3** (regola ≤412 px); 412: 105,8; 413+: 113,8; 360/375/390/414/430 113,8; 568×320 e 667×375 121,8; 844×390 102,6; 768×1024 132,8; 1440×900 113,8; 2560×1440 125,5. Il riepilogo ridondante è stato tolto dal foglio: i conteggi stanno nel sottotitolo («18 luoghi · 1.635 posti»).
- **Filtri**: da 360 px in su e in colonna vanno a capo (tutte e 5 le chip visibili per intero, 2 righe); a ≤359 px e in orizzontale restano in una riga con scorrimento, sfumatura a destra, rotella (verificato: `scrollLeft` 0→80/160/200), focus da tastiera e swipe. A 320 px sono visibili 3 chip su 5 (Tutti, Aperto ora, Biblioteca); in orizzontale 568×320 2 su 5 (Tutti, Aperto ora); «Aperto ora» è sempre visibile all'inizio.
- **Orizzontale**: header 109 px (marchio nascosto, ricerca 44, chip 44 con scorrimento); `.sheet-head` nascosto; prima scheda intera (122/122 a 568×320 e 667×375; 103/103 a 844×390).
- **Colonna**: pannello 320 px (768×1024), 379 px (1024×768), 420 px (1280, 1440, 1920, 2560); in orizzontale compatto 270–360 px. Tab in fondo al pannello; «Espandi/Riduci» e maniglia nascosti (non sarebbero utili); in orizzontale compatto sono nascosti anche riga del marchio e intestazione del foglio.
- Le misure delle altezze di intestazione (153/213/226/109/231 a 1440; 1920: 232; 2560: 237) sono il risultato di `ResizeObserver` sul contenuto reale; `--map-top` e le altezze del foglio derivano da esse.

**Numeri verificati sulla build 19/12 16:02 (test) / 16:01 (deploy)** (revisione 20, commit `ebd79b1`; usati in questo documento, in `CHECKLIST` e in `MASTER_REVIEW.md`). La build di **deploy** (con `VITE_TURNSTILE_SITE_KEY`) è quella online; la build di **test** (senza sitekey) è usata da E2E/CI. Le sezioni §18–§21 restano storiche (revisioni 13–17).

| Voce | Valore misurato |
| --- | --- |
| Build | **deploy 16:01** (online, con sitekey): `index-CloZo5YL.js` 1.453.776 B (gzip 400.789 B), `index-D0vw3OQF.css` 125.104 B (gzip 20.970 B), precache log 25 voci / 2.396,21 KiB; cache reale ≈2.702.663 B (misurata su build di test in rev19; deploy ≈2.702.687 B, −1 B di manifest) = **2.639,3 KiB** (incl. 3 icone 248.963 B). **test 16:02** (senza sitekey, E2E/CI): `index-XzbU6g0m.js` 1.453.752 B (gzip 400.767 B), stesso CSS, precache 25 voci / 2.396,19 KiB. Chunk 3D fuori precache: `three.core` 370.768 B, `three.module` 330.760 B, `GLTFLoader` 44.267 B; modelli **5 GLB 1.062.784 B** (Castello 259.548 B, 4.616 tri; Duomo 45.892 B, 770 tri; Diamanti 461.392 B, 6.216 tri; Ragione 114.936 B, 2.079 tri; Municipale 181.016 B, 3.239 tri; totale **16.920 tri**) + `models-src` 4,5 MB; **manifest 5.631 B** con `sha1` e `cacheBust`; map-style 60.471/60.462 B; miniature 160 px invariate; suite **203 E2E (14 file) + 50 Worker + 15 unit** |
| 3D telefono 390×844 | `peek` 232 px → sheetTop **550**, mappa visibile **378 px** (header 172); pitch 57°, bearing −21°, **184 edifici**; toast 250×55 a y 487–542 |
| 3D desktop 1440×900 | pitch 57°, bearing −21°, **276 edifici**; credito dati statico 350×21 (1076–1426 × 867–888), 3 link, nessun cerchio i |
| Peek a 320×568 | foglio **216 px** (striscia mappa 137 px); prima scheda **108 px**; credito dati 10–260 × 248–284 (2 righe) |
| Prima scheda intera (revisione 15) | Card 108 px a 320, ~111 px a 360–430 e 1440, 131 px a 768; prima card intera a tutte le larghezze (probe `fitsAll`/`firstFits`; test indipendente dall'ora) |
| Hero (dettaglio) | 390×844: 16:9, **223 px**; 1440×900: **560×339** (max-width 560); titolo Inter 28/650; 1 CTA primaria «Indicazioni» + «Chiama»/«Sito» |
| Segmentato (dettaglio) | 2 tab (Informazioni / Valutazione) in alto; dettagli e misure in §20 |
| Contrasto (scansione `.tmp/contrast_audit.mjs` + `contrast_dark.mjs`) | mappa **85**, dettaglio info **174**, dettaglio rating **103**, Info **68**, admin **5** elementi; **0 falliti** in chiaro e scuro (rieseguito in revisioni 17 e 18: invariato); minimo **4,80** chiaro (muted 11/13 px; brand-sub ora 12 px, sempre 4,80) / **6,32** scuro (prima: 103/185/120/65/5; la UI semplificata riduce gli elementi; Info 68). Design review AFTER: 0 fail su 90/182/74 elementi (sua sonda, min 4,80/6,32) |
| Filtri (revisione 15) | **1 riga scorrevole 48 px** a tutte le larghezze (5 chip; `scrollW` 544 a 390); **senza mask fade**; «Tutti» **sticky a sinistra** (resta visibile anche a scroll massimo: x=14); «Aperto ora» visibile a ogni viewport; «Espandi» resta testo a destra; su «Aperto» il chip «Aperto ora» è nascosto (4 chip); prima: 2 righe/100 px a 360–430 |
| Pannello | 320 px (768) · 379 px (1024) · 420 px (1280–2560) · 270–360 px in orizzontale |
| Dimensioni di testo effettive (computed style) | revisione 15: mappa 11/13/15/16/22 · dettaglio 11/13/15/16/17/22/28 · info 11/13/15/16/17/22/28 · admin 13/15/16/22/28 → unione **11/13/15/16/17/22/28/36 (8)**; Inter per tutta la UI, Instrument Serif solo wordmark |
| Raggi effettivi (computed style) | revisione 15: token 8/10/14/20/24/999 px; forme 10/14/20/22 + `50%` (9–10 raggi distinti; prima 6 token/14 forme/12 raggi) |
| Scala tipografica | 8 dimensioni: **11 / 13 / 15 / 16 / 17 / 22 / 28 / 36 px** (16 solo input e ricerca; 36 solo valutazione); token `--fs-*` in `src/styles.css`; Inter per la UI, Instrument Serif solo wordmark (revisione 15) |
| Raggi | revisione 15: token **8 / 10 / 14 / 20 / 24 / 999 px** (+ `50%`); forme 10/14/20/22; 9–10 raggi distinti (da 12) |

## 5. Contrasto del testo (WCAG 2.2 AA)

Misura sul DOM reale (`.tmp/contrast_audit.mjs`), con fusione dei fondi semitrasparenti e gestione dei gradienti; soglia 4,5:1 per testo normale, 3:1 per testo grande. Scansione di tutti gli elementi con testo diretto visibile:

| Vista | Elementi con testo | Sotto soglia | Minimo misurato |
| --- | --- | --- | --- |
| Mappa (390×844) | 103 | **0** | 4,80 (`brand-sub` su carta) |
| Dettaglio — Informazioni | 185 | **0** | 4,80 (testi `muted` su carta) |
| Dettaglio — Valutazione | 120 | **0** | 4,80 |
| Info | 65 | **0** | 4,80 |
| Admin (login) | 5 | **0** | 5,19 |

**Tema scuro** (`.tmp/contrast_dark.mjs`, contesto `colorScheme: dark`): stessa scansione su mappa, dettaglio info/rating, Info (65 elementi) e admin → **103 / 185 / 120 / 65 / 5 elementi, 0 sotto soglia, minimo 6,32** (testi `muted` su superficie notturna).

**Etichette mappa scure** (colore su alone, calcolate; revisione 10): strade principali `#e6dccb` su `#1a1916` **12,95**; secondarie `#d2c8b6` **10,61**; quartieri `#d6ccbd` **11,08**; città `#f2ecdf` **14,93**; paesi `#e2d8c7` **12,46**; villaggi `#c9bfae` **9,67**; aerodromo `#cdbfa9` **9,73**; acqua `#a6d8ee`/`#0b1c26` **11,32**; parchi `#a9d49a`/`#10251a` **9,66**; POI `#d6ccbd` **11,08**. Tutte ≥ 4,5:1 (minimo 9,66).

Coppie chiave ricalcolate (18/12/2026): inchiostro `#201b17` su carta `#f8f4ed` **15,57**; inchiostro tenue `#4c443d` **8,70**; grigio caldo `#756a60` **4,80** su carta / **5,19** su superficie; terracotta `#9a3b26` **6,33** su carta / **6,83** su superficie; bianco su terracotta **6,94**; gradiente del pulsante primario: minimo **6,00** su `#a8432b` (massimo 9,53 su `#7a2c1b`); pillole: aperto **6,52**, chiude presto **6,12**, chiuso **5,26**, da verificare **6,70**; crema del logo `#fbf4e6` su terracotta **6,34**, su `#b54c31` **4,75**.

**Etichette della mappa** (colore su alone, calcolate; revisione 10): strade principali `#5b452e`/`#fff9ea` **8,56**; secondarie `#6a543c` **6,79**; quartieri `#6a5238` **6,95**; acqua `#1f6285` su `#eaf6fc` **6,07**; parchi `#33682f` su `#eef7e6` **6,04**; POI `#6a5846` **6,45**; aerodromo/villaggi `#715a41` **6,17**; città `#3d2f21` **12,29**. Tutte ≥ 4,5:1 (minimo 6,04). La scansione DOM non include le etichette della mappa (canvas WebGL): questi valori sono calcolati da colore e alone dello stile, come per il tema scuro.

## 6. Mappa: rendering, 3D, errori

Con rete attiva (build del 18/12, `.tmp/map_probe*.mjs`):

- Stile `/map-style.json`: **54 layer nello stile** + 7 layer applicativi aggiunti a runtime (venues-halo, venues-points, venues-labels, pois-points, pois-labels, user-ring, user-dot) = **61 layer** nell'istanza; sorgente `openmaptiles`; 0 errori console, 0 risposte ≥ 400, 0 richieste fallite.
- A zoom 14,1 (1440×900, mappa 1020×900): 15 sedi visibili su 18, 272 edifici, 22 poligoni d'acqua, 3 parchi, 171 strade secondarie, 610 minori, 214 di servizio, 172 sentieri, 9 tratte ferroviarie, 251 puntini POI (25 classi, ranghi 1–6), 6 POI dell'app (5 monumenti + stazione; 3 etichette visibili a zoom 14,5: Palazzo dei Diamanti, Castello, Duomo), 11 etichette di sede su 15 visibili (le altre nascoste per collisione, raggiungibili da marker/elenco).
- **3D desktop** (1440×900): stato iniziale pitch 0, bearing 0, `building-3d` = `none`; dopo un tocco **pitch 57, bearing −21**, layer `visible`, **276 edifici** estrusi, `#map[data-pitch]="57"`; dopo il secondo tocco pitch 0, bearing 0, layer `none`, `data-pitch="0"`. Etichetta «3D» visibile sul pulsante (64×44), `aria-pressed`, `dragRotate` attivo in 3D. Toast «Vista 3D attiva: ruota con due dita o Ctrl + trascina» (corretto nella revisione 5: il gesto mouse è Ctrl + trascina / tasto destro, non Maiusc).
- **3D telefono** (390×844): il foglio parte da `peek` (232 px); attivando il 3D resta `peek` con sheetTop **550** e **378 px** di mappa visibile sotto l'intestazione (header 172; revisione 15); pitch 57°, bearing −21°, layer `visible`, **184 edifici**; `aria-pressed="true"`; toast 250×55 a y 487–542, sopra il foglio (550) e senza sovrapposizioni con i controlli (236–280); durante il toast il credito dati (10–360 × 523–544) è nascosto e torna visibile a toast chiuso.
- **3D — revisione 10** (sostituisce la rampa beige della revisione 5): gli edifici hanno una **rampa terracotta** legata ad altezza reale (`render_height`) con `fill-extrusion-vertical-gradient: true` e opacità **1**: chiaro `0 #fbe7c8 → 8 #f4cd9c → 16 #e9ab6f → 28 #d88248 → 42 #bb5f2e → 60 #9c4a24`; scuro `0 #7a5236 → 10 #9c633e → 22 #c67c46 → 36 #e39655 → 52 #f5b273`. Altezza: `max(7, render_height × 1,4)` (esagerazione verticale dichiarata, min 7 m). Luce 1,0 (chiaro) / 0,9 (scuro), cielo `#a9ccea`/`#0a1524`. A 390×844: 184 edifici; a 1440×900: 276. Pixel di tetto terracotta nella mappa: 2D 0,07% → 3D **16,7%** (390 chiaro), 0,07% → **10,5%** (1440 chiaro), 0,08% → **44,6%** (390 scuro), 0,06% → **43,0%** (1440 scuro); saturazione media 2D→3D: 0,154→0,299 (390 chiaro), 0,225→0,523 (390 scuro). Dettagli in §15.
- **3D — gesti verificati** (sono quelli che MapLibre supporta davvero): **due dita** in rotazione sul touch; **Ctrl + trascina** (o **tasto destro** trascinato) con il mouse; **Maiusc + frecce** da tastiera (←/→ bearing, ↑/↓ pitch). Verificato che **Maiusc + trascina NON ruota** (era il testo sbagliato del toast); Ctrl+drag e right-drag sì: right-drag porta il bearing da −21° a 67°, il pitch resta 57°. Da tastiera: Maiusc+←/→ cambia il bearing, Maiusc+↑ porta il pitch a 60° (massimo MapLibre), Maiusc+↓ lo riduce (57→37). Il secondo tocco sul pulsante 3D riporta pitch 0, bearing 0, layer `none`, `data-pitch="0"`. Invio/Spazio attivano e disattivano il 3D; con «riduci il movimento» la camera va a 57° senza animazione. 
- **Errore tessere** (bloccando `tiles.openfreemap.org`): `data-map="error"` entro ~3,2 s, avviso `role="alert"` «Mappa non disponibile: controlla la connessione.» + credito dati + «Riprova» **77×44**, controlli, zoom e credito dati nascosti (il credito è nell'avviso); sbloccando e premendo «Riprova» → `data-map="ready"`, `tilesLoaded=true`, edifici/acqua/strade renderizzati (>10 feature di base), stile «Ferrara Study Map - Apple-inspired»; nessun avviso residuo.
- **Tessere lente** (ritardo 6 s su tutte le richieste): a 5 s l'avviso di caricamento mostra «Caricamento lento della mappa…» (con credito dati); il watchdog da creazione (8 s) non scatta perché la prima tessera arriva a ~6 s; il caricamento completo (circa 20 richieste su 6 connessioni, tutte ritardate 6 s) si chiude intorno ai **20 s**, quando lo stato passa a `ready` e l'avviso sparisce. Verificato dal test E2E «tessere lente (6 s)»: messaggio «lento» visibile con `data-map="loading"`, poi `ready` entro 20 s.
- **Ritorno della connessione**: se la mappa è in errore e arriva l'evento `online`, la mappa viene ricreata da sola e torna `ready` (test E2E); in alternativa «Riprova». Se le tessere arrivano dopo l'errore senza nuovo tentativo, lo stato torna `ready` appena `sourcedata` riceve una tessera di base dopo il load.
- **Errore stile** (bloccando `/map-style.json`): avviso `role="alert"` + «Riprova»; retry a stile ancora bloccato resta in errore; sblocco → ready. Verificato a 390×844, 320×568 e 1440×900.
- **Credito dati (revisione 12)**: rimosso il controllo attribuzione MapLibre (niente cerchio «i», niente popup): riga statica `.map-credit` con `© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap`, 3 link (`target=_blank`, `rel="noopener noreferrer"`), `role="note"`, `aria-label="Fonti dei dati cartografici"`, 11 px, vetro. Posizione: overlay in basso a sinistra sopra il foglio (390×844: 10–360 × 523–544, 350×21; 320×568: 10–260 × 248–284 su 2 righe; 360/375: 2 righe; 400/414/430: 1 riga); colonna in basso a destra (1440: 1076–1426 × 867–888; 768: 416–754 × 976–1012; 568×320: 366–554 × 272–308; 844×390: 480–830 × 357–378; 1920: 1543–1906 × 1047–1068). Contrasto calcolato: **9,3:1 chiaro / 10,2:1 scuro** (link inclusi, stessi colori). Nessuna sovrapposizione con controlli, zoom, intestazione, foglio o tabbar in 13 viewport (probe) e nella matrice `responsive.spec`. In overlay durante il toast 3D (2,8 s) il credito è nascosto (`.app:has(.toast) .map-credit`) e torna visibile a toast chiuso; in colonna resta visibile e il toast sta 32 px sopra (768: toast 903–958, credito 976–1012). In caricamento/errore `.map-credit` è nascosto e il credito è nell'avviso (nessun doppione). Nessun `.maplibregl-ctrl-attrib` o `.maplibregl-ctrl-attrib-button` nel DOM.
- 404: nessuno. Worker MapLibre servito con `text/javascript` (`dist/assets/maplibre-gl-worker-*.mjs`, verificato da `api.spec.ts`).

## 7. Interazioni verificate

- **Foglio**: peek → full con il chip; full → peek; ascensore a tre snap con la maniglia (mouse): peek→(su 40 px)→half→(su 80)→full→(giù 80)→half→(giù 50)→peek; il click che segue un trascinamento è soppresso. `useLayoutEffect` aggiorna `--sheet-h` nello stesso frame; 375×667: peek top 373, half top 352, full top 230 = fondo intestazione. In colonna maniglia e chip «Espandi/Riduci» sono nascosti.
- **Lightbox**: apertura → focus sul pulsante di chiusura; 6 Tab restano dentro; Escape chiude solo il lightbox e riporta il focus su `.hero-zoom`; secondo Escape chiude la scheda e torna a `#/mappa`; con il click su × il dettaglio resta aperto.
- **Tab scheda**: 1 tablist, 2 tab, 1 selezionata; il controllo è in alto (390×844: y **416** con sottotitolo su 1 riga, **441** con sottotitolo su 2 righe; 1440×900: y **693**, dopo titolo 508, stato 589 e azioni 625); `#rating-title` visibile solo col tab Valutazione; frecce ←/→, Home/End; pannelli `role="tabpanel"`.
- **Ricerca e filtri**: 18 → 7 (Biblioteca) → 18; «zzzz» mostra lo stato vuoto; 5 chip con `aria-pressed` (1 premuto); chip «Aperto ora» funzionante; a 320 px e in orizzontale la riga scorre con rotella, tastiera e swipe.
- **Admin**: token errato → «Codice di accesso non valido.»; token corretto → elenco con «In attesa (N)»/«Tutte (N)»; «Accetta» porta la riga ad «Accettata» e disabilita il pulsante; tornando a «In attesa» la riga non c'è più; «Scarta» disponibile; tabella in `.table-wrap` scorrevole senza allargare la pagina.
- **Resize a runtime**: 375×667 → 1024×768 → 320×568: overlay → colonna → overlay, senza ricaricare e senza sovrapposizioni; titoli delle card integri; prima scheda intera a 320.
- **Mappa**: marker cliccabili (area 9 px), selezione, zoom 44×44, controlli posizione/3D/inquadra; geolocalizzazione solo su consenso (non testata con GPS reale).
- **Ritorno dal dettaglio**: scheda aperta da «Aperto» → chiusura → `#/aperto`; da mappa o deep link → `#/mappa`.
- **3D + scheda**: un marker toccato in 3D apre la scheda; chiusa la scheda si torna alla mappa con la vista 3D **ancora attiva** (pitch 57°, bearing −21°, `aria-pressed="true"`, edifici ancora renderizzati).
- **Tema**: in Info → «Aspetto» → Automatico/Chiaro/Scuro; la scelta è salvata in `localStorage['fsm-theme']` e persiste al ricaricamento; «Automatico» segue il dispositivo e reagisce anche a runtime (cambio `prefers-color-scheme` con mappa ricreata e `ready`). Il tema è applicato prima del primo render; con bundle ritardato il fallback CSS copre `html` e `body` e i due `meta theme-color` con `media` danno già il colore giusto (F1; nessun lampo chiaro). Cambiando tema la mappa viene ricreata con lo stile chiaro/scuro; se il 3D era attivo torna in pianta (comportamento dichiarato).
- **Testi e grammatica**: «1 luogo»/«N luoghi» sia nel sottotitolo del foglio sia in `brand-sub`; «1 sede aperta»/«N sedi aperte»; «1.635 posti» con punto; nessun «posti posti» (card: «137 posti», scheda: «137 posti»).
- **Toast**: compare sopra il foglio, dentro l'area mappa (390×844, 3D: 250×55 a y 487–542; foglio a 550), non copre le schede né controlli/zoom; in overlay il credito lascia il posto al toast e torna dopo (in colonna resta visibile); con foglio a schermo intero torna sopra la barra di navigazione; in colonna è in basso a **destra** dentro la mappa e **sopra il credito dati**: 568×320 → toast 371–556 × 181–254 vs credito 366–554 × 272–308 (controlli 284–348); 768×1024 → toast 478–756 × 903–958 vs credito 416–754 × 976–1012; 844×390 → toast 529–832 × 269–324 vs credito 480–830 × 357–378; 1440×900 → toast 1108–1428 × 779–834 vs credito 1076–1426 × 867–888: nessuna sovrapposizione con controlli, credito dati né pannello.

## 8. Accessibilità

- `lang="it"`, un solo `h1` per rotta (mappa: `sr-only`; scheda; info; admin).
- Ruoli: mappa `role="application"` con `aria-label`; scheda `role="dialog" aria-modal="true" aria-labelledby`; lightbox dialogo modale con focus trap; tablist/tab/tabpanel; chip `aria-pressed`; tab `aria-current="page"`; ricerca etichettata.
- Focus visibile su tutti gli elementi raggiungibili con Tab (verificato con 14 Tab: outline terracotta 2,5 px; eccezioni documentate: canvas MapLibre e input di ricerca con anello sul contenitore; credito dati con outline dedicato sui link; lightbox con outline bianco).
- **Tap target ≥ 44×44 senza eccezioni**: tab, chip, icon-btn, maniglia, zoom (44), clear ricerca (44), 3D (64×44); il credito dati è una riga statica con link inline, esente da 44 px (WCAG 2.5.8) e con focus visibile; Ricerca 44–46 px con font 16 px.
- **Tipografia**: scala chiusa a 8 dimensioni (11/13/15/16/17/22/28/36 px); il testo più piccolo è 11 px (sottotitolo del marchio, etichette dei tab, pillole, crediti, intestazioni di tabella; il credito dati usa 11 px); 16 px solo per input e ricerca; tutti i testi a 11 px hanno contrasto ≥ 4,80:1.
- `prefers-reduced-motion` (transizioni 0 s, animazioni 0,01 ms), `prefers-reduced-transparency` (senza blur), `prefers-contrast: more`; `-webkit-backdrop-filter` accanto a `backdrop-filter`; nessun testo obbligatorio in maiuscolo.
- **Tema**: in Info i chip Automatico/Chiaro/Scuro sono bersagli 44 px con `aria-pressed`; la nota di stato è `aria-live="polite"`; il tema risolto è scritto su `<html data-theme="light|dark">` e `color-scheme` segue il tema (scrollbar e controlli nativi); il contrasto nel tema scuro è verificato (0 fail, minimo 6,32; etichette mappa 8,24–14,93; segnaposto 8,63).
- Non verificati: screen reader reali (NVDA/VoiceOver), test con utenti, Lighthouse.

## 9. Esito della suite completa finale

| Comando | Esito |
| --- | --- |
| `npm run test:unit` | 15/15 passed |
| `npx playwright test` (suite completa, 14 file, 203 test) | **203/203 passed** (8,3 min, build 19/12 **16:02 senza sitekey**, revisione 18, commit `3051a71`; 203 test invariati, nessun file nuovo/rimosso: aggiornati `responsive`, `a11y`, `app`). Storico: revisione 17 203/203 (8,3 min, build 13:44, `811bbd9`; nessun test modificato). Nota: sulla build **con** sitekey il test del modulo segnalazioni fallisce (Turnstile attivo, widget non caricabile su localhost): non è un bug, l'E2E va eseguita senza `VITE_TURNSTILE_SITE_KEY` come fanno `npm run test:e2e` e la CI. Storico: revisione 15 203/203 (7,3 min, build 01:48); `hardening.spec.ts` 2×2 = 4; conteggio invariato dalla revisione 13 (nessun test nuovo/rimosso: `theme`, `three-d`, `ui`, `responsive`, `hardening`, `detail` aggiornati). Storico: run 18 203/203 (~7,5 min, build 19/12 00:03); 179/179 (16:43), 181/181 (18:18), 187/187 (18:45 e 19:13), 195/195 (21:50, 5,9 min) → **APPROVATO 9,5/10** (`MASTER_REVIEW.md` §15); 199/199 (22:11, 6,5 min) → §16 9,5/10 confermato; audit indipendente QA rev12 9,5/10; revisioni 9–13: `ui` (3×2), `map-colors` (2×2), `landmarks3d` (2×2), `attribution` (2×2), `hardening` (2×2) |
| `npm run test:worker` (`wrangler pages dev` + D1 locale, 50 verifiche) | **50/50 passed** su build 19/12 16:02: contratto API, media/upsert, rate limit atomico (40/ora, 6/ora, 10/15 min su tutte le rotte admin; reset dopo login valido; 12 report paralleli → 6+6; 60 voti paralleli → 40+20; 3 nuovi check SEC-01), tetto per rete 60/ora, Turnstile (chiave che passa/rifiuta/mancante; fail-open senza secret), moderazione, privacy, retention 180 giorni, nessun IP in chiaro nel DB |
| `npm run typecheck` | 0 errori (`tsc --noEmit`, build 19/12 16:02) |

Dettaglio della run della revisione 18 (legenda della mappa, riapertura nelle sedi chiuse, icona Inquadra; `npx playwright test`, 19/12/2026, build di test `dist/` 16:02 **senza sitekey**, 14 file, 203 test, commit `3051a71`):

```text
Running 203 tests using 1 worker
203 passed (8.4m)
EXIT=0
```

Dettaglio della run della revisione 17 (fix 3D Castello + rifiniture UI; `npx playwright test`, 19/12/2026, build di test `dist/` 13:44 **senza sitekey**, 14 file, 203 test, commit `811bbd9`):

```text
Running 203 tests using 1 worker
203 passed (8.4m)
EXIT=0
```

Dettaglio della run della revisione 15 (redesign UI «Quiet map»; `npx playwright test`, 19/12/2026, build `dist/` 01:48, 14 file, 203 test):

```text
Running 203 tests using 1 worker
203 passed (7.3m)
EXIT=0
```

Dettaglio della run 18 (revisione 13: hardening pre-pubblicazione; `npx playwright test`, 18/12/2026, build `dist/` 19/12 00:03, 14 file; run 17: 199/199 su 13 file, build 22:11; run 16: 195/195 su 12 file, build 21:50):

```text
Running 203 tests using 1 worker
203 passed (~7.5m)
EXIT=0
```

Dettaglio della run 17 (revisione 12: credito dati senza cerchio «i»; `npx playwright test`, 18/12/2026, build `dist/` del 22:11, congelata dopo l'ultima correzione; run 16: 195/195 su 12 file, build 21:50; run 15: 191/191 su 11 file, build 20:35):

```text
Running 199 tests using 1 worker
199 passed (7.4m)
EXIT=0
```

Dettaglio della run 16 (revisione 11: monumenti 3D modellati con Blender e resi con Three.js; `npx playwright test`, 18/12/2026, build `dist/` del 21:50, congelata dopo l'ultima correzione; le build precedenti avevano dato 159/159, 179/179, 181/181, 187/187, 191/191 e 195/195):

```text
Running 195 tests using 1 worker
195 passed (7.3m)
EXIT=0
```

Ripartizione (run 18, 203 test): **`responsive.spec.ts` 42 test × 2 profili = 84** (16 viewport × 2 + filtri a 320 + foglio/chip + drag + orizzontale + resize + 3 test tessere [errore, lente, online] + 2 test 3D); **`theme.spec.ts` 5 × 2 = 10** (automatico + cambio runtime, scelta manuale/persistenza, contrasto token, layout scuro + dettaglio/Info, F1 con bundle ritardato); **`three-d.spec.ts` 6 × 2 = 12** (camera/rampa/ritorno, rotazione mouse+tastiera, 390×844 con toast e nessuna sovrapposizione, marker in 3D → scheda → 3D attiva, 768×1024 e 568×320 con toast vs controlli e attribuzione, tastiera + riduci-movimento); `app.spec.ts` 5 × 2 = 10; `detail.spec.ts` 6 × 2 = 12; `a11y.spec.ts` 13 × 2 = 26; `pwa.spec.ts` 6 × 2 = 12; `admin.spec.ts` 1 × 2 = 2; `ui.spec.ts` 3 × 2 = 6; `map-colors.spec.ts` 2 × 2 = 4 (palette colorata + 3D visibile misurata a pixel); `landmarks3d.spec.ts` 2 × 2 = 4 (monumenti 3D Blender/Three: posizione a pixel, GLB, fallback); `attribution.spec.ts` 2 × 2 = 4 (credito dati senza cerchio i: 3 link, contrasto, sovrapposizioni, toast/colonna/errore); `hardening.spec.ts` 2 × 2 = 4 (ricerca tollerante e filtri coerenti Mappa/Aperto, privacy/copy/miniature); `api.spec.ts` 13 sul progetto `api`. Totale 84+10+12+10+12+26+12+2+6+4+4+4+4+13 = **203**. I test 3D, tema in rete e tessere richiedono rete verso `tiles.openfreemap.org` e si saltano con motivazione esplicita se il fornitore non è raggiungibile; in questa esecuzione sono stati eseguiti (non saltati).

## 10. Limiti residui

- Nessun test su dispositivo fisico, Safari/iOS reale, Firefox, Android reale; nessuna misura di FPS/batteria/memoria, in particolare per la vista 3D. La rotazione a due dita sul touch non è stata provata con dita reali: sono verificati l'abilitazione degli handler MapLibre, il trascinamento con mouse (Ctrl/tasto destro) e la tastiera (Maiusc + frecce).
- OpenFreeMap non offre SLA: se cambia o si interrompe, la mappa mostra l'errore con «Riprova»; le tessere non sono scaricabili offline in blocco (scelta dichiarata). Se i soli glifi non fossero raggiungibili, la mappa resterebbe leggibile ma senza etichette: non è stato aggiunto un avviso specifico per i glifi.
- **Tema**: chiaro/scuro disponibile e automatico dal dispositivo; la mappa viene ricreata al cambio tema e l'eventuale vista 3D torna in pianta (dichiarato). Con bundle ritardato, prima del JS il fallback CSS copre `html` e `body` e i due `meta theme-color` con `media` danno già il colore giusto (F1 chiuso; a 500 ms con sistema scuro `html` e `body` sono `rgb(22,21,19)`). Il manifest PWA e le icone (favicon, apple-touch) restano chiari: lo splash e la barra all'avvio possono essere chiari finché il tema non viene applicato. Nel tema scuro le fotografie restano quelle originali (nessun filtro). Non c'è un test con screen reader sul cambio tema.
- **3D**: le altezze restano `render_height` di OpenMapTiles (non misure nostre), rese 1,4× con minimo 7 m per leggibilità: l'esagerazione verticale è una scelta di resa dichiarata, non un dato. Gli edifici non mappati in OSM restano piatti e non ci sono ombre proiettate realistiche (MapLibre `fill-extrusion` non le supporta: il rilievo viene da rampa terracotta, gradiente verticale, luce e cielo). La vista 3D richiede zoom ≥ 15,2 e rete per le tessere; a 320×568 con foglio a peek nessun segnaposto cade nella striscia visibile (O1).
- **Maiusc + trascina** non ruota ma attiva il **box-zoom** di MapLibre (zoom 15,2 → circa 19 in un drag di 70 px): è un gesto di libreria, non pubblicizzato in Info e non interferisce con Ctrl/tasto destro/Maiusc+frecce.
- **Storage**: il tema usa solo `localStorage['fsm-theme']`; resta anche `fsm.device.v1`, identificativo casuale preesistente per i voti (dichiarato in Info/Privacy), non usato dal tema.
- Scala tipografica: 8 dimensioni (11/13/15/16/17/22/28/36 px) con token `--fs-*`; **revisione 15**: Inter per tutta la UI, Instrument Serif solo wordmark, `.section-title` 17/650, minimo 11 px. Raggi: token 8/10/14/20/24/999 (forme 10/14/20/22 + `50%`; 9–10 raggi distinti); nessun valore ad hoc (il 13 px dello zoom e l'11,2 px del sottotitolo sono stati eliminati).
- Rilievi minori della terza revisione indipendente: **L1** chiuso (banner errore 320×568: 163–287, foglio a 290 → +3 px); **L2** chiuso (raggio 13 px eliminato); **L3** chiuso (righe storiche ripulite); **L4** resta: in orizzontale l'input di ricerca è alto 42 px dentro un'area di tocco di 44 px (area effettiva 44 px, nessun problema funzionale; dichiarato); **L5** mitigato: dopo 5 s di attesa l'avviso mostra «Caricamento lento della mappa…», il watchdog da creazione scatta a 8 s; con tessere ritardate 6 s il messaggio compare e la mappa arriva a ready intorno ai 20 s.
- Filtri (revisione 15): **una riga scorrevole** (5 chip, 48 px) a tutte le larghezze, senza mask fade; «Tutti» è **sticky a sinistra** (resta visibile anche a scroll massimo) e «Aperto ora» è visibile a ogni viewport; le altre si raggiungono con scorrimento, rotella, tastiera e swipe. Su «Aperto» il chip «Aperto ora» è nascosto (4 chip).
- Il foglio a metà a 375×667 (253 px) è solo 21 px più alto del peek (232 px): i due snap sono quasi equivalenti su schermi bassi; il pieno resta distinto. Il default è `peek` su tutti gli overlay.
- Il rating della community è dietro il tab «Valutazione», ora in alto: resta un tab, non un riepilogo nella scheda.
- `window.__fsmMap` e `#map[data-pitch]` sono esposti per QA: nessun dato personale, ma vanno ricordati come superficie di debug.
- Amministrazione (revisione 15): sotto 760 px la tabella diventa **elenco a schede** (niente scroll orizzontale); login card centrata 420 px, toolbar chip «In attesa (N)»/«Tutte (N)» + «Aggiorna», stati pallino+testo, errori `role=alert`, token minimo client 24 allineato al server (rotta riservata).
- Il DB E2E persistente (`.tmp/e2e-data`) contiene segnalazioni e voti di test: non fanno parte del deliverable.

- **Backend Cloudflare verificato solo in locale**: `npm run test:worker` usa `wrangler pages dev` con D1 locale (Miniflare) e chiavi Turnstile di test; non è stato eseguito un deploy reale né una migrazione su D1 remoto (mancano gli account). Il comportamento di D1 in produzione (latenza, consistenza tra istanze) e del widget Turnstile con una site key reale non sono stati misurati.
- **Rate limit su D1**: conteggio e inserimento avvengono in una sola istruzione (`INSERT … SELECT … WHERE COUNT < max`), quindi il limite regge anche sotto concorrenza: 12 segnalazioni parallele → 6×200 + 6×429; 60 voti paralleli stesso dispositivo → 40×200 + 20×429 (verificato). Resta un limite best-effort: D1 serializza le scritture, ma non è un sistema di quote transazionale con garanzie formali; i test coprono i confini in sequenza e in parallelo.
- **Retention**: la pulizia (segnalazioni e log oltre 180 giorni, eventi di rate limit oltre 24 ore) è opportunistica: gira su `POST /api/reports` e `GET /api/admin/reports`, non con un cron. Senza attività, una segnalazione vecchia resta finché non arriva una di queste richieste. Il contatto facoltativo viene cancellato alla moderazione (accepted/rejected).
- **Turnstile**: il widget compare solo se `VITE_TURNSTILE_SITE_KEY` è impostata a build time (la `dist/` locale è costruita senza site key, quindi il widget non compare); la verifica è saltata se `TURNSTILE_SECRET_KEY` non è impostata (fail-open di sviluppo, verificato: report senza token → 200). In produzione vanno impostate **entrambe**: con secret sì e site key no, il widget non compare e il server rifiuta ogni segnalazione (400 «Completa la verifica anti-spam»). Il rate limit viene consumato prima della verifica Turnstile (un token non valido consuma quota) e un 503 di `siteverify` consuma quota: scelta anti-abuso dichiarata. La site key di test usata nelle prove non è quella reale.
- **Notice**: `THIRD_PARTY_NOTICES.txt` è generato da `node_modules` e include l'intero albero di produzione più i moduli Workbox (49 pacchetti, in parte sovrainclusi per sicurezza: alcuni moduli Workbox non finiscono nel service worker). I testi sono quelli dei pacchetti installati; la sezione dati/foto rimanda a `docs/IMAGE_CREDITS.md` per i crediti puntuali. È nel precache del service worker (22 voci uniche), quindi il link in Info funziona anche offline.
- **Voti**: `x-device-id` è scelto dal client e non c'è autenticazione; oltre a 40/ora per dispositivo c'è un tetto di **60/ora per rete** (IP hash). Un abusante con molti IP e device ID può comunque influenzare la media: non è un sistema a prova di Sybil. È dichiarato in Info («un voto per dispositivo, senza registrazione») e qui; la moderazione dei contenuti non copre i voti.
- **IP e privacy**: nessun IP in chiaro su D1 (voti, segnalazioni e rate limit usano SHA-256 con sale; anche i tentativi admin sono `admin:<hash>`); verificato con dump dei file D1. Il sale è in `impostazioni`; la pulizia degli eventi di rate limit è opportunistica (24 h) e gira su report, lista admin, login admin e voti.
- **Cookie `fsm_admin`**: impostato al login admin (`HttpOnly`, `SameSite=Strict`, `Max-Age=3600`; `Secure` su https) ma **non autentica**: tutte le API admin richiedono `Authorization: Bearer`; un cookie da solo → 401 (verificato). È un residuo di parità col server Node, non un bypass.
- **HSTS**: `Strict-Transport-Security: max-age=31536000` è in `public/_headers` (solo Cloudflare Pages); il server Node locale in HTTP non lo invia.
- **Segnaposto a 320×568 (O1)**: con il foglio a `peek` di default nessuno dei segnaposto cade nella striscia visibile (153–290): il beneficio dei segnaposto grandi si vede da 360 px in su (a 390: 3 in striscia, test in `ui.spec.ts`). Pre-esistente, non regressione; migliorabile con un centro mappa più in alto o un peek più basso.
- **Coordinate duplicate (O2)**: due coppie di sedi hanno coordinate identiche (Dipartimento + Biblioteca di Economia; Dipartimento + Biblioteca di Matematica): i segnaposto sono sovrapposti e il tocco apre uno dei due; l'altro si raggiunge dall'elenco. Pre-esistente, non regressione; non è stato aggiunto un artifizio di offset per non falsificare le coordinate.
- **Verifiche non forzabili in locale (O3)**: `prefers-reduced-transparency` non è emulabile con Playwright (regola CSS presente, non provata a runtime); il 503 di `siteverify` (Turnstile irraggiungibile) è solo un code path (testati 200/400/400-mancante); `ui.spec.ts` copre 390 e 1440, non 320.
- **Cloudflare e Turnstile nella privacy (D2)**: l'app non conserva IP in chiaro, ma hosting (Cloudflare Pages) e anti-spam (Turnstile, quando attivo) ricevono la richiesta e l'IP in forma pseudonimizzata; la riga è ora nel testo privacy in Info. Resta da confermare con l'utente/base giuridica prima del go-live.
- **Mappa colorata (revisione 10)**: i colori sono scelti per leggibilità e per richiamare Ferrara (tetti terracotta, acqua azzurra, parchi verdi, strade ambra); i POI sono colorati per categoria con una palette fissa. Le etichette della mappa sono su canvas WebGL e non entrano nella scansione DOM: il loro contrasto è calcolato da colore/alone (§5, §15). La palette è soggettiva: nessuna verifica visiva umana (solo screenshot e misure).
- **Telefoni stretti (revisione 15)**: card 108 px a 320, ~111 px a 360–430 e 1440, 131 px a 768; prima card intera ovunque, senza toccare sheetTop/header. Sui telefoni corti (≤640 px di altezza) l'header scende a 153 px (360×640: mappa 193 px, era 174). Il test è indipendente dall'ora.
- **Monumenti 3D (revisione 11)**: modelli ricostruiti da footprint e altezze OSM con Blender, non fotogrammetria; dettagli tipologici (numero di merli, colonne, bugne, finestre) semplificati; mura del Castello 19 m e Palazzo della Ragione 16 m sono stime dichiarate, le altre altezze da OSM. A zoom 15,2 i monumenti sono 20–50 px: i dettagli si leggono da zoom ≥ 16,5–18 (non è stato cambiato lo zoom minimo 3D per non alterare i conteggi di edifici). GLB (1,6 MB) e Three.js (~746 KB) sono fuori dal precache: al primo 3D servono ~2,3 MB di rete, poi cache runtime; offline senza un precedente 3D restano solo gli edifici estrusi. Niente ombre, texture o riflessi. Dati derivati OSM → ODbL (notice §3). Nessuna verifica visiva umana.
- **Revisione 13 — cosa resta aperto** (dettaglio in `docs/reviews/README.md` e §18): **P1 landmarks 3D** — maschera `building-3d` sui 5 monumenti (le estrusioni generiche sono più alte dei modelli: Diamanti 32,2 m vs 23,2 m, sporge ~35 px, a bearing 90 copre il 46,6%), Diamanti costruito sull'OBB 51,6×52 m (2.680 m²) invece del footprint OSM (1.016 m²; 3.108 punte su 3.108 fuori footprint) e ancoraggi portale/ponte del Castello (in acqua/fuori fossato), portale/finestre Municipale, tetti su OBB Duomo/Ragione; **P2 UX** — mappa non protagonista su telefoni bassi (360–375×667), tap area link credito 15 px (O1 accettato: esente inline, miglioramento opzionale), empty «Aperto» tagliato dopo le 22:00, scoperta monumenti 3D, focus canvas; **P3 sicurezza** — SEC-05/08/09/10/11/12/13/14/15/16/17 documentati; **compressione GLB** da verificare post-deploy (`Content-Encoding` su Cloudflare); **404.html/soft-404** Cloudflare; **P1/P2/P3** non bloccanti per il deploy.
- **Revisione 15 — cosa resta** (design review AFTER, `docs/reviews/DESIGN_REVIEW_AFTER.md`, 8,5/10 prodotto e 8/10 «non-sembra-generato»): i 3 P1 e il P2 #4 sono **applicati nella build finale 01:48** (P1 #1 telefoni corti: 360×640 header 153/mappa 193; P1 #2 «Tutti» sticky e niente mask; P1 #3 Info 1,49 schermate/174 parole visibili; P2 #4 credito visibile con POI in overlay e colonna). Restano aperti: **P2 #5 igiene design system** (68 hex + 28 rgba, 31 token inutilizzati, 6 radius token + one-off, 6 pesi con 640≈650, 7 keyframes, `.update-banner` morto, 11 px su brand-sub/tab/crediti, «Aperto adesso» con 0 sedi); **P3** opzionali (animazioni residue `hero-in`/`rise-in`/`tab-pop`, «Sale studio» ripetuto in brand-sub + titolo foglio, canvas senza outline di focus — pre-esistente, contrasto banner loading/errore non incluso nella scansione del reviewer). Restano i P1/P2 preesistenti: monumenti 3D (maschera `building-3d`, Diamanti sul footprint reale, ancoraggi), UX P2 (mappa non protagonista su 360–375×667? ora 360×640 mappa 193 px/30,2% — resta 320×568 a 137 px/24,1%), empty «Aperto» tagliato dopo le 22:00, scoperta 3D, focus canvas; P3 sicurezza SEC-05/08–17; compressione GLB post-deploy; 404/soft-404.
- **Revisione 17 — cosa resta** (sito online; `docs/reviews/README.md`): **3D** — D1 (maschera `building-3d`) e D3 (portale/ponte Castello) **risolti**; restano D2 (Diamanti sul footprint reale), D4 (portale/finestre Municipale), D5 (tetti su OBB Duomo/Ragione), P3 (torri +1,2 m, roof:height, fossato piatto, bounds manifest, metrica); **UI/design** — risolti P2 #5 igiene token/CSS, 12 px su brand-sub/tab/3D, «Aperto adesso» compatto con 0 sedi, focus ring canvas, «Dove studiare»; restano P3 opzionali (animazioni residue `hero-in`/`rise-in`/`tab-pop`, POI in orizzontale sotto i controlli, contrasto banner loading/errore non incluso nella scansione del reviewer); **UX** — restano tap area link credito 15 px (O1 accettato: esente inline, miglioramento opzionale), scoperta monumenti 3D; **sicurezza** — P3 SEC-05/08–17 documentati; **post-deploy** — compressione GLB, 404/soft-404, quote Free e backup D1 da monitorare; **conferma utente** su privacy (G10) e notice; verifica su dispositivi fisici/Safari/Firefox/GPU reali; revisione visiva umana.
- **Revisione 18 — cosa resta** (sito online; `docs/reviews/README.md`): risolti i P3 «colori della mappa non spiegati» (legenda) e «quando riaprono le sedi chiuse» («Apre …» + ordine per riapertura), più icona `FitIcon` e 4 controlli. Restano **P3 UI opzionali**: animazioni residue (`hero-in`/`rise-in`/`tab-pop`), POI in orizzontale sotto i controlli, con 0 sedi la prima scheda chiusa è visibile solo in parte, «Aperto adesso» senza prossima apertura per orari da verificare, contrasto banner loading/errore non incluso nella scansione del reviewer; restano tap area link credito 15 px (O1 accettato), scoperta monumenti 3D, mappa 320×568 137 px/24,1%. **3D**: D2/D4/D5/P3 invariati (D1/D3 risolti in rev17). **Post-deploy**: compressione GLB, 404/soft-404, quote Free, backup D1; **conferma utente** su privacy (G10) e notice; verifica su dispositivi fisici/Safari/Firefox/GPU reali; revisione visiva umana. **Sicurezza**: P3 SEC-05/08–17.
- **Revisione 19 — cosa resta** (sito online; `docs/reviews/README.md`): **cache modelli risolta** (sha1 + `?v=sha1`, manifest `no-store`/`NetworkFirst`/precache, GLB `CacheFirst` `fsm-landmarks-v2` + HTTP 30 gg sicuro perché versionato; chi aveva il GLB vecchio lo aggiorna al primo reload con SW nuova). **3D**: D2/D4/D5/P3 invariati (D1/D3 risolti in rev17; il reclamo 3D era cache del client, non geometria). Restano P3 UI (animazioni residue, POI in orizzontale sotto i controlli, con 0 sedi la prima scheda chiusa è visibile solo in parte, «Aperto adesso» senza prossima apertura per orari da verificare), O1 link credito 15 px (accettato), scoperta monumenti 3D, mappa 320×568 137 px/24,1%; P3 sicurezza SEC-05/08–17; post-deploy: compressione GLB, 404/soft-404, quote Free, backup D1; conferma utente su privacy/notice; verifica su dispositivi fisici/Safari/Firefox/GPU reali.
- **Revisione 20 — cosa resta** (sito online; `docs/reviews/README.md`): **D2/D4/D5 chiusi** (Diamanti sul footprint reale; Municipale portale/finestre sul muro reale; tetti Duomo/Ragione sul footprint; portico Ragione e finestre Duomo sul muro reale). Restano **D6/P3** (torri +1,2 m, roof:height, fossato piatto, bounds manifest, metrica), la **facciata del Duomo sull'OBB** (portali/rosone in pietra ≤ 2,2 m fuori footprint: noto e dichiarato, non peggiora) e le **feritoie delle torri separate** (Municipale 32–33 m, Ragione 7,1 m: atteso). **D1/D3** risolti in rev17; **D2/D4/D5** risolti in rev20; **cache modelli** risolta in rev19 (`?v=sha1`). Restano P3 UI, O1 link credito, scoperta 3D, mappa 320×568; P3 sicurezza SEC-05/08–17; post-deploy: compressione GLB, 404/soft-404, quote Free, backup D1; conferma utente su privacy/notice; verifica su dispositivi fisici/Safari/Firefox/GPU reali.
- **–** (nessun altro limite nuovo: i limiti di prodotto restano quelli elencati sopra).

## 11. Tema chiaro/scuro

**Requisito**: «modalità dark/light che si adatta in base alla modalità del dispositivo». Implementata come tema **automatico** dal dispositivo, con possibilità di forzarlo.

### 11.1 Come funziona

- `src/lib/theme.ts`: modalità `auto` (predefinita) | `light` | `dark`; `resolveTheme()` legge `prefers-color-scheme`; `applyThemeMode()` scrive `<html data-theme="light|dark">`, aggiorna **tutti** i `meta[name="theme-color"]` (#9a3b26 chiaro, #161513 scuro) e `color-scheme`; `watchSystemTheme()` ascolta i cambi di sistema con `matchMedia`.
- `src/main.tsx` applica il tema **prima di montare React**. Prima del JS il fallback CSS scuro copre `html` **e `body`** (`html:not([data-theme])` + `html:not([data-theme]) body`) e `index.html` dichiara due `meta theme-color` con `media` (chiaro `#9a3b26`, scuro `#161513`), poi aggiornati dal JS; `color-scheme: light dark`. Nessuno script inline (rispetta la CSP `script-src 'self'`).
- `App.tsx`: stato `themeMode` + `resolvedTheme`; effetto che applica/salva la scelta e, in `auto`, ascolta il sistema; al cambio del tema risolto la mappa viene ricreata (`key={mapKey-theme}`) con lo stile giusto.
- **Info → «Aspetto»**: tre chip `Automatico / Chiaro / Scuro` (44 px, `aria-pressed`, `role="group"`), nota `aria-live` («Tema automatico: ora scuro, segue il dispositivo.» / «Tema forzato: chiaro…»). La scelta è salvata in `localStorage['fsm-theme']` (solo la modalità); resta anche `fsm.device.v1`, identificativo casuale preesistente per i voti, non usato dal tema.
- **Mappa**: `public/map-style-dark.json` (54 layer, stesse sorgenti/filtri/font) generato da `scripts/build-map-style-dark.mjs`; palette scura di segnaposto/etichette/POI/posizione in `MARKER_PALETTES.dark`; scena 3D scura (cielo `#0a1524`, luce 0,9, rampa edifici terracotta, altezza ×1,4); icone MapLibre schiarite via CSS; credito dati e controlli restano presenti anche nel tema scuro. Palette della mappa e 3D: §15.
- **Marchio**: la tessera usa `--brand-1/2/3` (chiaro `#b54c31 → #9a3b26 → #7a2c1b`; scuro `#c96243 → #b24a30 → #983c26`), il simbolo resta crema `#fbf4e6`; variante `mono` invariata (`currentColor`). Favicon, icone PWA e `og-image` restano chiari (nota in §10).
- **Service worker**: entrambi gli stili sono nel precache (22 voci uniche, ~2.632,5 KiB effettivi sulla build di deploy, incl. 3 icone app ~249 KB; log build: 25 voci / 2.389,35 KiB) e in `StaleWhileRevalidate` (`fsm-map-style`); la mappa scura funziona anche offline come quella chiara.

### 11.2 Token del tema scuro (verificati)

| Token | Chiaro | Scuro | Contrasto nel tema scuro |
| --- | --- | --- | --- |
| `--paper` / `--surface` | `#f8f4ed` / `#fffdfa` | `#161513` / `#201e1b` | — |
| `--ink` su carta/superficie | `#201b17` | `#f3ede3` | 15,7 / 14,3 |
| `--ink-soft` su superficie | `#4c443d` | `#d2c9bc` | 10,2 |
| `--muted` su superficie | `#756a60` | `#a99e90` | 6,32 (minimo UI scura) |
| `--brick` (accento/focus) su superficie | `#9a3b26` | `#e08a6c` | 6,35 |
| `--brick-dark` (link) su superficie | `#7a2c1b` | `#f0a184` | 8,03 |
| `--open` su `--open-bg` | `#17603f` / `#e6f1e9` | `#7ad6a8` / `#173327` | 7,80 |
| `--soon` su `--soon-bg` | `#7a5200` / `#fbf0d8` | `#f2c46b` / `#392e15` | 8,18 |
| `--closed` su `--closed-bg` | `#675e56` / `#efe9e1` | `#c9c0b4` / `#2b2824` | 8,16 |
| `--unknown` su `--unknown-bg` | `#47546a` / `#edf0f5` | `#a9bdd9` / `#1e2937` | 7,68 |
| CTA (testo bianco su `--cta-2/3`) | `#9a3b26` / `#7a2c1b` | invariati | 6,94 / 9,53 |
| Marchio (crema su `--brand-2/3`) | `#9a3b26` / `#7a2c1b` | `#b24a30` / `#983c26` | 4,90 / 6,37 |

I valori esatti sono calcolati dal test `theme.spec.ts` («contrasto dei token di colore: WCAG AA in entrambi i temi»): 23 coppie, tutte ≥ 4,5 in chiaro e in scuro.

### 11.3 Verifiche

- **Automatico**: contesto `colorScheme: dark` → `data-theme=dark`, fondo `rgb(22,21,19)`, `theme-color` #161513, stile «Ferrara Study Map - Apple-inspired Dark», fondo mappa `#101820`, acqua `#12465f`, parchi `#1a3a27`, etichette `#f2ecdf` con alone `#1a1916`, bordo segnaposto `#171614`, etichette sedi `#f4eee3`, POI `#f0e9de`, tessera `#c96243`
- **F1 (lampo pre-JS)**: con bundle ritardato 1,8 s e sistema scuro, a 500 ms `data-theme` assente, `html` e `body` **rgb(22,21,19)**, meta scuro `#161513`, `#root` vuoto; a bundle caricato `data-theme=dark`, entrambi i meta `#161513`, stile Dark. Test «F1» in `theme.spec.ts`.
- **Scelta manuale** (dispositivo scuro): Chiaro → `data-theme=light`, `stored=light`, nota e `aria-pressed` coerenti, fondo chiaro; reload → resta chiaro; mappa → stile chiaro, tessera `rgb(181,76,49)`. Scuro → mappa scura, tessera `rgb(201,98,67)`. Automatico → torna a seguire il dispositivo (scuro) con `stored=auto`.
- **Contrasto**: scansione DOM completa in scuro → mappa 85, dettaglio info 174, dettaglio rating 103, Info 68, admin 5 elementi; **0 sotto soglia, minimo 6,32** (in chiaro: 0 sotto soglia, minimo 4,80). Revisione 14: mappa 103, dettaglio 185/120, Info 65. Etichette mappa scure 9,66–14,93 (revisione 10; prima 8,24–14,93); segnaposto 8,63; etichette sedi 15,37 sulla mappa e 13,01 sugli edifici.
- **Layout scuro** (6 viewport): 320×568, 360×640, 390×844, 568×320, 768×1024, 1440×900 → stessi header/sheetTop del tema chiaro (revisione 15: header 153/153/172/109/180/180; sheetTop 290/346/550/109/180/180; prima scheda intera ovunque), overflow 0; dettaglio 390: fondo `rgb(22,21,19)`, titolo `rgb(243,237,227)`, overflow 0; Info: card `rgb(32,30,27)`, chip Aspetto presenti, nota «Tema automatico: ora scuro».
- **Nessuna regressione in chiaro** (revisione 15): header 172 a 390 (153 a 320 e 360×640; 180 in colonna), sheetTop invariato (550/290/346/373/506/621/602/638/180/109), prima scheda intera ovunque, 3D e gesti invariati, contrasto 85/174/103/68/5 con minimo 4,80; restano validi i numeri di mappa/3D/POI delle revisioni precedenti (i valori 103/185/120/65/5 sono della revisione 14, prima del redesign).

## 12. Vista 3D: dettagli e gesti verificati

### 12.1 Cosa fa

- Layer `building-3d` dello stile (`fill-extrusion`, `minzoom 14`): altezza `render_height`, base `render_min_height`, filtro `hide_3d`; il pulsante «3D» (icona a strati + etichetta, 64×44) porta la camera a **pitch 57°, bearing −21°**, zoom ≥ **15,2**, mostra il layer; il secondo tocco riporta pitch 0/bearing 0 e nasconde il layer (`dragRotate` disabilitato in 2D).
- **Resa**: rampa di colore per altezza (`render_height`) in chiaro e in scuro, `fill-extrusion-vertical-gradient: true`, luce direzionale 0,90 (chiaro) / 0,72 (scuro), cielo/foschia dedicati; nessun colore piatto.
- **Telefono**: il foglio resta a `peek` (390×844: sheetTop 550, mappa visibile 378 px; revisione 15); il toast informa «Vista 3D attiva: ruota con due dita o Ctrl + trascina»; il pulsante resta `aria-pressed="true"`.
- **Colonna**: pulsante in basso a sinistra nella mappa; toast in basso a destra dentro la mappa (non copre i controlli né il pannello).
- **Round-trip**: un marker toccato in 3D apre la scheda; chiusa, la camera resta inclinata (pitch 57, bearing −21) e il 3D attivo.
- **Tema scuro**: stessa geometria e stessi edifici; rampa, cielo e luce cambiano con il tema.

### 12.2 Gesti (verificati con sonde browser reali)

| Gesto | Effetto | Verifica |
| --- | --- | --- |
| Due dita in rotazione (touch) | ruota la camera | handler `touchZoomRotate.enableRotation()` attivo in 3D; non provato con dita reali |
| **Ctrl + trascina** (mouse) | ruota (bearing) | verificato: −21° → `+75°`, pitch invariato |
| **Tasto destro trascinato** | ruota (bearing) | verificato: −21° → `+67°`, pitch invariato |
| **Maiusc + ←/→** (tastiera) | ruota (bearing) | verificato: −21° → −36° / +95° |
| **Maiusc + ↑/↓** (tastiera) | inclina (pitch) | verificato: 57° → 60° (max) / 37° |
| **Maiusc + trascina** | **non** ruota; attiva il **box-zoom** MapLibre (zoom 15,2 → circa 19 in un drag di 70 px) | verificato: bearing invariato (per questo il vecchio testo del toast era sbagliato ed è stato corretto); è un gesto di libreria, non pubblicizzato in Info |
| Secondo tocco sul pulsante 3D | torna in pianta: pitch 0, bearing 0, layer `none`, `data-pitch="0"` | verificato |
| Invio / Spazio sul pulsante | attiva/disattiva | verificato |
| «Riduci il movimento» | camera a 57° senza animazione | verificato |

### 12.3 Edifici renderizzati per viewport

| Viewport | Edifici 3D | Note |
| --- | --- | --- |
| 1440×900 | 276 | mappa 1020×900; toast 1108–1428 × 779–834, credito dati 1076–1426 × 867–888 (sopra il credito, nessuna sovrapposizione), controlli 440–504 |
| 768×1024 | 198 | colonna; toast 478–756 × 903–958, credito dati 416–754 × 976–1012, controlli 340–404 |
| 390×844 | 184 | overlay peek; strip 378 px (revisione 15; 324 prima); toast 250×55 a 487–542 (credito nascosto durante il toast; a toast chiuso 10–360 × 523–544) |
| 320×568 | 166 | overlay peek; toast 205×55 a 227–282 (controlli 163–207; credito nascosto durante il toast, a toast chiuso 10–260 × 248–284) |
| 844×390 | 149 | orizzontale; toast 529–832 × 269–324, credito dati 480–830 × 357–378, controlli 368–432 |
| 568×320 | 76 | orizzontale stretto; toast 371–556 × 181–254, credito dati 366–554 × 272–308, controlli 284–348: nessuna sovrapposizione |

### 12.4 Test

`tests/e2e/three-d.spec.ts` (6 test × 2 profili): camera/rampa/ritorno; rotazione mouse+tastiera; 390×844 con toast e nessuna sovrapposizione; marker in 3D → scheda → 3D attiva; 768×1024 e 568×320; tastiera + riduci-movimento. Il test colonna verifica anche `toast` vs credito dati (`attrib` = `.map-credit`) e `toast` vs controlli. Restano anche i 2 test 3D in `responsive.spec.ts` (desktop e telefono).

## 13. Backend Cloudflare (Pages Functions + D1), Turnstile e preparazione della pubblicazione

La pubblicazione è ancora **non eseguita** (manca l'account/autorizzazione Cloudflare dell'utente; il repository GitHub è già pubblico), ma tutto ciò che non richiede credenziali è pronto e verificato in locale. Dettagli operativi in `docs/PUBLICATION.md` §0, §1.1 e §3.

### 13.1 File e architettura

| File | Ruolo |
| --- | --- |
| `functions/api/[[path]].ts` | catch-all `/api/*` di Pages Functions; delega a `handleApi` e gestisce errori imprevisti (500 JSON) |
| `functions/_lib/core.ts` | contratto API completo su D1: health, voti (GET/POST, media, upsert, arrotondamento 0,5), segnalazioni (POST), moderazione (session/reports/moderate), rate limit, Turnstile, retention, hash con WebCrypto, confronto a tempo costante dell hash del token admin |
| `migrations/0001_init.sql` | schema D1: `impostazioni`, `valutazioni`, `segnalazioni`, `registro_admin`, `rate_events` + indici |
| `wrangler.toml` | progetto Pages, binding `DB` (D1), `pages_build_output_dir = "./dist"`; `database_id` da sostituire dopo `wrangler d1 create` |
| `public/_headers` | CSP (con Turnstile), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, cache asset/foto/icone, `no-cache` su HTML/SW/manifest |
| `public/_routes.json` | solo `/api/*` va alle Functions; gli asset statici restano serviti dalla piattaforma (illimitati) |
| `scripts/check-worker.mjs` | verifica end-to-end del backend su `wrangler pages dev` + D1 locale (50 controlli, incluso il bundle Functions) |
| `scripts/cloudflare-publish.mjs`, `scripts/verify-deploy.mjs` | pubblicazione in un comando (`publish:check`/`publish:dry`/`publish`) e verifica post-deploy (`publish:verify`); runbook `docs/PUBLISH_RUNBOOK.md` |
| `scripts/deploy-pages.mjs` | preflight (`notices:check`, build, `database_id`, auth wrangler) e deploy Pages; non stampa né salva segreti |
| `.github/workflows/ci.yml` | CI GitHub Actions: `npm ci`, unit, `notices:check`, build, Chromium, `test:worker`, E2E; nessun deploy automatico |
| `scripts/build-third-party-notices.mjs` | genera `THIRD_PARTY_NOTICES.txt` e la copia servita in `public/` |
| `src/lib/turnstile.ts`, `ReportForm.tsx` | widget Turnstile (solo con site key), tema auto, token nel corpo del `POST /api/reports`; errore/expired gestiti; reset dopo l'invio |
| `.env.example` | variabili per il deploy (`VITE_TURNSTILE_SITE_KEY`, `ADMIN_TOKEN`, `TURNSTILE_SECRET_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) |

### 13.2 Verifica `npm run test:worker` — 50/50

Lo script cancella e ricrea il D1 locale (`.tmp/pages-state-check`), applica la migrazione con `wrangler d1 migrations apply --local`, compila il **bundle di produzione delle Functions** con `wrangler pages functions build` (113 kB; deve contenere `siteverify`, `rate_events`, `segnalazioni`), avvia `wrangler pages dev` con `ADMIN_TOKEN` e `TURNSTILE_SECRET_KEY` di test, esegue i controlli e poi riavvia con la chiave Turnstile «always-fail». Copertura:

- **Statici**: `/` 200, `/map-style-dark.json`, `/manifest.webmanifest`; **health** 200 `ok:true`.
- **Voti**: sede sconosciuta 404; dispositivo mancante 400; riepilogo iniziale null; voto 7,5 → media 7,5/mine 7,5/count 1; secondo voto 6 → 6,8/count 2; upsert stesso dispositivo 8 → 7/count 2/mine 8; voto 11 e non numerico 400; sede sconosciuta 400; `PUT` 405; voti 0 e 10 validi (media 5).
- **Rate limit voti**: 40 POST accettati, il 41esimo → 429.
- **Segnalazioni**: troppo breve/lunga, contatto >200, token Turnstile mancante → 400; segnalazione valida con token (chiave di test che passa) → 200 + id; **rate limit**: 6 accettate, la 7a → 429.
- **Admin**: login errato 401; corretto → 200 + cookie `fsm_admin=1; HttpOnly; SameSite=Strict`; lista senza token 401; con token → elenco; moderazione `accepted` → 200; stato aggiornato; **contatto azzerato** dopo la moderazione; stato non valido 400; id inesistente 404; **rate limit admin**: 10 tentativi 401, l 11esimo → 429; API sana dopo.
- **Errori**: endpoint ignoto 404 JSON; JSON malformato 400; body oltre 8 KiB 400 (limite applicato durante la lettura: `Content-Length` eccessivo rifiutato subito, altrimenti `reader.cancel()` appena si supera la soglia; verificato con un JSON da 9 KB).
- **Retention**: riga di segnalazione inserita in D1 con data 2025-01-01 → la lista admin la rimuove (pulizia a 180 giorni).
- **Turnstile**: chiave che passa → 200; chiave che rifiuta → 400 «Verifica anti-spam non superata»; token mancante → 400; senza `TURNSTILE_SECRET_KEY` (locale) la verifica è saltata.
- **Widget client** (build di prova con `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA`): il widget si carica, ottiene un token e lo invia nel corpo (`turnstileToken`, 21 caratteri); la segnalazione va a buon fine e il box sparisce; 0 errori console. La `dist/` finale è ricostruita **senza** site key (widget nascosto; 0 regressioni nei test UI).

- **Sicurezza del rate limit e privacy (revisione 9)**: 12 segnalazioni parallele → 6×200 + 6×429; 60 voti paralleli stesso dispositivo → 40×200 + 20×429 (limite atomico); 40 voti dal device A + 25 dal device B stesso IP → 40 + 20 ok, poi 429 (tetto per rete 60/ora); cookie `fsm_admin=1` da solo → 401 (serve Bearer); senza `TURNSTILE_SECRET_KEY` (fase dedicata) report senza token → 200 (fail-open di sviluppo); dump dei file D1 (`.sqlite` + `-wal`) senza nessuno degli IP usati nei test (tutto hashato con sale); body 9000 B → 400; bundle Functions compilato con esbuild.
- **SEC-01 (revisione 13, 3 nuovi check)**: `GET /api/admin/reports` con Bearer errato → 401×10, l'11esimo → 429 (limiter sul bucket admin, non solo su `/session`); token valido dopo 10 errori → 200 (reset del bucket dopo login valido); `POST /api/admin/reports/:id` (moderazione) con Bearer errato → 401×10, l'11esimo → 429. `ADMIN_TOKEN` < 24 caratteri rifiutato; Node allineato. Totale **50/50**.

### 13.3 Privacy e retention (G10, lato tecnico)

- Info → Privacy: «Le segnalazioni sono conservate per 180 giorni; il contatto facoltativo viene cancellato quando la segnalazione viene chiusa e nulla viene pubblicato in automatico».
- `core.ts`: `prune()` elimina segnalazioni e registro admin oltre 180 giorni e `rate_events` oltre 24 ore a ogni `POST /api/reports`, `GET /api/admin/reports`, `POST /api/admin/session` e `POST /api/ratings`; la moderazione ad `accepted`/`rejected` azzera `contatto`. Anche gli IP dei tentativi admin sono salvati solo come `admin:<sha256(ip + sale)>`: nessun IP in chiaro su D1 (verificato con dump dei file).
- Resta la revisione/conferma dell'utente sul testo privacy e sulla base giuridica prima del go-live (G10).

### 13.4 Preflight e CI

- `npm run deploy:preflight` (build 13:44): notice aggiornate ✓, build verde ✓, poi si ferma su «database_id D1 non impostato in wrangler.toml» con i 5 passi da seguire (login, `wrangler d1 create`, incollare il `database_id`, `db:migrate:remote`, `deploy:pages`) e l'alternativa dal dashboard; non stampa segreti.
- `npm run notices:check`: «notice aggiornate: 49 pacchetti, 99 KB» (fallisce se `THIRD_PARTY_NOTICES.txt` o la copia in `public/` non corrispondono all'output dello script).
- `npm run publish:check` / `npm run publish:dry` (revisione 13): ok senza credenziali; `publish:dry` simula auth → D1 → migrazioni → Pages → Turnstile → segreti → build → deploy → verify. `npm run publish:verify` in locale: **21 PASS / 7 SKIP** (7 SKIP attesi senza dominio pubblico/credenziali). Runbook: `docs/PUBLISH_RUNBOOK.md`.
- `.github/workflows/ci.yml`: a ogni push/PR su `main` esegue `npm ci`, `test:unit`, `notices:check`, `build`, `playwright install --with-deps chromium`, `test:worker` e `npx playwright test`. Nessun job di deploy (la pubblicazione è riservata all'utente). **Stato**: run 8–11 **verdi**; run 12–16: flaky/side-effect del 3D risolti (dettaglio in §18/§20); run 17 (`87c6f11`) verde.

### 13.5 Cosa resta per pubblicare

Il repository GitHub pubblico è già popolato (**https://github.com/20eurosono20euro/AULFER**, branch `main`, push via SSH; run 8–11 verdi; run 12–16: flaky/side-effect 3D risolti; run 17 (`87c6f11`) **verde**). Resta **solo** l'account/autorizzazione Cloudflare dell'utente (G2; guida in `docs/PUBLICATION.md` §0 e `docs/PUBLISH_RUNBOOK.md`): `npm run publish` esegue auth → D1 (`wrangler d1 create ferrara-study-map` → `database_id` in `wrangler.toml` → `npm run db:migrate:remote`) → progetto Pages → widget Turnstile (`*.pages.dev`, Site Key di build e Secret Key) → segreti (`ADMIN_TOKEN` ≥ 24 caratteri, `TURNSTILE_SECRET_KEY`) → build con `VITE_TURNSTILE_SITE_KEY` → deploy → `publish:verify` (§6 di `PUBLICATION.md`; 21 PASS / 7 SKIP in locale). `publish:dry` funziona senza credenziali. Nessun deploy, database remoto o token è stato creato in questa fase.

## 14. Rifinitura UI (revisione 9): segnaposto, transizioni, tema scuro

Richiesta del committente: «da telefono le icone per selezionare le aule studio devono essere più grandi in modo da poterle cliccare con più facilità, inoltre migliora le transizioni e rendi la ui ancora più moderna». Interventi misurati e verificati; nessuna modifica a struttura, testi, palette o scala tipografica (R8 resta chiuso).

### 14.1 Segnaposto e area di tocco su telefono

- In `MapCanvas.tsx`: `touchLike = matchMedia("(pointer: coarse)").matches || innerWidth < 760`, deciso alla creazione della mappa (al cambio di viewport la mappa viene ricreata dal flusso esistente).
- **Telefono**: `venues-points` raggio **10,5 px** (13 se selezionato), alone 16/21 (opacità 0,24), bordo **2,8 px**; `venues-labels` 11,5 → 15 px (zoom 14 → 18), offset 1,6, alone 2,0; POI raggio 6, bordo 2,2, etichette 11,5, offset 1,4. **Area di tocco 52×52 px** (`hitHalf` 26): il vecchio ±9 dava un raggio utile di `17 px (bbox + raggio 7 + bordo); ora si tocca anche a `35 px dal centro. Tra i segnaposto nell'area si sceglie il **più vicino** al punto toccato (prima vinceva l'ordine di rendering).
- **Desktop**: invariato: raggio 7 (9 selezionato), alone 11/15, bordo 2, area 20×20, etichette 10,5 → 13,5.
- Verifica (`ui.spec.ts`): 390×844 tocco a `25 px dal centro → la scheda si apre; 1440×900 clic a `30 px → nessuna scheda, al centro → si apre. Raggi/alone/bordo/etichette letti dalle proprietà reali della mappa.

### 14.2 Transizioni e micro-interazioni

| Elemento | Comportamento |
| --- | --- |
| Foglio | vetro (`--glass-strong` + `backdrop-filter: blur(24px) saturate(170%)`; in colonna resta trasparente sul pannello), `height 280ms var(--ease-spring)`; `prefers-reduced-transparency` → `var(--surface)` senza blur |
| Tabbar/Info | pillola attiva `::before` con `tab-pop` (260 ms, `--ease-spring`), icona che si solleva di 1 px, colore in 200 ms; nessun cambio di layout |
| Segmentato | cursore `::before` che scorre (340 ms, `--ease-spring`) tramite `:has(.seg:last-child[aria-selected="true"])`; fallback senza `:has` = vecchio sfondo attivo; `prefers-reduced-motion` → spostamento istantaneo |
| Schede (lista) | hover lift −2 px + `--shadow-float` solo con `(hover: hover) and (pointer: fine)`; `:active` scala 0,992; transizioni 180–260 ms |
| Pulsanti, chip, icone | hover lift −1 px + ombra, `:active` 0,94–0,97; transizioni 160–240 ms |
| Dettaglio | `detail-in` 340 ms (translate + scale 0,985); hero: zoom 1,05 → 1 (620 ms) e angoli inferiori `radius-lg` (22 px); `rise-in` a cascata su titolo/sottotitolo/stato/azioni/segmentato (45/90/135/180 ms) e sull'ingresso dei pannelli; solo transform/opacity → nessuna variazione di layout |
| Altro | `dot-pulse` sul punto «Aperto» (2,4 s); `zoom-in` lightbox (320 ms); `toast-in` con scala 0,96; barra del voto animata (440 ms); `--ease-out` (0,16;1;0,3;1) e `--ease-spring` (0,32;0,72;0;1) |

- **Riduci-movimento**: `animation-duration: 0.01ms`, `animation-delay: 0s` (aggiunto: prima i ritardi non venivano azzerati), `animation-iteration-count: 1`, `transition-duration: 0s`. Verificato in `ui.spec.ts`: titolo con durata < 0,01 s e cursore del segmentato con transizione 0 s.
- **Riduci-trasparenza**: `.sheet` aggiunto alla lista (niente blur, fondo `var(--surface)`).
- **Nessuna regressione**: header, sheetTop, prima scheda, toast, 3D e credito dati restano quelli misurati; `detail-in` e `rise-in` usano transform/opacity, quindi `getBoundingClientRect` a animazione conclusa è identico.

### 14.3 Tema scuro: placeholder foto

- **Difetto reale trovato**: `.card-photo-empty` (8 sedi senza foto: biblioteca-matematica, biblioteca-scientifico-tecnologica, dipartimento-matematica, dipartimento-studi-umanistici, polo-chimico-biomedico, polo-adelardi, polo-didattico-cona, polo-scientifico-tecnologico) aveva gradiente chiaro fisso `#fbf1ea → #f7ebe4` e icona `var(--brick)` = `#e08a6c` nel tema scuro → icona chiara su fondo chiaro (1,8:1). La scansione della revisione 6 non l'aveva visto perché lo script assumeva per `.card-photo-empty` un fondo scuro.
- **Correzione**: token `--photo-empty-1/2/border` (chiaro `#fbf1ea/#f7ebe4/#f0dfd5`, scuro `#33251e/#3a241c/#4a2e23`); icona `#e08a6c` su fondo scuro → **≥ 4,5:1** (`5,5:1 misurato); in chiaro resta `#9a3b26` su `#fbf1ea` (`6,1:1).
- **Verifica**: `ui.spec.ts` legge il CSS reale nel tema scuro (gradiente non chiaro, colore icona, rapporto di contrasto ≥ 4,5) e il fondo del foglio `rgba(255, 253, 250, 0.95)` con blur.

### 14.4 Contrasto dopo la rifinitura

- Chiaro: mappa 103, dettaglio info 185, dettaglio rating 120, Info **65** (erano 61; +2 paragrafo/link notice nella revisione 9, +4 nella revisione 13), admin 5 → **0 fail**, minimo **4,80**.
- Scuro: stessi conteggi → **0 fail**, minimo **6,32**; placeholder foto 5,5:1.
- Test: `ui.spec.ts` 3 test × 2 profili = 6; `map-colors.spec.ts` 2 × 2 = 4; `landmarks3d.spec.ts` 2 × 2 = 4; suite **195/195** (12 file, 7,3 min, build 21:50; run 16; oggi 199/199 su 13 file, run 17); `test:worker` **47/47**; unit 15/15.

### 14.5 Chiusura D2 (privacy) e D1 (documenti)

- **D2**: in Info → Privacy, dopo «non conserviamo indirizzi IP in chiaro» è stata aggiunta la trasparenza su hosting e anti-spam: «L'app è ospitata su Cloudflare Pages e, quando attiva, usa la verifica anti-spam Turnstile: hosting e anti-spam ricevono la richiesta (e l'IP in forma pseudonimizzata) per sicurezza e protezione dagli abusi; il database dell'app conserva solo hash con sale, non indirizzi IP.» (introdotta nella build 19:13; la build 20:35 la mantiene (`index-E86WnR4X.js`); la 22:11 con `index-DAwiBQOT.js`).
- **D1**: `CHECKLIST` (build 19:13), `ARCHITECTURE` (Turnstile implementato; IP solo hash anche per rate limit e admin), `DEVELOPMENT_LOG` (revisione 9), `PUBLICATION` (privacy, build 19:13, 6 commit); `QA` (run 14).
- **O1–O3** (320 senza segnaposto in striscia; coordinate duplicate Economia/Matematica; reduced-transparency/503/320 non forzabili): dichiarati in §10, non regressioni.

## 15. Mappa colorata e 3D visibile (revisione 10)

Richiesta del committente: «continua a migliorare la parte 3d che non si vede nulla ed aggiungi dei colori alla mappa». La revisione 9 aveva già segnaposto grandi e transizioni, ma la mappa restava quasi monocroma (2D: saturazione media 0,07) e gli edifici 3D beige su fondo beige (rampa `#efe5d3 → #c6b191` su terreno `#f3ead9`): da qui «la 3D non si vede nulla». Intervento su stile chiaro (`public/map-style.json`), stile scuro (`scripts/build-map-style-dark.mjs`), `src/lib/map3d.ts`.

### 15.1 Palette (chiaro / scuro)

| Elemento | Chiaro | Scuro |
| --- | --- | --- |
| Fondo | `#f7f0e2` | `#101820` |
| Acqua (fiumi, canali) | `#9fd0ec` (linee `#8ec6e6`) | `#12465f` |
| Parchi / boschi / prato | `#c3e0ad` / `#b9d8a6` / `#d6e9c2` | `#1a3a27` / `#15301f` / `#1a3524` |
| Aree (residenziale, commerciale, ospedale, scuole, sport) | `#f2e6d2`, `#f6dfca`, `#f8dde1`, `#f7e7bd`, `#bfe0b0` | `#1b2129`, `#23242c`, `#33222d`, `#322b1c`, `#183826` |
| Edifici 2D / bordo | `#f0d6b4` / `#d3a877` | `#3d3229` / `#5c4a38` |
| Strade principali (major) | `#f9d38f` (casing `#dfb171`) | `#8a6a36` (casing `#1a1712`) |
| Strade primarie | `#ffedc2` (casing `#e9c891`) | `#5f5138` |
| Strade secondarie / minori | `#fff9ec` / `#ffffff` | `#45423a` / `#353a42` |
| Sentieri / ferrovia | `#d9c3a4` / `#b9a88f` | `#30343a` / `#5c6470` |
| POI (puntini) | match su `class`: scuole/università `#c0563a`, biblioteche `#2f7f93`, parchi `#4f9440`, ospedale `#cc5a70`, ferrovia `#6a6f96`, musei `#a56a3f`, teatri `#9a5f9e`, … fallback `#8a7a66` | `#f08a5f`, `#5fc3dd`, `#7fd06a`, `#f08aa0`, `#a8aee0`, `#e0a25a`, `#c78fd8`, … fallback `#b0a08a` |
| Etichette | acqua `#1f6285`/`#eaf6fc`; parchi `#33682f`/`#eef7e6`; strade `#5b452e`; città `#3d2f21` (alone `#fff9ea`) | acqua `#a6d8ee`/`#0b1c26`; parchi `#a9d49a`/`#10251a`; strade `#e6dccb`; città `#f2ecdf` (alone `#1a1916`) |

Contrasto etichette (testo su alone, calcolato): chiaro **6,04–12,29**; scuro **9,66–14,93**; tutte ≥ 4,5:1 (tabella completa in §5). `validateStyleMin` di `@maplibre/maplibre-gl-style-spec`: **0 errori** su entrambi gli stili. POI: 25 classi nel filtro, 20+ colori; i puntini restano piccoli (raggio 2–3 px) e con bordo chiaro/scuro.

### 15.2 3D: cosa è cambiato

| Aspetto | Prima (rev. 9) | Ora (rev. 10) |
| --- | --- | --- |
| Rampa chiaro | `#efe5d3 → #c6b191` (beige) | `#fbe7c8 → #9c4a24` (terracotta; stop 8/16/28/42) |
| Rampa scuro | `#3b352e → #6c604f` | `#7a5236 → #f5b273` |
| Altezza | `render_height` (min 10) | `max(7, render_height × 1,4)` — esagerazione dichiarata |
| Opacità | 0,94 | **1,0** |
| Luce / cielo chiaro | 0,90 `#fff6e8`; cielo `#c9dceb` | 1,0 `#fff2dc`; cielo `#a9ccea`, orizzonte `#fff1dc` |
| Luce / cielo scuro | 0,72 `#ffe6c6`; `#0f1720` | 0,9 `#ffd6ad`; `#0a1524`, orizzonte `#2b2a33` |

- Geometria invariata: stessi edifici (`render_height` di OpenMapTiles), stesso zoom minimo 15,2, stessi 184 edifici a 390×844 e 276 a 1440×900, pitch 57°, bearing −21°; `building-3d` continua a non esistere in 2D (`visibility: none`).
- **Misure a pixel** (screenshot reali, regione mappa; soglia «terracotta»: tinta 8–42°, saturazione ≥ 0,30, luminosità ≥ 0,45 chiaro / 0,35 scuro):

| Caso | Pixel terracotta 2D | Pixel terracotta 3D | Saturazione media 2D → 3D |
| --- | --- | --- | --- |
| 390×844 chiaro | 0,07% | **16,7%** | 0,154 → 0,299 |
| 1440×900 chiaro | 0,07% | **10,5%** | 0,143 → 0,253 |
| 390×844 scuro | 0,08% | **44,6%** | 0,225 → 0,523 |
| 1440×900 scuro | 0,06% | **43,0%** | 0,308 → 0,517 |

- Prima della revisione (stessa sonda): 390 chiaro 3D saturazione 0,174 con rampa beige (pixel «rampa media» 3.410 su 93.000, cioè 3,7%, contro 16,7% di pixel terracotta ora); la mappa 2D aveva saturazione 0,07 (ora 0,154).
- `map-colors.spec.ts`: verifica colori esatti, saturazione/tonalità, POI per categoria, contrasto etichette, altezza `render_height × 1,4`, opacità 1, rampa terracotta e **pixel** (3D ≥ 5% chiaro / ≥ 20% scuro di terracotta; 2D ≤ 1,2%; crescita ≥ 10×). 4 test (2 × 2 profili).

### 15.3 File e test

- `public/map-style.json` + `scripts/build-map-style-dark.mjs` → `public/map-style-dark.json` (rigenerato); `src/lib/map3d.ts` (rampe, altezza, cielo, luce, opacità).
- Nuovo `tests/e2e/map-colors.spec.ts` (2 test × 2 = 4); aggiornati `theme.spec.ts` (fondo/acqua/rampa/cielo/luce); `ui.spec.ts` invariato. `sharp` aggiunto come devDependency per leggere i pixel degli screenshot.
- Suite: **195/195** (12 file, 5,9 min, build 20:35); `test:worker` 47/47 (nessuna modifica a `functions/`); unit 15/15; typecheck 0; contrasto DOM 0 fail (min 4,80/6,32). Screenshot: `.artifacts/restyle/rev10-{390,1440}-{light,dark}-{2d,3d}.png`.
- **Nota su un errore trovato in corsa**: la prima stesura della palette chiara aveva `light.intensity: 1.05`, oltre il massimo consentito (1) dallo stile MapLibre → `validateStyleMin` segnalava 1 errore e la mappa finiva in stato errore (`Mappa non disponibile`). Corretto a 1,0 e aggiunto il controllo di validazione prima delle prove; entrambi gli stili ora validano con 0 errori.

## 16. Monumenti 3D: Blender + Three.js (revisione 11)

Richiesta del committente: «continua a migliorare il 3d serviti d programm per la modellazione 3d precisa». Dettagli completi in `docs/LANDMARKS_3D.md`; qui i numeri verificati.

- **Modelli** (Blender 4.2.3 LTS headless, `scripts/blender/build_landmarks.py`, sorgenti `models-src/*.blend`, GLB in `public/models/landmarks/` + manifest): **Castello Estense** (mura 19 m stima, 4 torri 34 m OSM, fossato con acqua, merlature, portale e ponte; 4.568 tri, 256 KB), **Cattedrale di San Giorgio** (21 m OSM, facciata con tre portali, rosone, loggia cieca, tetto a due falde; 701 tri, 42 KB), **Palazzo dei Diamanti** (23 m OSM, bugne a punta di diamante su tutte e quattro le facciate, cantonali, tetto a padiglione; 12.838 tri, 996 KB), **Palazzo della Ragione** (16 m stima, porticato a colonne, loggia, Torre dei Ribelli 26 m; 2.258 tri, 124 KB), **Palazzo Municipale** (18 m OSM, corte con cortile interno, merlature, torri della Vittoria 30 m e dell'Orologio 29 m; 3.335 tri, 186 KB). Totale **23.700 triangoli**, 1,60 MB GLB, 4,5 MB di sorgenti `.blend`. Footprint reali OSM: relation 1549744 + way 265042100/101/102/105 + relation 19456923; way 338822833; way 324339626; way 1423037615 + way 1423037616; relation 4127725 + way 309055812/1421114485 (dettaglio in `data/landmarks.json`).
- **Resa**: custom layer MapLibre (`landmarks-3d`, `renderingMode: "3d"`) + **Three.js 0.180** + GLTFLoader in `src/lib/landmarks3d.ts`; posizione con `MercatorCoordinate` + `rotateX(π/2)` + `defaultProjectionData.mainMatrix` (MapLibre 6 passa `CustomRenderMethodInput`, non la matrice nuda); luci calde/fredde; `polygonOffset` per vincere il depth test contro l'estrusione generica; layer aggiunto solo in 3D e rimosso in 2D; chunk `three.core` (370.768 B) + `three.module` (330.760 B) + `GLTFLoader` (44.267 B) e GLB **fuori dal precache** (cache runtime `fsm-3d-runtime` e `fsm-landmarks`); bundle iniziale +3 KB.
- **Verifiche** (`landmarks3d.spec.ts` 2×2 = 4): in 2D nessun layer/hook; in 3D 5 modelli caricati, layer `custom` con `renderingMode: "3d"`; screenshot visibili vs nascosti a 1440: **3.412–3.716 pixel** di differenza e a 390 **2.576–2.763** a seconda di frame/timing (sonda QA/lead 3.412/2.576; revisore §15 3.716/2.763; il test asserisce ≥1.600 / ≥800; on/on2 = 0), centroide entro 110 px dalla media dei 5 punti proiettati, ≥80% entro 200 px, area del Castello ≥250 px; nessun rumore tra frame consecutivi (0 px); a 390×844 scuro ≥900 px; a zoom 17,2 Castello ≈ **74.000** px e Duomo ≈ 44.800 px di differenza; GLB validati (magic `glTF`, glTF 2.0, mesh, ≥3 materiali, accessor POSITION; altezze coerenti: torri 34 m + merlature, Duomo 21, Diamanti 23, Ragione 26+, Municipale 30+; span Castello 120 m); fallback con `serviceWorkers: "block"` + route abort → `ready: false`, nessun layer, 3D comunque attivo (pitch ≥56, edifici ≥120), nessun errore JS.
- **Limiti**: vedi §10; modelli tipologici, non fotogrammetria; due altezze stimate; a zoom 15,2 i modelli sono piccoli; GLB non offline al primo 3D; niente ombre/texture; ODbL per i dati OSM derivati; nessuna ispezione visiva umana. Screenshot: `.artifacts/restyle/rev11-*.png` (mappa 3D 1440/390 chiaro e scuro; Castello, Duomo, Diamanti, Ragione ravvicinati).

## 17. Credito dati senza cerchio «i» (revisione 12)

Richiesta del committente: «rimuovi questa parte (il cerchio con le i all'interno) che indica da dove sono state prese le mappe». Il cerchio era il controllo attribuzione compatto di MapLibre (`.maplibregl-ctrl-attrib-button`, 44×44 in vetro, con popup da aprire). **Non si poteva semplicemente togliere l'attribuzione**: i dati OpenStreetMap (ODbL) e OpenMapTiles richiedono credito visibile, e OpenFreeMap va citata. Soluzione: **niente cerchio e niente popup**, ma una **riga di credito statica sempre visibile** nella mappa.

- **Cosa c'è ora**: `.map-credit` in `MapCanvas.tsx`, `role="note"`, `aria-label="Fonti dei dati cartografici"`, con i tre link obbligatori: `© OpenStreetMap contributors` (→ openstreetmap.org/copyright), `OpenMapTiles` (→ openmaptiles.org), `OpenFreeMap` (→ openfreemap.org); `target="_blank" rel="noopener noreferrer"`; 11 px, vetro, testo `--ink-soft`, link sottolineati con focus visibile. Nessun `.maplibregl-ctrl-attrib` né `.maplibregl-ctrl-attrib-button` nel DOM (rimossi `AttributionControl` e `collapseAttribution`; resta il solo `NavigationControl` dello zoom).
- **Dove sta**: overlay → in basso a sinistra, 6 px sopra il foglio (390×844: 10–360 × 523–544, 350×21; 320×568: 10–260 × 248–284 su 2 righe; 360/375: 2 righe; 400/414/430: 1 riga; 1920: 1 riga). Colonna → in basso a destra (1440: 1076–1426 × 867–888; 768: 416–754 × 976–1012; 568×320: 366–554 × 272–308; 844×390: 480–830 × 357–378).
- **Niente sovrapposizioni**: verificato in 15 viewport (320, 360, 375, 390, 400, 412, 413, 414, 430, 568×320, 768, 844×390, 1024, 1440, 1920) contro controlli, zoom, intestazione, foglio, tabbar: tutte false. Nella matrice `responsive.spec` (16 viewport) il credito è presente e non si sovrappone.
- **Toast 3D**: in overlay il toast occupa la stessa fascia del credito → per i 2,8 s del messaggio il credito è nascosto (`.app:has(.toast) .map-credit { display: none }`) e torna appena il toast sparisce (verificato: `detached` → credito visibile, 0 sovrapposizioni); in colonna il toast sta sopra il credito e il credito resta visibile durante il toast (768: toast 903–958, credito 976–1012, 18 px; 1440: toast 779–834, credito 867–888, 33 px).
- **Caricamento/errore**: `.map-credit` è nascosto (`data-map="loading"|"error"`) e il credito è nell'avviso (`.map-status-credit`: OpenFreeMap · OpenMapTiles · © OpenStreetMap contributors, 3 link) → mai doppio. In errore tessere il test verifica che l'avviso contenga i tre nomi e 3 link e che non ci sia nessun cerchio.
- **Contrasto**: calcolato sul colore reale del testo e del vetro composto sul fondo carta: **9,3:1 chiaro / 10,2:1 scuro** (link inclusi: stesso colore del testo); font 11 px (minimo della scala). Il credito non è un bersaglio da 44 px: i link sono inline in una frase e WCAG 2.5.8 li esenta; restano raggiungibili da tastiera con focus visibile (verificato con hit test sul centro del primo link in overlay e in orizzontale).
- **Test**: nuovo `tests/e2e/attribution.spec.ts` (2 test × 2 profili = 4): (1) assenza del vecchio controllo, riga presente/visibile/dentro la mappa, 3 link con testi e URL esatti, `target=_blank` + `noopener`, `role` e `aria-label`, contrasto ≥ 4,5:1 su testo e link, font ≥ 11 px, nessuna sovrapposizione in 5 configurazioni (390 chiaro/scuro, 1440 chiaro/scuro, 768); (2) toast 3D in overlay (credito nascosto durante il toast, nessuna sovrapposizione toast/foglio/controlli/zoom, credito di nuovo visibile dopo), colonna 768 (credito visibile durante il toast, nessuna sovrapposizione), tessere bloccate (credito nascosto, credito completo nell'avviso, 3 link, nessun cerchio). Aggiornati `responsive.spec.ts` (credito al posto del cerchio: tap target, hit test, overlap, errore; la vecchia verifica «cerchio 44×44 che si espande in 3 link» è sostituita dalla verifica «nessun cerchio, 3 link statici una volta sola») e `three-d.spec.ts` (attribuzione → `.map-credit`: in overlay il credito lascia il posto al toast; in colonna visibile e largo ≥ 80 px).
- **File**: `src/components/MapCanvas.tsx` (via `AttributionControl`, aggiunta `.map-credit`), `src/styles.css` (blocco `.map-credit`, regole `data-map`, override colonna, `prefers-reduced-transparency`; rimossi gli stili del cerchio e l'icona scura), `tests/e2e/attribution.spec.ts` nuovo, `responsive.spec.ts`, `three-d.spec.ts`; documenti (QA, README, ARCHITECTURE, PUBLICATION, CHECKLIST, RELEASE, DEVLOG, MASTER addendum).
- **Build 22:11**: `index-DAwiBQOT.js` 1.434.917 B (gzip 395.150 B), `index-nb7mav37.css` 112.737 B (gzip 19.218 B), precache 25 voci 2.365,30 KiB; suite **199/199** (13 file, 8,4 min, run 17); `test:worker` 47/47; unit 15/15; typecheck 0; contrasto DOM 0 fail (mappa 103, dettaglio 185/120, Info 61, admin 5; min 4,80/6,32). Screenshot: `.artifacts/restyle/rev12-credit-{390,1440}.png`.
- **CI**: run 8 (`7719052`) e run 9 (`3677380`) **verdi** (poi anche run 10 `5ad80ba` e run 11 `f1316c6` verdi; run 12–16 risolti come sopra); i run 5–7 erano falliti sul runner GitHub per flakiness dei test pixel 3D (tessere in caricamento) e delle misure dipendenti dai font, non riprodotta in locale (199/199, 7,5 min) né dal revisore (199/199, 6,5 min): `landmarks3d.spec.ts` ora usa frame stabili + maschera di rumore, `responsive/theme/ui.spec` attendono `document.fonts.ready`, il workflow usa reporter `github` e carica gli artifact in caso di errore.
- **Limiti**: i tre link misurano 73–164 × 15 px (altezza 15 px, sotto i 24 px di WCAG 2.5.8: si applica l'esenzione dei link inline; restano larghi, con focus visibile e contrasto 9,3:1/10,2:1; un padding verticale a 24 px è un miglioramento opzionale non fatto per non alterare il layout verificato — rilievo O1 del revisore §16); la riga è più larga del vecchio cerchio (350 px a 390; 2 righe a 320–375); in overlay sparisce per 2,8 s durante il toast 3D; non c'è più un popup con spiegazioni (i link portano direttamente alle fonti); niente immagine/logo dei fornitori, solo testo e link; nessuna verifica visiva umana.

## 18. Hardening pre-pubblicazione (revisione 13) — build 19/12 00:03

Richiesta del committente: chiudere i rilievi degli audit indipendenti prima del go-live. Build verificata: `dist/` 19/12 **00:03** — `index-BIFatkVu.js` 1.437.900 B (gzip 396.058 B), `index-DXsYBLiJ.css` 112.323 B (gzip 19.006 B); chunk 3D invariati (`three.core` 370.768, `three.module` 330.760, `GLTFLoader` 44.267); 5 GLB 1,60 MB; `models-src` 4,5 MB; map-style 60.471/60.462 B; precache **22 voci uniche ~2.611,10 KiB effettivi** (incl. 3 icone app ~249 KB; il log di build riporta 25 voci / 2.367,96 KiB per 3 duplicati e senza le icone del manifest); suite **203/203 E2E (14 file, ~7,5 min, run 18) + 50/50 worker + 15/15 unit**; typecheck 0; contrasto DOM 0 fail (mappa 103, dettaglio 185/120, Info **65**, admin 5; min 4,80 chiaro / 6,32 scuro).

### 18.1 SEC-01 — rate limit admin su tutte le rotte

- **Prima**: il limiter 10/15 min era applicato solo a `POST /api/admin/session`; `GET /api/admin/reports` e `POST /api/admin/reports/:id` chiamavano `adminOk` senza limiter (brute-force illimitato; 15× GET con Bearer errato → `401×15`, nessun 429).
- **Ora** (`functions/_lib/core.ts`, `server/index.ts`): `rateLimited("admin:" + ipHash, 10, 15 min)` su **tutte** le rotte `/api/admin/*` prima di `adminOk`, stesso bucket; il bucket viene azzerato dopo un login valido (niente lockout su NAT); `ADMIN_TOKEN` ≥ **24 caratteri** (errore di configurazione se più corto; `publish` ne genera 32 hex).
- **Verifica**: worker **50/50** (3 nuovi check: limiter su GET reports, token valido non bloccato dopo errori, limiter su moderazione).

### 18.2 SEC-02 — privacy riscritta (G10)

- **Info → Privacy**: Cloudflare (hosting) e Turnstile (anti-spam) ricevono la richiesta e l'**IP in chiaro**; il database dell'app conserva solo hash con sale (IP: 24 h per il limite di frequenza, 180 gg nelle segnalazioni); i voti sono anonimi con hash tecnico del dispositivo; cookie tecnico `fsm_admin` (solo moderazione); titolare del trattamento e contatti per i diritti via issue pubbliche del repository (`https://github.com/20eurosono20euro/AULFER/issues`).
- **`RatingPanel`**: «Un voto per dispositivo, senza registrazione. Non chiediamo dati personali: il voto è anonimo… resta solo un hash temporaneo (24 ore) per il limite di frequenza.»
- **Info → Accessibilità**: link del credito inline esenti da 44 px (WCAG 2.5.8), niente «pulsante dell'attribuzione», nessun testo informativo lungo in maiuscolo. **Info → «Da dove vengono i dati»**: elenca anche OpenMapTiles e OpenFreeMap. **Ordine del credito** unificato (`© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap`) anche in loading/errore.
- `hardening.spec.ts` verifica privacy, copy, assenza di «pulsante dell'attribuzione» e coerenza del credito; contrasto Info **65** elementi (erano 61: nuovi link/paragrafi), 0 fail.

### 18.3 SEC-04 / SEC-06 / SEC-07

- **SEC-04**: il limite segnalazioni 6/ora è consumato solo **dopo** validazione del corpo e verifica Turnstile: richieste malformate o senza token non consumano la quota (prima 6 richieste junk bloccavano la rete per 1 h).
- **SEC-06** (`public/_headers`): cache per `/models/landmarks/*` (30 gg), `/fonts/*` (1 anno, immutable), `/map-style*.json` (1 h), `/og-image.png` (7 gg), `/THIRD_PARTY_NOTICES.txt` (1 gg), favicon/apple-touch (7 gg).
- **SEC-07** (`functions/_lib/core.ts`, `server/index.ts`): header di sicurezza anche sulle risposte `/api/*`: CSP `default-src 'none'`, HSTS, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `X-Content-Type-Options: nosniff`.

### 18.4 UX P1 — ricerca tollerante e filtri coerenti

- **Ricerca** (`foldSearch` in `src/App.tsx`): minuscole e accenti normalizzati («universita» → 18; «biblioteca» → 7; «dipartimento» → 9; «sede esterna» → 2; sinonimi «aula/sala/studio/posti» → 18; «via» → 15; «giurisprudenza» → 2; «castello» → 0 con empty state). La ricerca copre nome, nome breve, via, ente, categoria, id e sinonimi.
- **Filtri**: categorie e ricerca valgono su entrambe le tab (Mappa/Aperto); su «Aperto» il chip «Aperto ora» è nascosto (4 chip); il filtro persiste passando a Mappa; «Tutti» azzera; «Aperto ora» su Mappa è un toggle. Empty state «Aperto» invariato (nota UX P2: dopo le 22:00 l'empty è tagliato; rimandato).
- **POI (revisione 13/14)**: in revisione 13 la nota Lidl era stata ripulita; in revisione 14 il Lidl è stato **rimosso** dai punti salienti e sostituito dai tre palazzi monumentali (Diamanti, Ragione, Municipale): 6 POI totali (vedi §19).
- `hardening.spec.ts` (2×2 = 4): ricerca/filtri coerenti + privacy/copy/miniature.

### 18.5 PERF e 3D — quick win

- **Miniature 160 px**: `public/photos/*-160.webp` (14 file, ~68 KB; `scripts/build-photo-thumbs.mjs`, `npm run photos:thumbs`); `thumb` in `venues.json`; 10 richieste in lista ~50 KB invece di 640 px ~409 KB. `public/photos/` passa a 39 file (13 × 160/640/1200).
- **Preconnect** a `https://tiles.openfreemap.org` in `index.html`.
- **`landmarks3d`**: GLB scaricati con timeout 20 s + `parseAsync`; fallback con toast «Monumenti 3D non disponibili: la mappa resta in 3D con gli edifici.»; rimossa la regola CSS morta del vecchio pulsante attribuzione.
- **Da verificare post-deploy**: compressione Cloudflare dei GLB (`Content-Encoding` di `.glb` / `model/gltf-binary`; se assente, precomprimere o quantizzare — Diamanti è il 62% dei modelli); 404.html/soft-404.

### 18.6 Pubblicazione in un comando

- `scripts/cloudflare-publish.mjs`: `publish:check` (controlli senza side effect), `publish:dry` (simula auth → D1 create/`database_id` in `wrangler.toml` → migrazioni remote → Pages project → widget Turnstile → segreti `ADMIN_TOKEN`/`TURNSTILE_SECRET_KEY` → build con `VITE_TURNSTILE_SITE_KEY` → deploy → verify; ok senza auth), `publish` (esegue davvero, richiede autorizzazione Cloudflare).
- `scripts/verify-deploy.mjs`: `publish:verify [URL]` (tabella PASS/FAIL/SKIP/WARN, exit 1 su FAIL); in locale **21 PASS / 7 SKIP** (7 SKIP attesi senza dominio pubblico/credenziali).
- Runbook: `docs/PUBLISH_RUNBOOK.md`; G2 resta l'unico cancello aperto.

### 18.7 Audit indipendenti e cosa resta aperto

Indice e stato in [`docs/reviews/README.md`](reviews/README.md); sintesi:

| Audit | Esito | P0 | P1 | P2 | P3 | Stato dopo la revisione 13 |
| --- | --- | --- | --- | --- | --- | --- |
| `QA_REV12_INDEPENDENT.md` (qa-auditor) | 9,5/10 confermato | 0 | 0 | 0 | P3 | P3 documentali riconciliati (3.412–3.716 / 2.576–2.763; precache 22 voci uniche; Info 65) |
| `SECURITY_AUDIT.md` (sec-auditor) | 0 P0, 0 P1 | 0 | 0 | 3 (SEC-01/02/03) | 14 | SEC-01/02 chiusi; SEC-03 gestito da `publish`/rebuild con site key; SEC-04/06/07 chiusi; restano P3 SEC-05/08/09/10/11/12/13/14/15/16/17 documentati |
| `UX_AUDIT.md` (ux-auditor) | 8,2/10 con riserve | 0 | 3 | 5 | P3 | 3 P1 chiusi; restano P2: mappa non protagonista su telefoni bassi, tap area link credito 15 px (O1 accettato), empty «Aperto» tagliato, scoperta monumenti 3D, focus canvas |
| `PERFORMANCE_AUDIT.md` (perf-auditor) | 0 P0 | 0 | 1 | — | — | thumbs 160 fatto; precache/icone chiarito; `_headers` fatto; feedback 3D fatto; resta compressione GLB da verificare post-deploy |
| `LANDMARKS_3D_AUDIT.md` (landmarks-auditor) | 6,5/10 | 0 | 2 | 4 | 6 | **Aperti**: P1 maschera `building-3d` sui 5 monumenti; P1 Diamanti sul footprint reale; P2 ancoraggi portale/ponte Castello, portale/finestre Municipale, tetti su OBB Duomo/Ragione; P3 minori |
| `DOCS_CONSISTENCY.md` (docs-sync) | audit rev12 | — | 29 fix | — | ~120 fix | Chiuso; aggiornato in revisione 13 |

**Cosa resta aperto (non blocca il deploy)**: P1 landmarks 3D (maschera `building-3d` + Diamanti sul footprint reale + ancoraggi portale/ponte); P2 UX (mappa protagonisti su telefoni bassi, empty «Aperto», scoperta 3D, tap area credito); P3 sicurezza (SEC-05/08/09/10/11/12/13/14/15/16/17); compressione GLB da verificare post-deploy; 404.html/soft-404 Cloudflare; O1 link credito 15 px accettato (esente inline, miglioramento opzionale); verifica su dispositivi fisici/Safari/Firefox/GPU reali; conferma utente su privacy (G10).

### 18.8 CI e numeri

- **CI**: run 8 (`7719052`), 9 (`3677380`) e 10 (`5ad80ba`) **verdi**; run 12–16: flaky/side-effect 3D; run 17 (`87c6f11`) verde.
- **Riconciliazione pixel monumenti 3D**: a 1440 **3.412–3.716 px** e a 390 **2.576–2.763 px** a seconda di frame/timing (sonda QA/lead 3.412/2.576; revisore §15 3.716/2.763); il test asserisce ≥1.600 / ≥800; on/on2 = 0.
- **Precache**: 22 voci uniche, ~2.611,10 KiB effettivi (incl. 3 icone app ~249 KB: icon-192 17.811 B, icon-512 134.597 B, icon-maskable-512 96.555 B); il log di build riporta 25 voci / 2.367,96 KiB per 3 duplicati (manifest.webmanifest, favicon.svg, apple-touch-icon.png) e senza le icone del manifest.
- **Screenshot/artefatti**: `.artifacts/ux-audit/` (44 screenshot), `.tmp/perf-audit/`, `.artifacts/master-restyle/`.

### Nota — banner di caricamento piu compatto (dopo il primo giro di test rev13)

Con il credito completo su due righe, a 360×640 l avviso di caricamento toccava i controlli mappa (1 px) e a 320 lo zoom; il primo run della suite (201/203) lo ha rilevato. Corretto in CSS: `.map-status` padding 7×12 px, gap 4×10 px, `.map-status-credit` line-height 1,25 e, sotto i 380 px, `max-width: min(64vw, 300px)`. Probe a 320/360/375/390/430 durante il caricamento: **0 sovrapposizioni** con controlli, zoom e foglio (360: avviso 65–295 × 277–340; controlli 12–180 × 223–267; zoom 304–348 × 223–311). Il test `responsive.spec` (16 viewport) e la suite completa verificano il caso.

## 19. Punti salienti: via il Lidl, dentro i tre palazzi (revisione 14)

Richiesta del committente: «togli il lidl di via oroboni come punto saliente ed aggiungine altri più importanti». I punti salienti sono i POI dell'app (`pois` in `data/venues.json`, layer `pois-points`/`pois-labels`, scheda `PoiDetail`): non sono sedi di studio e non entrano nella ricerca delle 18 sedi.

- **Prima** (4 POI): Duomo di Ferrara, Castello Estense, Stazione ferroviaria, Lidl — Via Oroboni (subtype `servizi`, con la nota «Supermercato…»). Il Lidl non è un punto di riferimento utile per chi studia ed era l'unico POI `servizi`.
- **Dopo** (6 POI, tutti `monumento` tranne la stazione `trasporti`): **Duomo di Ferrara**, **Castello Estense**, **Palazzo dei Diamanti**, **Palazzo della Ragione**, **Palazzo Municipale**, **Stazione ferroviaria di Ferrara**. Rimossi `lidl-oroboni` e il suo blocco; nessun riferimento a Lidl in `data/venues.json` (verificato anche a runtime: `querySourceFeatures('pois')` sulla mappa restituisce solo i 6 nomi).
- **Dati dei nuovi POI**: coordinate = **footprint OSM dei modelli 3D** in `data/landmarks.json` (Diamanti 44.8421585, 11.6210704; Ragione 44.835166, 11.619504; Municipale 44.8363856, 11.6188716; precisione «edificio», fonte «OpenStreetMap (footprint del modello 3D)»); indirizzi reali (Corso Ercole I d'Este 21; Piazza Trento e Trieste; Piazza Municipale 2); note descrittive brevi (nessun testo interno); foto: `null` per i tre palazzi (le foto disponibili restano Duomo, Castello, Stazione: 3/6).
- **Effetto sulla mappa**: tutti e 5 i monumenti sono ora POI con etichetta (prima solo Castello e Duomo). A zoom 14,5 e 390×844 le etichette visibili sono **Palazzo dei Diamanti, Castello Estense, Duomo di Ferrara**; Ragione e Municipale sono troppo vicine a Duomo/Castello e compaiono zoomando (collisione etichette gestita da MapLibre). Marker e scheda POI funzionano come prima; nessun Lidl né tra i marker né tra le etichette delle tessere (i filtri `poi-dot`/`poi-label` di OpenMapTiles non includono la classe `shop`).
- **Test** (`hardening.spec.ts` aggiornato, 2×2 = 4; conteggio suite invariato **203/203** su 14 file): i POI vengono letti dalla sorgente GeoJSON `pois` (`serialize().data`) e devono essere esattamente i 6 attesi (ordinati), senza Lidl; i tre palazzi devono avere coordinate identiche all'`origin` del rispettivo modello 3D; note > 40 caratteri, indirizzi con «Ferrara», coordinate nel centro storico; 3 POI con foto; foto con miniatura `-160.webp` esistente. Verificato anche `queryRenderedFeatures` attorno a via Oroboni (nessun POI) e a Palazzo dei Diamanti (POI presente).
- **Limiti**: i POI non sono cercabili nella ricerca delle sedi («castello» → 0 risultati, come documentato in §18.4); i tre palazzi non hanno foto; mancano ancora legenda/auto-zoom al primo 3D; la mappa a zoom 14,5 mostra 3 etichette su 5 (le altre per collisione); il Lidl può ancora comparire come edificio/attività sulla mappa di base se le tessere OpenMapTiles lo includono come poligono, ma non è più un punto saliente dell'app.

## 20. Redesign UI «Quiet map» (revisione 15) — build finale 19/12 01:48

Richiesta del committente: «migliora tutto il progetto in modo che non sembri ai generato, rendi la ui più semplice e le info non essenziali nascondile in sottogruppi o organizza meglio in generale la ui deve essere pulita». Diagnosi e verifica: `docs/reviews/DESIGN_REVIEW_BEFORE.md` (baseline 00:03) e `docs/reviews/DESIGN_REVIEW_AFTER.md` (build 00:46); i fix P1/P2 suggeriti dalla review sono stati applicati subito dopo nella **build finale 01:48**. Dettagli tecnici in `docs/ARCHITECTURE.md` §«Redesign UI «Quiet map»» e `docs/BRAND.md` §8; elenco completo delle modifiche in `docs/RELEASE_NOTES.md` §«Redesign UI «Quiet map» (revisione 15)».

### 20.1 Before → after misurato (390×844 salvo nota)

| Metrica | BEFORE 00:03 | AFTER 00:46 | Finale 01:48 |
| --- | --- | --- | --- |
| Header | 226 px (26,8%) | 172 px | **172** (390/375/400/412/414/430); **153** a 320 e a 360×640; **180** in colonna 768/1440; **109** in orizzontale 568×320 |
| Mappa visibile a 390 | 324 px (38,4%) | 378 px (44,8%) | **378 px**; a 360×640 **193 px** (era 174); 137 a 320; 201 a 375; 334 a 400; 449 a 412; 430 a 414; 466 a 430 |
| `sheetTop` | 550 | 550 | **invariato**: 550 a 390, 290 a 320, 346 a 360, 373 a 375, 506 a 400, 621 a 412, 602 a 414, 638 a 430, 180 in colonna, 109 a 568×320 |
| Filtri | 5 chip su 2 righe, 100 px; «Espandi» 6° chip | 1 riga 48 px, mask fade 22 px | **1 riga 48 px, senza mask fade**; «Tutti» sticky a sinistra (a scroll massimo x=14), «Aperto ora» visibile a ogni viewport, 5 chip; su «Aperto» 4 chip |
| Card | 105,8 px; ~25 parole; gestore+via; pillola piena | 111 px; ~13 parole; «Categoria · Via»; pallino+testo | **108 px a 320, ~111 a 360–430 e 1440, 131 a 768**; prima card intera ovunque |
| Parole mappa / Aperto | 468 / 493 | 290 / 315 | 290 / 315 |
| Pillole piene in mappa | 18 (`Chiuso` con fondo) | 0 (18 pallino+testo; 5 chip) | 0 |
| Info | 10 sezioni, 998 parole, 5,74 schermate; 0 richiudibili | 5 gruppi, 241 parole visibili, 1,85 schermate | **5 gruppi, 174 parole visibili, 1,49 schermate (1.168/782)**, prima apertura **714 px / 140 parole**; 1440: 1,03 (858/837); tutte aperte ≈850 parole |
| Dettaglio | 3,16 schermate, 325 parole, 3 CTA + 2 link, 6 sezioni piatte | 1,87 schermate, 99 parole, 1 CTA, 5 sottogruppi | 1,87 schermate (1.471/787), 99 parole; 1440: 1,78 (1.488/837); hero 223 px / 560×339 |
| Uppercase / blur / gradienti decorativi | 18 / 20 / 12 | 0 / 0 / 0 | 0 / 0 / 0 |
| Serif | 7 ruoli | solo wordmark | solo wordmark |
| POI | scheda sopra foglio/credito | scheda sostituisce il foglio | **credito visibile**: overlay 390 card 390×230 in y 552–782, credito y 523–544 (nessuna sovrapposizione); colonna 1440 card 320 y 558–846, credito y 867–888 (bottom 54); in orizzontale 568×320 e a ≤359 il credito lascia il posto alla scheda |
| Contrasto (elementi) | 103 / 185 / 120 / 65 / 5 | 85 / 174 / 103 / 69 / 5 | **85 / 174 / 103 / 68 / 5**; 0 fail in chiaro e scuro; min 4,80 / 6,32 |

### 20.2 Design system v3

- **Token di colore invariati** (stessi valori; test contrasto verdi). Superfici **solide**: niente vetro/blur sul foglio, niente gradienti decorativi; ombre: **1 soft + sheet**; hairline `--line`. Terracotta **solo** su CTA e barretta della tab attiva; stati come pallino+testo (niente fondi colorati).
- **Tipografia**: Inter per tutta la UI (h1 28/650, `.section-title` 17/650 sans, corpo 15, meta 13); **Instrument Serif solo wordmark**; via uppercase, letter-spacing e trattini decorativi; scala 8 dimensioni invariata (11/13/15/16/17/22/28/36), minimo 11 px.
- **Forme e classi**: raggi token 8/10/14/20/24/999 (forme 10/14/20/22 + `50%`; 9–10 raggi distinti, da 12); classi condivise `.group` (details/summary), `.segmented/.seg`, `.kv`, `.btn/.btn-primary/.icon-btn/.chip/.field/.notice/.actions/.empty/.pill`.
- **File CSS**: `src/styles.css` 772 righe (base + condivisi: `.detail/.detail-head/.detail-scroll/.detail-body/.detail-title`, `.info-page`), `src/styles-detail.css` 185 (importato da `VenueDetail`), `src/styles-info.css` 121 (`InfoPage`), `src/styles-admin.css` 193 (`AdminPage`).

### 20.3 Mappa, elenco, POI

- **Header/elenco**: brand-sub «Ferrara · sale studio» (niente conteggio duplicato); titolo foglio «Sale studio» (prima «Dove studiare»; su Aperto resta «Aperto adesso»); sottotitolo con **posti filtrati** (`shownSeats`; vuoto = «0 luoghi · 0 posti»); filtri 1 riga scorrevole (48 px, «Tutti» sticky, niente mask); card foto 56 (50 a ≤359), titolo 16 (15 a ≤359), meta «Categoria · Via» (gestore e orario di chiusura tolti dal testo; orario nel `title` della pillola; gestore in Contatti), piè pallino+stato, posti, distanza; 108/111/131 px; tabbar barretta terracotta animata in overlay, superficie tenue in colonna.
- **POI** (6: Duomo, Castello, Diamanti, Ragione, Municipale, Stazione): in overlay la scheda sostituisce il foglio (sheet nascosto, card 390×230 in y 552–782) e il **credito resta visibile** (y 523–544, nessuna sovrapposizione); in colonna card 320 sul lato mappa (1440: y 558–846, bottom 54) con credito visibile (y 867–888); in orizzontale 568×320 e a ≤359 il credito lascia il posto alla scheda; nessun doppio pannello.

### 20.4 Dettaglio, Info, Admin

- **Dettaglio**: hero 16:9 (223 px a 390; 560×339 a 1440), titolo Inter 28/650; 1 CTA primaria «Indicazioni» + «Chiama»/«Sito»; segmented 2 tab; **Orari** aperti (7 righe, oggi con pallino) + 5 sottogruppi chiusi: Dettagli degli orari, Spazi e servizi, Contatti, Dati e verifiche, Segnala un problema (ReportForm); 1,87 schermate/99 parole a 390 (da 3,16/325); Valutazione: rating 36 Inter, barra 4 px, nota privacy verbatim.
- **Info**: 5 gruppi richiudibili — «Come funziona» (aperto), «Mappa, 3D e installazione», «Dati, fonti e licenze», «Privacy e dati personali», «Accessibilità»; 174 parole visibili / 1,49 schermate a 390 (prima apertura 714 px / 140 parole), 1,03 a 1440; tutte aperte ≈850 parole; in colonna full-page (mappa nascosta, shell 760 centrata); footer 5 chip → 1 riga; testi privacy/WCAG/theme invariati; link dentro `.info-card`.
- **Admin**: login card centrata 420 px; toolbar chip «In attesa (N)»/«Tutte (N)» + «Aggiorna»; tabella pulita → elenco a schede sotto 760 px; stati pallino+testo; azioni Accetta/Scarta; errori `role=alert`; token minimo client 24 allineato al server.

### 20.5 Test, contrasto, build

- **Test**: 203/203 E2E (14 file, 7,3 min; conteggio invariato, nessun test nuovo/rimosso); aggiornati `theme` (strip 378), `three-d` (378 + toast catturato all'apparizione: run CI 12–13 falliti per il toast 2,8 s perso su CI lenta; ora deterministico), `ui` (hover sobrio, placeholder piatto, foglio solido, tab), `responsive` (filtri a riga scorrevole), `hardening` (apre i gruppi Info), `detail` (apre «Segnala un problema»); 50/50 worker, 15/15 unit, tsc 0.
- **Contrasto** (`contrast_audit.mjs` + `contrast_dark.mjs`): mappa **85**, dettaglio-info **174**, dettaglio-rating **103**, Info **68**, admin **5**; **0 falliti** in chiaro e scuro; minimo **4,80** chiaro / **6,32** scuro (prima: 103/185/120/65/5). La design review AFTER riporta 0 fail su 90/182/74 elementi con la sua sonda indipendente.
- **Build finale 01:48**: `index-BaXruBPt.js` 1.439.349 B (gzip 396.390), `index-LwW9IeqT.css` 123.316 B (gzip 20.738); chunk 3D/GLB/map-style/miniature invariati; precache log 25 voci / 2.380,11 KiB; cache reale 22 voci uniche / 2.686.192 B = 2.623,2 KiB (incl. 3 icone 248.963 B).

### 20.6 Design review AFTER e fix P1 applicati dopo l'audit: build 01:48

`docs/reviews/DESIGN_REVIEW_AFTER.md` (00:47–01:48, build 00:46): **8,5/10 prodotto** (era 6,5), **8/10 «non-sembra-generato»** (era 5,5), **APPROVATO per la pubblicazione**; nessuna regressione funzionale o di accessibilità rilevata; 0 uppercase, 0 blur, 0 gradienti decorativi, 0 pillole piene. Il report AFTER misura **prima** dei fix: 360×640 header 172/mappa 174 e Info 1,86 schermate. **Fix P1 applicati dopo l'audit: build 01:48**: P1 #1 telefoni corti (360×640: header **153**, mappa **193**; regola `max-height: 640px`); P1 #2 «Tutti» sticky a sinistra e mask fade rimossa; P1 #3 «Installazione» spostata in «Mappa, 3D e installazione», «Come funziona» asciugata → prima apertura 714 px/140 parole, pagina 1,49 schermate/174 parole; P2 #4 credito visibile con la scheda POI aperta (overlay e colonna; lascia il posto in orizzontale e a ≤359). Restano aperti: P2 #5 igiene design system (token/hex/rgba inutilizzati, 11 px su brand-sub/tab/crediti, «Aperto adesso» con 0 sedi) e P3 opzionali (animazioni residue, canvas focus, «Sale studio» ripetuto).

### 20.7 Cosa resta aperto

- **P1/P2 preesistenti**: monumenti 3D (maschera `building-3d` sui 5 monumenti, Diamanti sul footprint reale, ancoraggi portale/ponte; `LANDMARKS_3D_AUDIT.md`); UX P2 (mappa a 320×568 137 px/24,1%; empty «Aperto» tagliato dopo le 22:00; scoperta monumenti 3D; focus canvas); P3 sicurezza SEC-05/08–17; compressione GLB da verificare post-deploy; 404.html/soft-404 Cloudflare; O1 link credito 15 px accettato (esente inline, miglioramento opzionale).
- **Design system**: P2 #5 igiene e P3 (sopra), non bloccanti.
- **Conferma utente**: privacy (G10) e notice; verifica su dispositivi fisici/Safari/Firefox/GPU reali; revisione visiva umana degli screenshot (`.artifacts/design/before/`, `.artifacts/design/after/`, `.artifacts/design/after-review/`).
- **CI**: run 8, 9, 10, 11 (`f1316c6`) **verdi**; run 12 (`94adfb2`) e 13 (`63d6f73`, revisione 14) **falliti per il solo test `three-d`** (toast 2,8 s perso su CI lenta); run 14 (`72826fc`, redesign) **fallito** per un side effect React nel toggle 3D (`onThreeDChange`/toast chiamato dentro l updater di `setThreeD`, cioè durante il render: su CI il toast a volte non compariva; 4 test 3D), risolto in `a9e23b5` spostando gli effetti nel click handler; run 15 (`a9e23b5`) **fallito** ancora su 3 test 3D: il suggerimento (2,8 s) su CI lenta non era osservabile da Playwright; in `be3e7c3` il suggerimento 3D resta **6 s** (`showToast(text, 6000)`, avviso monumenti 4,5 s) e i test attendono fino a 15–16 s fotografando toast e riquadri all apparizione; run 16 (`be3e7c3`) **fallito** solo su `landmarks3d`: il suggerimento di 6 s era ancora nel frame 3D su CI lenta e spostava il centroide dei pixel diff (516 px vs soglia 120); in `87c6f11` i test pixel attendono la scomparsa del toast (timeout 16 s) prima di scattare; run 17 (`87c6f11`) **verde**. `three-d` 12/12, `responsive` 96/96, `attribution` 4/4, `landmarks3d`+`map-colors` 8/8 in locale; suite completa **203/203** (8,4 min) sulla build 01:48.

## 21. Revisione 17 — fix 3D della zona Castello, rifiniture UI, redeploy (19/12/2026, commit `811bbd9`; build 13:44 test / 13:40 deploy)

Richieste del committente: «guarda che la parte 3d è tutta buggata nella zona del castello», «migliora anche la ui intanto che ci sei», «continua». Sito online: <https://ferrara-study-map.pages.dev>.

### 21.1 3D — causa e fix

- **Causa (D1 dell'audit)**: l'estrusione generica OSM `building-3d` (`max(7, render_height × 1,4)`) estrudeva anche le parti OSM dei monumenti stessi: Castello 19 parti (blocco 5 m; torri 48/44/34 m → fino a 67 m con ×1,4; Via Coperta 20 m; passaggi 4,5 m; muri 1–2 m) vs modello (mura 19 m, torri 35,2 m), stesso footprint → copertura e z-fighting. Duomo 18–35 m → 49 m vs 21,2 m; Municipale 30/29 m → 42/40,6 m vs 31,2/30,2 m; Ragione 26 m → 36,4 vs 27,2; Diamanti 23 m → 32,2 vs 23,2.
- **Maschera**: `src/data/monument-masks.json` (generato da `scripts/build-monument-masks.mjs`, `npm run masks`, da `data/landmarks.json`; **14 poligoni/MultiPolygon**): Castello = fossato (0,96) + mura (0,99) + cortile (0,99) + 4 torri (0,99); Ragione = corpo + Torre dei Ribelli; Duomo = corpo; Municipale = corpo + torri Vittoria/Orologio; Diamanti = palazzo (0,95). In `src/lib/map3d.ts`: `BUILDING_HEIGHT_SPEC` con `['<=', ['distance', MASCHERA], 0.35] → 0.01` altrimenti `max(7, render_height × 1,4)`, e colore base 2D dentro la maschera (#f0d6b4 chiaro / #3d3229 scuro). MapLibre non supporta `within` sui poligoni (filtrava solo punti): si usa `distance` (0 = dentro o a contatto). **45 edifici OSM spenti** (Castello 19, Duomo 11, Municipale 10, Ragione 4, Diamanti 1), nessun vicino; FPS trascurabile (58 vs 62 frame/2 s).
- **Castello — portale e ponte (D3)**: prima sul lato OBB SE → in acqua (portale (40,3; 29,7) a 11,0 m dalle mura; ponte (46,7; 33,5), 18,2 m dal muro, 1,1 m fuori dal fossato). Ora in `scripts/blender/build_landmarks.py` (`build_castello`): raggio verso il ponticello OSM sud-ovest (way 265042968, verso Largo Castello; punto locale E −26,3 / S 17,3); portale in pietra sul muro di cinta (E −17,0..−12,6, S 6,9..12,6; 7,6 m alto, apertura scura 5,6 m, stipiti); ponte in pietra dal muro al bordo del fossato (E −31,1..−13,6, S 7,8..21,7; impalcato 5,0 m, z 0,14–0,60; parapetti 0,58–1,02 m); ponticello OSM a E −27,9..−24,7, S 14,6..20,1 → allineato. Rimossi i vecchi portale/ponte (`stone_warm` max x 41,9 → 25,6).
- **GLB ricostruiti** (tutti e 5; `models-src/*.blend` aggiornati): Castello **4.616 tris** (era 4.568), 9.420 vertici, **259.548 B** (era 256.148); manifest 5 modelli, **23.748 tris** (era 23.700), **1.607.568 B** (era 1.604.168), 5.351 B.
- **Misure after** (pixel cambiati vs build 01:48): 1440 b0 **371.930 px**, b90 **262.616**, piazza **344.519**, 390 **50.759**.
- **Stato**: **D1 risolto** (maschere su 5 monumenti), **D3 risolto**; **D2 aperto** (Diamanti ancora su OBB 51,6×52 m = 2.680 m² vs footprint OSM 1.016 m²; ora l'OSM non lo copre più), **D4 aperto** (portale/finestre Municipale), **D5 aperto** (tetti su OBB Duomo/Ragione), P3 invariati (torri +1,2 m, roof:height, fossato piatto, bounds manifest, metrica). Audit `docs/reviews/LANDMARKS_3D_AUDIT.md` resta la misura storica; «Nota del lead (revisione 17)» in coda.

### 21.2 UI — rifiniture

- **Titolo foglio**: «Sale studio» → **«Dove studiare»** (brand-sub resta «Ferrara · sale studio»; su Aperto resta «Aperto adesso»; nessun test asseriva «Sale studio»).
- **12 px**: `.brand-sub` (blocco brand 41,36 px → header invariato 172/153/180/109), etichette `.tab` (overlay e colonna), `.map-3d-label`; credito/legale/FIT restano 11 px; nuovo token `--fs-12`.
- **Empty ricerca/filtri**: `.empty` come scheda tenue (`--surface-2`, icona accanto al titolo) + pulsante 44 px **«Azzera ricerca e filtri»** (azzera query, categorie, onlyOpen; funziona su Mappa e Aperto; «Nessun risultato» invariato); a 390 pannello 109 px, a 320 testo su 2 righe e scroll nel foglio.
- **«Aperto adesso» con 0 sedi**: blocco compatto `.empty.empty-compact`: «Nessuna sede aperta in questo momento» + «Le sedi chiuse o da verificare sono qui sotto: apri una scheda per orari e prossima apertura.» + heading «Chiuse o da verificare» (marginTop 8, marginBottom 4) + lista chiusi; heading e `.sheet-count` invariati; a 390 la prima scheda chiusa è visibile (36 px), a 320 20 px.
- **Focus ring canvas**: `#map canvas:focus-visible, .maplibregl-canvas:focus-visible { outline: 2.5px solid var(--brick); outline-offset: -3px; }`.
- **Igiene CSS**: rimossi 19 token chiaro / 16 scuro non usati (`--brass*`, `--appbar-*`, `--glass*`, `--shadow-1`, `--toast-bg`, `--photo-empty-*`, `--open-ring`, `--focus-glow`, `--card-border`, `--chip-on-ring`, `--radius-xl`, `--brand-shadow-lg`, `--cta-1`); i 32 token letti dai test di contrasto restano con valori invariati; rimossa regola morta `.update-banner` (token `--banner-*` restano per i test). **Micro-polish**: `::selection` terracotta tenue, anello focus ricerca, `.btn:active`, `.chip:hover`, `.tab:hover`, `.sheet-grip` focus, `text-wrap: balance`, `scrollbar-color`, `.poi-address` wrap.
- **Geometrie invariate** (misurate): header 172 (390/375/400/412/414/430), 153 (320×568, 360×640), 180 (768/1440), 109 (568×320); sheetTop 550/290/346/373/506/621/602/638/180/109; card 108 (320)/111/131; prima card intera ovunque; tabbar 62; target 44; nessun overflow 320–430. **Contrasto** (light+dark rieseguito): mappa 85, dettaglio 174/103, Info 68, admin 5; 0 falliti; min 4,80/6,32 (brand-sub 12 px, sempre 4,80).

### 21.3 Build, deploy, verifica

- **Build di deploy** (con `VITE_TURNSTILE_SITE_KEY`, quella online): `index-ymRAtAM_.js` **1.448.719 B** (gzip 399.562), `index-Bue_3cpe.css` **123.413 B** (gzip 20.646), precache log 25 voci / 2.389,35 KiB; cache reale 22 voci uniche **2.695.659 B = 2.632,5 KiB** (incl. 3 icone 248.963 B). GLB 1.607.568 B; manifest 5.351 B; map-style invariati.
- **Build di test** (senza sitekey, E2E/CI): `index-DfcbkUKC.js` **1.448.695 B** (gzip 399.540), stesso CSS, precache 25 voci / 2.389,33 KiB.
- **Nota Turnstile/E2E**: l'E2E va eseguita sulla build **senza** `VITE_TURNSTILE_SITE_KEY` (come fanno `npm run test:e2e` e la CI); con la sitekey il modulo segnalazioni richiede Turnstile e in locale (localhost) il widget non si carica → il test del modulo fallisce: non è un bug dell'app, è il comportamento atteso con Turnstile attivo. Il primo run rev17 sulla build con sitekey ha avuto 1 fail per questo; sulla build senza sitekey → **203/203**.
- **Deploy**: `npx wrangler pages deploy dist --project-name ferrara-study-map --branch main` → deployment **`6f250c99`** (19/12 13:40), 6 file caricati; `npm run publish:verify` → **28 PASS / 0 FAIL / 0 SKIP / 0 WARN**. Storia: primo deploy 11:31 con 3 FAIL, fix 11:42, build 01:48, redeploy revisione 17 13:40.
- **Smoke live**: hook `__fsmLandmarks` ready 5 modelli (nessun errore), `fill-extrusion-height` contiene `distance` (maschera attiva), titolo «Dove studiare», GLB Castello 259.548 B servito, manifest 5.351 B, bundle live `index-ymRAtAM_.js`.

### 21.4 Test e CI

- **E2E**: **203/203** (14 file, **8,4 min**) sulla build senza sitekey, commit `811bbd9`; nessun file di test modificato in revisione 17 (203 test invariati). **Worker** 50/50; **unit** 15/15; tsc 0; `notices:check` verde.
- **CI**: run 8–11 verdi; run 12–16 risolti (flaky 3D, side effect React, toast 2,8→6 s, frame pixel; dettaglio §20.7); run 17 (`87c6f11`) verde; run 18–21 (solo docs) verdi; run 22 (`1da0cbe`, deploy) **verde**; **run 23 (`811bbd9`) e 24 (`0d7e0ec`) verdi; run 25 (`4ccec65`) **fallita** per i 2 fail del solo test `responsive` 568×320 (risolti in `3051a71`); run 26 (`3051a71`), 27 (`00a25cf`) e 28 (`aeee17c`) **verdi**; **run 29 (`cde8222`) verde**; run 26 (`3051a71`), 27 (`00a25cf`) e 28 (`aeee17c`) **verdi**; **run 29 (`cde8222`) verde** (verificato su GitHub: run 17–24 `completed/success`; run 25 `completed/failure`; run 26 `completed/success`).
- **File toccati in rev17**: `src/lib/map3d.ts`, `src/data/monument-masks.json` (nuovo), `scripts/build-monument-masks.mjs` (nuovo), `package.json` (script `masks`), `scripts/blender/build_landmarks.py`, `public/models/landmarks/castello-estense.glb` + `manifest.json`, `models-src/*.blend`, `src/App.tsx`, `src/components/VenueList.tsx`, `src/styles.css`, `src/styles-detail.css`.

### 21.5 Cosa resta aperto

- **3D**: D2 (Diamanti sul footprint reale), D4 (portale/finestre Municipale), D5 (tetti su OBB Duomo/Ragione), P3 minori; **D1 e D3 risolti**.
- **UI/design**: P3 opzionali — animazioni residue (`hero-in`/`rise-in`/`tab-pop`), POI in orizzontale sotto i controlli, contrasto banner loading/errore non incluso nella scansione del reviewer; restano tap area link credito 15 px (O1 accettato: esente inline, miglioramento opzionale), scoperta monumenti 3D, mappa 320×568 a 137 px/24,1%.
- **Post-deploy**: compressione GLB, 404/soft-404, quote Free, backup D1; **conferma utente** su privacy (G10) e notice; verifica su dispositivi fisici/Safari/Firefox/GPU reali; revisione visiva umana.
- **Sicurezza**: P3 SEC-05/08–17 documentati.

## 22. Revisione 18 — legenda della mappa, riapertura nelle sedi chiuse, icona Inquadra (19/12/2026, commit `3051a71`; build 14:38 test / 14:45 deploy)

Richiesta del committente: «migliora anche la ui intanto che ci sei» (secondo giro, dopo la revisione 17). Sito online: <https://ferrara-study-map.pages.dev> (redeploy 19/12 14:45, deployment `32d49ee7`,  3 file).

### 22.1 Cosa è cambiato

- **Legenda della mappa** (`src/components/LegendDialog.tsx`, nuovo): 4° controllo `.map-legend-btn` in `MapCanvas` (icona `LegendIcon`; `aria-label` «Legenda della mappa», `aria-haspopup` «dialog», `title` «Legenda della mappa»). Si apre dal controllo e mostra un dialogo centrato (`role=dialog`, `aria-modal`, `aria-labelledby` «legend-title»; sfondo attenuato solido senza blur; card `--surface`, radius-lg, shadow-2, max-height con scroll interno). Contenuto: titolo «Legenda della mappa», sottotitolo «Cosa rappresentano colori e simboli.», **8 righe** `.legend-row`: gruppo «Sedi di studio» con i 4 stati — Aperta adesso (verde), Chiude a breve (ambra, entro 30 minuti), Chiusa (grigio), Da verificare (azzurro: orari non indicati o non più validi), colori da `MARKER_PALETTES` (stessi dei cerchi sulla mappa); nota «Sulla mappa ogni sede è un cerchio del colore del suo stato, con alone chiaro ed etichetta; i monumenti hanno un cerchio scuro e l'etichetta del nome.»; gruppo «Mappa»: Monumenti e luoghi d'interesse (6 punti salienti, toccali per la scheda), Parchi e giardini (`MAP_AREA_COLORS`), Acqua (fossato del Castello e corsi d'acqua), La tua posizione (punto blu, solo se concedi la posizione); gruppo «Vista 3D»: «Cinque monumenti sono modellati in 3D: Castello Estense, Cattedrale di San Giorgio, Palazzo dei Diamanti, Palazzo della Ragione e Palazzo Municipale. Attiva la vista con il pulsante 3D sulla mappa e tocca un monumento per aprirne la scheda.». Nuovo export `MAP_AREA_COLORS` in `src/lib/mapStyle.ts` (park/water allineati a `public/map-style*.json`: chiaro #c3e0ad/#9fd0ec, scuro #1a3a27/#12465f). Chiusura: Esc, pulsante X «Chiudi la legenda», tocco fuori; focus sul pulsante di chiusura all'apertura e ritorno al pulsante legenda alla chiusura; animazione d'ingresso solo senza reduced-motion. A11y: dialogo etichettato, righe leggibili, contrasto testi ≥ 4,80 (muted su surface) / ink-soft / ink. Misure: **358×665 @390, 288×536 @320, 390×629 @1440**, sempre dentro la viewport.
- **«Aperto adesso» — riapertura**: in `VenueCard` nuovo prop `showNextOpen` (passato da `VenueList` solo nella tab Aperto): per le sedi chiuse con riapertura prevista (`status.kind === 'closed'` e dettaglio che inizia con «Apre ») il piè di scheda mostra la prossima apertura al posto della distanza: es. «Apre lunedì alle 08:00» (`.card-next`, grassetto leggero, ink-soft, ellissi se manca spazio; i posti restano); per orari da verificare/senza apertura prevista resta posti + distanza; in Mappa tutto come prima (distanza). Elenco «Chiuse o da verificare» **ordinato per riapertura**: nuova `nextOpeningKey(hours, now)` in `src/lib/hours.ts` (chiave ISO data+ora nel fuso di Ferrara, confronto lessicografico; le sedi senza apertura prevista — orari da verificare, «Nessuna apertura nei prossimi 21 giorni» — restano in fondo nell'ordine originale). Copy empty aggiornato: «Nessuna sede aperta in questo momento» + «Le sedi chiuse o da verificare sono qui sotto, in ordine di riapertura.» (heading «Aperto adesso» e `.sheet-count` invariati). Verificato il 19/12 14:27: 2 aperte + 16 chiuse con «Apre …»; ordine 08:00 ×4, 08:30 ×2, …; card 108 (320)/111 (390/1440) invariate; nessun troncamento a 320.
- **Controllo «Inquadra tutte le sedi»**: da testo «FIT» a icona `FitIcon` (classe `.map-fit-btn`, `aria-label` invariata «Inquadra tutte le sedi», `title` «Inquadra tutte le sedi»). Controlli mappa ora **4**: posizione, 3D, inquadra, legenda. Overlay **220×44** (x 12..232; zoom a 334 a 390 / 264 a 320 → nessuna sovrapposizione); colonna **64×200** (a 1440 x 440..504, y 678..878; sheet 0..419; credito x 416..754); orizzontale 568×320 64×200 (x 290..354; credito x 358, 4 px). Header 172/153/180/109 invariati; sheetTop invariati; card 108/111/131; prima card intera ovunque; 0 overflow 320–430.
- **Nessun'altra modifica**: niente 3D/modelli/dati in rev18 (restano D2/D4/D5/P3 della rev17); nessun token rimosso/aggiunto oltre a `--fs-12` della rev17.

### 22.2 Test, contrasto, build

- **Test**: restano **203 test E2E** (14 file; nessun nuovo test, nessun file nuovo). Aggiornati: `responsive.spec.ts` (controlli 4, label `/Legenda/i`, tap `.map-fit-btn` e `.map-legend-btn`), `a11y.spec.ts` (legenda: aria-label, apertura dialogo, 8 righe, testo «Cinque monumenti sono modellati in 3D», pulsante «Chiudi la legenda», Esc chiude, focus torna al pulsante legenda), `app.spec.ts` (in Aperto il primo `.card-next` inizia con «Apre »). E2E **203/203** (14 file, **8,3 min**) sulla build di test senza sitekey `index-DSD_oU52.js` (commit `3051a71`). **Nota fix 568×320**: il primo run E2E (su `3051a71`) aveva dato **201/203**: 2 fail (mobile+desktop) sul solo test `responsive` 568×320 «controlli nella parte bassa della mappa» (4 pulsanti in colonna: y 98 < 112). Fix in `3051a71`: in orizzontale basso `.map-controls { bottom: 14px; gap: 4px; }` → 568×320 controlli x 290..354, **y 118..306** (bottom 306 > 280; y > 112), 667×375 y 173..361; nessun'altra geometria toccata. Unit 15/15, worker 50/50 (invariati), tsc 0, `notices:check` verde.
- **Contrasto**: 85/174/103/68/5 con 0 falliti in chiaro e scuro, min 4,80 chiaro / 6,32 scuro.
- **Build**: deploy (con sitekey, online) `index-CUSW8oRb.js` **1.453.752 B** (gzip 400.780), `index-D0vw3OQF.css` **125.104 B** (gzip 20.970), precache log 25 voci / **2.395,92 KiB**; test (senza sitekey) `index-DSD_oU52.js` **1.453.728 B** (gzip 400.758), stesso CSS, precache 25 voci / 2.395,89 KiB. Cache reale non rimisurata in rev18: stima +6.690 B → ≈2.702.383 B = **2.639,0 KiB** (incl. 3 icone 248.963 B).
- **Deploy**: redeploy 19/12 **14:45** (su `3051a71`), deployment **`32d49ee7`** (3 file), `publish:verify` **28 PASS / 0 FAIL / 0 SKIP**; build di deploy `index-CUSW8oRb.js` 1.453.752 B (gzip 400.780), precache 25 voci / 2.395,92 KiB. Smoke live su https://ferrara-study-map.pages.dev: 4 controlli, legenda 8 righe, 16 card-next, nessun errore console. Storia: 11:31 (3 FAIL) → 11:42 → 13:40 `6f250c99` (rev17) → 14:30 `2a136890` (rev18 senza fix 568×320) → 14:45 `32d49ee7` (rev18 con fix) → 14:45 `32d49ee7` (rev19). **Nota**: il fix `3051a71` (controlli compatti in orizzontale) è stato distribuito con il redeploy 14:45 (deployment `32d49ee7`,  3 file; verifica 28/28; smoke live ok); build di deploy `index-CUSW8oRb.js` 1.453.752 B (gzip 400.780), CSS `index-D0vw3OQF.css` 125.104 B (gzip 20.970), precache 25 voci / 2.395,92 KiB, cache reale 2.702.383 B = 2.639,0 KiB.

### 22.3 CI

- run 17 (`87c6f11`), 18–21, 22 (`1da0cbe`), 23 (`811bbd9`, revisione 17) e **24 (`0d7e0ec`, docs revisione 17)** **verdi**; run 25 (`4ccec65`) **fallita** per i 2 fail del solo test `responsive` 568×320 (risolti in `3051a71`); run 26 (`3051a71`, revisione 18) **verde**; run 26 (`3051a71`, revisione 18) **verde** (verificato su GitHub: run 17–24 `completed/success`, run 25 `completed/failure`; run 26 `completed/success`).

### 22.4 Cosa resta aperto

- **UI/design (P3)**: animazioni residue (`hero-in`/`rise-in`/`tab-pop`), POI in orizzontale sotto i controlli, con 0 sedi la prima scheda chiusa è visibile solo in parte, «Aperto adesso» senza prossima apertura per orari da verificare, contrasto banner loading/errore non incluso nella scansione del reviewer; restano tap area link credito 15 px (O1 accettato: esente inline, miglioramento opzionale), scoperta monumenti 3D, mappa 320×568 137 px/24,1%.
- **3D**: D2 (Diamanti sul footprint reale), D4 (portale/finestre Municipale), D5 (tetti su OBB Duomo/Ragione), P3 minori; D1/D3 risolti in revisione 17.
- **Post-deploy**: compressione GLB, 404/soft-404, quote Free, backup D1; **conferma utente** su privacy (G10) e notice; verifica su dispositivi fisici/Safari/Firefox/GPU reali; revisione visiva umana.
- **Sicurezza**: P3 SEC-05/08–17 documentati.

## 23. Revisione 19 — modelli 3D con cache-busting (?v=sha1): fix del client con GLB vecchio (19/12/2026, commit `cde8222`; build 15:24 test / 15:23 deploy)

Richiesta del committente (ripetuta dopo rev17 e rev18): «guarda che la parte 3d è tutta buggata nella zona del castello». I fix 3D della revisione 17 erano corretti su browser puliti: il problema era la **cache del client**.

### 23.1 Causa

Il modello 3D del Castello mostrato ai client che avevano già visitato il sito restava quello **vecchio** (pre-rev17: portale e ponte flottanti nel fossato a sud-est, senza il ponte SW). Catena: (1) GLB con URL stabile `/models/landmarks/castello-estense.glb` e `Cache-Control: public, max-age=2592000` (30 giorni); (2) manifest letto con `fetch(cache: "force-cache")` ed è precached; (3) service worker `CacheFirst` su `/models/landmarks/` con cache `fsm-landmarks` (URL stabile = stessa chiave anche dopo un nuovo deploy). Quindi: nuovo deploy → nuova SW + nuovo JS (maschera `building-3d`, auto-reload) → ma il GLB restava quello vecchio per 30 giorni; e finché il vecchio JS era in esecuzione (prima dell'auto-update SW) tornavano anche le estruzioni OSM non mascherate. Da qui «tutta buggata nella zona del castello» anche dopo rev17/18.

**Prova** (simulazione cliente stantio, profilo persistente): fase 1 = build rev18 + GLB vecchio (da commit `1da0cbe`, 256.148 B): richieste `/models/landmarks/castello-estense.glb` **senza `?v=`**, 256.148 B, cache `fsm-landmarks`; switch del deploy → reload: vecchia SW → nuova SW → auto-reload (Workbox `activated isUpdate` → `location.reload`) → nuovo JS `index-CloZo5YL.js` → manifest 5.632 B con sha1 → GLB `/models/landmarks/castello-estense.glb?v=8d13d2a437b3` → 259.548 B (nuovo) → cache `fsm-landmarks-v2`; hook 5 modelli pronto; vecchia cache ignorata.

### 23.2 Fix

1. `scripts/blender/build_landmarks.py`: ogni voce del manifest ha `sha1` (12 hex del contenuto del GLB, `hashlib`) + campo top-level `cacheBust` + `generated: 2026-12-19`. GLB ricostruiti ma invariati: Castello 4.616 tris / 259.548 B, Duomo 701/42.040, Diamanti 12.838/996.064, Ragione 2.258/123.716, Municipale 3.335/186.200; totale 23.748 tris / 1.607.568 B. Manifest: **5.632 B** (era 5.351). sha1: castello `8d13d2a437b3`, cattedrale `2c8b466e0829`, diamanti `af61d674f1ad`, ragione `5642b5bc0cf4`, municipale `52acc61c2512`.
2. `src/lib/landmarks3d.ts`: manifest con `cache: "no-store"` (fresco lato HTTP; la SW lo serve dal precache aggiornato / NetworkFirst); GLB richiesti come `"/" + landmark.file + "?v=" + landmark.sha1`.
3. `vite.config.ts` (runtimeCaching): nuova regola manifest `NetworkFirst` (cacheName `fsm-landmarks-manifest`, `networkTimeoutSeconds: 4`) registrata **prima** della regola modelli; modelli `CacheFirst` su cache nuova **`fsm-landmarks-v2`** (maxEntries 24, 30 gg) — sicura perché l'URL è versionato (`?v=sha1`): un modello aggiornato ha URL nuovo e non trova la cache vecchia.
4. `public/_headers`: regola `/models/landmarks/manifest.json` → `Cache-Control: no-cache` DOPO `/models/landmarks/*` (ultima regola che matcha vince; Cloudflare combina: live si osserva `cache-control: public, max-age=2592000, no-cache` → no-cache vince, il browser rivalida; il SW serve comunque il manifest dal precache aggiornato; i GLB restano `max-age=2592000` perché `?v=sha1` cambia URL). Verificato live: manifest con sha1 (5.632 B); GLB `?v=sha1` → 200 259.548 B; vecchio URL senza query → 200 259.548 B (ma non più richiesto dall'app).
5. Test: **203 invariati**; aggiornati `tests/e2e/landmarks3d.spec.ts` (nel test pixel le richieste GLB devono avere `?v=<12hex>`, ≥5 richieste; in «modelli precisi» ogni modello ha sha1 (12 hex) nel manifest e combacia con lo sha1 del file) e `scripts/verify-deploy.mjs` (landmarks-manifest richiede sha1; landmarks-glb scarica `file + "?v=" + sha1`; restano 28 check: «5 monumenti con sha1…», «5/5 GLB validi · 1,53 MB»).
6. **Nessun cambiamento** a geometria, portale/ponte, maschere, UI: il modello nuovo (rev17) era già corretto; ora arriva davvero ai client.

### 23.3 Build, deploy, verifica

- **Deploy** (con sitekey, online): `index-CloZo5YL.js` **1.453.776 B** (gzip 400.789), `index-D0vw3OQF.css` **125.104 B** (gzip 20.970), precache log 25 voci / **2.396,22 KiB**; deploy 19/12 **15:23**, deployment **`5fd054b6`** ( 5 file), `publish:verify` **28 PASS / 0 FAIL / 0 SKIP**. Live: manifest 5.632 B con sha1, app richiede i GLB con `?v=sha1`; vecchio URL senza query → 200 259.548 B (non più richiesto).
- **Test** (senza sitekey, E2E/CI): `index-XzbU6g0m.js` **1.453.752 B** (gzip 400.767), CSS invariato, precache 25 voci / **2.396,19 KiB**. **E2E 203/203** (14 file, **8,3 min**, build di test 15:24; 203 test invariati, aggiornati `landmarks3d.spec.ts` e `verify-deploy.mjs`); worker 50/50, unit 15/15, tsc 0, `notices:check` verde.
- **Cache reale del service worker**: **2.702.664 B = 2.639,3 KiB** (22 voci uniche, misurata sulla build di test; deploy ≈2.702.688 B = 2.639,3 KiB, +24 B di JS), incl. 3 icone 248.963 B.
- **Storia deploy**: 11:31 (3 FAIL) → 11:42 → 13:40 `6f250c99` (rev17) → 14:30 `2a136890` (rev18 senza fix 568×320) → 14:45 `32d49ee7` (rev18 con fix) → **15:23 `5fd054b6` (rev19)**.

### 23.4 CI

- run 23 (`811bbd9`), 24 (`0d7e0ec`), 26 (`3051a71`), 27 (`00a25cf`) e 28 (`aeee17c`) **verdi**; run 25 (`4ccec65`) **fallita** per i 2 fail del solo test `responsive` 568×320 (risolti in `3051a71`); **run 29 (`cde8222`) verde** (verificato su GitHub: run 17–24 e 26–28 `completed/success`; run 25 `failure`; run 29 `in_progress`).

### 23.5 Cosa resta aperto

- **Cache modelli**: risolta (sha1 + `?v=sha1`; manifest `no-store`/`NetworkFirst`/precache; GLB `CacheFirst` `fsm-landmarks-v2` + HTTP 30 gg sicuro perché versionato). Chi aveva il GLB vecchio lo aggiorna al primo reload con SW nuova.
- **3D**: D2 (Diamanti sul footprint reale), D4 (portale/finestre Municipale), D5 (tetti su OBB Duomo/Ragione), P3 minori; D1/D3 risolti in rev17.
- **UI/design (P3)**, O1 link credito, scoperta 3D, mappa 320×568; **post-deploy**: compressione GLB, 404/soft-404, quote Free, backup D1; **conferma utente** su privacy/notice; verifica su dispositivi fisici/Safari/Firefox/GPU reali; revisione visiva umana; **sicurezza** P3 SEC-05/08–17.

## 24. Revisione 20 — D2/D4/D5 chiusi: modelli 3D sul footprint reale (19/12/2026, commit `ebd79b1`; build 16:02 test / 16:01 deploy)

Richiesta del committente: «continua» (dopo la revisione 19) → chiusura dei rilievi 3D aperti dell'audit `docs/reviews/LANDMARKS_3D_AUDIT.md` (D2, D4, D5, più portico Ragione e finestre Duomo sul muro reale). Solo `scripts/blender/build_landmarks.py` + GLB + `models-src/*.blend`: **nessun file di test modificato** (203 test invariati; `landmarks3d.spec.ts` è auto-coerente su sha1/tris/bounds).

### 24.1 Interventi

- **Nuovi helper** nel builder: `street_edges` (lati di facciata su strada: normale uscente fuori dall'involucro convesso → esclude baie interne/giardino), `best_street_edge`, `facade_chain` (catena di lati consecutivi → frame cordale sul muro reale), `roof_poly` (tetto che segue il footprint: falde dalla gronda anello+sporgenza al colmo lungo l'asse), `roof_follow` (tetto ad anello per footprint non convessi: gronda esterna + colmo su anello interno a 3,2 m + cap).
- **D5 — tetti Duomo/Ragione**: `roof_poly`, niente più tetto OBB sospeso. Duomo `fsm_roof` max **0,5 m** (era 14,9; 14/14 vertici fuori), Ragione max **1,0 m** (era 9,6; 14/14 fuori). Bounds: Duomo x −65,0..56,8 / y −44,7..32,5 (era x −65..64,9 / y −44,7..45,7); Ragione x −32,8..35,8 / y −27,7..26,0 (era −33,6..37,8 / −27,7..27,5).
- **D2 — Diamanti sul footprint reale** (10 pt attorno al giardino): tetto `roof_follow` (`fsm_roof` max 0,4 m; era 36,7); **1.284 bugne** solo sulle facciate su strada (nord, est Corso Ercole, sud, ovest; erano 3.108; niente bugne su giardino/baia), con buchi per portale e finestre; **6 cantonali** (A–F; prima 4 sull'OBB); portale sul lato est al centro del lato D→E (15,0; 20,9); **82 finestre** (2 file × 41). `fsm_stone` max 0,6 m (era 37,0; 91% vertici fuori, media 8,8 m), `fsm_dark` max 0,5 m (erano 588/588 fuori); bounds x −26,5..26,4 / y −29,2..33,8; tris **6.216** (era 12.838), GLB **461.392 B** (era 996.064).
- **D4 — Municipale**: portale e **6 finestre** (2 file × 3, passo 4,2 m) sul muro reale lato piazza (catena SE (26,44)→(59,−34), 85 m); portale ≈(36,6; 18,9) (proiezione del vecchio centro OBB), max **0,4 m** fuori (era 4,2 m, 12/12 vertici); finestre max **0,4 m** (erano 492/492 fuori, media 8,5 m); restano fuori solo le feritoie delle torri Vittoria/Orologio (torri separate: 32–33 m, atteso); tris **3.239** (era 3.335), GLB **181.016 B** (era 186.200).
- **Ragione (oltre D5)**: portico/colonne/loggia/finestre sulla **catena reale** del muro verso la piazza ((−22,−27)→(8,−8)→(26,3), corda 57,9 m; 17 campate, 18 colonne) invece del lato OBB (sporgeva 10 m alle estremità); fianchi con finestre sul muro reale. `fsm_stone`/`stone_dark`/`stone_warm` max 0,9–1,2 m (erano 10,2–10,3), `fsm_roof` 1,0 (era 9,6); `fsm_dark` max 7,1 m = feritoie Torre dei Ribelli (torre separata addossata: atteso); tris **2.079** (era 2.258), GLB **114.936 B** (era 123.716).
- **Duomo (oltre D5)**: finestre alte sui fianchi sul muro reale (prima su OBB: 276 vertici > 1,5 m, max 6,3 m → ora `fsm_dark` max **2,2 m**; i 204 vertici > 1,5 m residui sono portali/rosone/facciata in pietra sull'OBB ruotato, ≤ 2,2 m: noto e dichiarato, non peggiora); tris **770** (era 701), GLB **45.892 B** (era 42.040).
- **Castello**: invariato (4.616 tris / 259.548 B / sha1 `8d13d2a437b3`). **Totali**: manifest **16.920 tris** (era 23.748), GLB **1.062.784 B** (era 1.607.568), manifest **5.631 B** (era 5.632). sha1: castello `8d13d2a437b3`, duomo `f0fcc377f5b0`, diamanti `51c8f66dc0f8`, ragione `94ac52f5b9b7`, municipale `30b2bb24a33e`.

### 24.2 Build, deploy, verifica

- **Deploy 16:01**, deployment **`d584f3b8`** (6 file: 4 GLB + manifest + `sw.js`), `publish:verify` **28 PASS / 0 FAIL / 0 SKIP** (`landmarks-glb` 5/5 validi, 1,01 MB; `landmarks-manifest` 5 con sha1). JS/CSS invariati (`index-CloZo5YL.js` 1.453.776 B, `index-D0vw3OQF.css` 125.104 B); build test `index-XzbU6g0m.js` 1.453.752 B; precache deploy 25 / 2.396,21 KiB, test 25 / 2.396,19 KiB; cache reale ≈2.702.663 B (test; deploy ≈2.702.687 B) = 2.639,3 KiB (non rimisurata; −1 B di manifest rispetto a rev19).
- **Perché i modelli nuovi arrivano**: grazie a `?v=sha1` (rev19) i 4 GLB modificati hanno URL nuovo; `sw.js` cambia per la revisione del manifest e la nuova SW aggiorna il manifest precached → al primo reload il client chiede i nuovi `?v=sha1` e non trova la cache vecchia (`fsm-landmarks-v2`).
- **Live smoke** sul deploy 16:01 (`d584f3b8`): manifest 5.631 B con sha1 nuovi; GLB `?v=sha1` → duomo 45.892 B (`f0fcc377f5b0`), diamanti 461.392 B (`51c8f66dc0f8`), ragione 114.936 B (`94ac52f5b9b7`), municipale 181.016 B (`30b2bb24a33e`), castello 259.548 B (`8d13d2a437b3`); hook 5 modelli, nessun errore. Sito `index-CloZo5YL.js` / `index-D0vw3OQF.css`.
- **E2E 203/203** (14 file, **8,4 min**, build di test 16:02; nessun file di test modificato); 15/15 unit; 50/50 worker; tsc 0; contrasto invariato (85/174/103/68/5; min 4,80/6,32).
- **CI**: run 29 (`cde8222`) **verde**; run 30 (`f1b1570`), 31 (`067640b`) e 32 (`7e53795`) **verdi**; **run 33 (`ebd79b1`, revisione 20) in corso**.
- **Storia deploy**: 11:31 → 11:42 → 13:40 `6f250c99` (rev17) → 14:30 `2a136890` → 14:45 `32d49ee7` (rev18) → 15:23 `5fd054b6` (rev19) → **16:01 `d584f3b8` (rev20)**.

### 24.3 Cosa resta

- **D6/P3**: torri +1,2 m, `roof:height`, fossato piatto, bounds manifest, metrica equirettangolare; **facciata Duomo sull'OBB** (≤ 2,2 m fuori footprint: noto e dichiarato); **torri separate** (feritoie Municipale 32–33 m, Ragione 7,1 m: atteso). **D1/D3** risolti in rev17; **D2/D4/D5** risolti in rev20.
- Restano P3 UI, O1 link credito (accettato), scoperta 3D, mappa 320×568; P3 sicurezza SEC-05/08–17; post-deploy: compressione GLB, 404/soft-404, quote Free, backup D1; conferma utente su privacy/notice; verifica su dispositivi fisici/Safari/Firefox/GPU reali; revisione visiva umana.
