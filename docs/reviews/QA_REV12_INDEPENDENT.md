# QA indipendente — revisione 12 (credito dati senza cerchio «i») e regressioni

**Audit:** qa-auditor (task board `task-8`) · **data:** 18/12/2026, 23:14–23:35 CET (Europe/Rome) · **build verificata:** `dist/` 18/12 **22:11** — `index-DAwiBQOT.js` 1.434.917 B, `index-nb7mav37.css` 112.737 B, `sw.js` 3.808 B, GLB 5 file 1.604.168 B (manifest: 23.700 tri) · **HEAD:** `5ad80ba` · **repo:** `/home/neokov/AULFER2/FERRARA_STUDY_MAP`.

## Metodo

- **Playwright standalone** (`import("@playwright/test").chromium`, Chromium 160.0.8195.19 headless, `--force-color-profile=srgb`), **nessuna** esecuzione di `npx playwright test`; script in `.tmp/audit-qa/*.mjs`, dati in `.tmp/audit-qa/out/*.json`, screenshot in `.tmp/audit-qa/shots/`.
- **Server:** la maggior parte delle misure su `http://127.0.0.1:8787` (build 22:11, sola lettura, service worker bloccato per evitare cache). Dopo ~23:25 il server 8787 non era più in ascolto (`curl → 000`, non per causa mia): le verifiche finali (focus/tastiera, link esterni, Info/tema, PWA offline, API voto/segnalazione/admin) sono state eseguite su un **server mio** su `127.0.0.1:8794` con `DATA_DIR=.tmp/audit-qa`, `ADMIN_TOKEN=auth-audit-token-1234567890`, stesso `dist/` 22:11.
- **Tempi:** misure reali alle 23:14–23:20 (dopo le 22:00 → tutte le sedi «Chiuso»). Per non dipendere dall'orario ho **simulato** con `page.clock.install`: **21:30** (prima scheda «Chiude presto», 4 closing-soon + 14 chiuse) su 18 viewport + 390/1440 scuro, e **10:30** (18 sedi «Aperto») su 320/390/768/1440. I valori di `sheetTop`/header sono identici nei tre orari.
- **Viewport:** i 16 richiesti + **667×375** e **2560×1440** = 18 viewport (per il punto 6). Tutti in chiaro e scuro (36 load reali), più 20 load simulati 21:30, 4 a 10:30, 19 loading, 19 errore, 3+2 toast/3D, 2 3D completi.
- **Contrasto:** (a) da token (vetro `rgba` composto su `--paper`, bianco, nero); (b) **sui pixel reali**: screenshot del solo credito con testo reso trasparente, luminanza di ogni pixel interno (esclusi bordo/angoli arrotondati: inset 8×4 px), confronto con il colore computed del testo; (c) il token `--paper`/colori sono quelli risolti dal browser.
- **Non rieseguiti** (vincoli/limiti): suite E2E 199 (vietato `npx playwright test`), `test:worker` 47, CI GitHub (run 8/9). Eseguiti: `npm run test:unit` **15/15**, verifica statica del conteggio test, build/hash/gzip, API su 8794.
- **Non verificato in questa passata** (dichiarato): zoom 200%, `prefers-reduced-transparency`, `prefers-contrast: more`/forced-colors, scan di contrasto DOM completo (home/dettaglio/Info/admin), UI di voto/segnalazione/admin (solo API + assenza richieste Turnstile), 3D offline, nome accessibile di *tutti* i controlli, Worker 47/47, CI.

## Esito in una riga

**Revisione 12 verificata e conforme; nessun difetto P0/P1/P2; regressioni non rilevate.** Solo rilievi **P3** (prevalentemente pre-esistenti o documentali). **Voto: 9,5/10 confermato.** Pubblicazione: pronta salvo autorizzazione Cloudflare; da riconciliare 3 numeri di documentazione e, se si vuole, i P3.

## 1. Nessun cerchio «i» e nessun popup

Contatori richiesti: `.maplibregl-ctrl-attrib`, `.maplibregl-ctrl-attrib-button`, `#map .maplibregl-ctrl-bottom-left button` / child, più `.maplibregl-ctrl-attrib-inner`, `.maplibregl-popup*`, `[role=dialog]`.

| Stato | Campione | attrib / button / inner | bottom-left button / child / html | popup / dialog |
| --- | --- | --- | --- | --- |
| **18 viewport × 2 temi** (reale) | 36 load | **0 / 0 / 0** | **0 / 0 / 0** | **0 / 0** |
| **3D attivo** (320, 390, 430, 768, 1440) | 5 | 0 | 0 | 0 |
| **Durante toast 3D** | 5 | 0 | 0 | 0 |
| **Loading** (stile ritardato 2,6 s) | 19 (18 + 390 scuro) | 0 | 0 | 0 |
| **Errore** (abort `tiles.openfreemap.org`) | 19 (18 + 390 scuro) | 0 | 0 | 0 |

- In tutti gli stati `#map .maplibregl-ctrl-bottom-left` è vuoto (0 figli, `innerHTML` lungo 0); i soli controlli MapLibre sono `top-right` (zoom in/out). `attributionControl: false` in `MapCanvas.tsx:105`, credito reso da `MapCanvas.tsx:477-483`.
- **Nessun popup** in nessuno stato; nessun `[role=dialog]` sulla mappa. Il click sul link del credito apre una **nuova scheda** (non un popup): verificato con tastiera su OSM → `https://www.openstreetmap.org/copyright`, `window.opener === null` (noopener).
- Evidenza: `credit-matrix-real.json`, `states-3d.json`, `loading-error.json` (campi `oldAttrib`).

## 2. Riga `.map-credit`

### 2.1 Struttura, link, stile (390 chiaro; identico in tutte le viewport)

- `role="note"`, `aria-label="Fonti dei dati cartografici"`; testo normalizzato: «© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap»; **un solo** `.map-credit` nel DOM; `pointer-events: auto`, `z-index: 3`, figlio di `.map-pane` (fratello di `#map`, non dentro `#map`).
- **3 link**, testi/href/target/rel esatti:

| testo | href | target | rel | box 390 | tabIndex | hit test centro |
| --- | --- | --- | --- | --- | --- | --- |
| © OpenStreetMap contributors | https://www.openstreetmap.org/copyright | _blank | noopener noreferrer | 164 × 14,84 | 0 | `a` ✓ |
| OpenMapTiles | https://openmaptiles.org/ | _blank | noopener noreferrer | 75 × 14,84 | 0 | `a` ✓ |
| OpenFreeMap | https://openfreemap.org/ | _blank | noopener noreferrer | 73 × 14,84 | 0 | `a` ✓ |

- Font: **11 px**, line-height 14,85 px, peso 500; `color rgb(76,68,61)` chiaro / `rgb(210,201,188)` scuro; vetro `rgba(255,253,250,.95)` / `rgba(32,30,27,.95)`, `backdrop-filter blur(14px) saturate(160%)`; bordo `--line`; radius 12 px; separatori `·` `aria-hidden` (opacity .65), non link.
- `max-width`: `calc(100% - 70px)` ≤359 px, `calc(100% - 14px)` ≥380 px, `min(380px, calc(100% - 110px))` in colonna → a 320 sta in 250 px, a 360 in 286, a 375 in 301; nessun testo tagliato (`clipped=[]`, `linkOut=[]`, `scrollWidth=clientWidth` in tutte le 36 misure).

### 2.2 Contrasto

| Metodo | Chiaro | Scuro | Min | Esito |
| --- | --- | --- | --- | --- |
| **Token** (vetro composto su `--paper`) | **9,36:1** | **10,20:1** | 9,36 | ≥4,5 ✓ |
| Token su bianco / nero (casi limite) | 9,40 / 8,41 | 8,83 / 10,32 | 8,41 | ≥4,5 ✓ |
| **Pixel reali** (sfondo vetro+mappa, 11 viewport) | **7,87–9,32** (min a 320; 390: 7,94; 768: 9,28; 1440: 9,30; 1920: 9,30; 2560: 9,32) | **10,14–10,59** (390: 10,59; 1440: 10,14; 2560: 10,17) | **7,87** | ≥4,5 ✓ |

- I link hanno lo stesso colore del testo (nessun colore diverso da verificare). Il valore dichiarato «9,3 / 10,2» corrisponde al **token su carta**; sui pixel reali il minimo è **7,87** (chiaro, 320: il vetro al 95% lascia trasparire la mappa) e **10,14** (scuro): sempre ampio margine AA. Evidenza: `pixel-contrast.json`, `shots/creditbg-*.png`.

### 2.3 Posizione, ingombri, sovrapposizioni (reale, chiaro; scuro identico in geometria)

Format: `x/y/w/h` (CSS px); `sheetTop` = `.sheet.y`, `hdr` = `.appbar.bottom`; `gapSheet` = `sheet.y − credit.bottom`; in colonna `right`/`bottom` = distanza dal bordo viewport; `ov` = sovrapposizioni del credito con foglio, intestazione, tabbar, controlli, zoom (e zoom-in), avviso, toast, brand, ricerca, POI, pannello — **escluso** il wrapper `.panel` in overlay (è `inset:0; pointer-events:none`, non un elemento visivo; il foglio è verificato a parte).

| Viewport | Modo | credito x/y/w/h | sheetTop | hdr | gapSheet / right,bottom | ov | prima scheda | pill |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 320×568 | overlay | 10 / 248,5 / 250 / 35,7 | 290,2 | 153 | **6** / – | 0 | 108/108 full | Chiuso |
| 360×640 | overlay | 10 / 304,3 / 286 / 35,7 | 346 | 213,3 | **6** / – | 0 | 106/106 full | Chiuso |
| 375×667 | overlay | 10 / 331,3 / 301 / 35,7 | 373 | 226,3 | **6** / – | 0 | 106/106 full | Chiuso |
| 390×844 | overlay | 10 / 523,2 / 350 / 20,8 | 550 | 226,3 | **6** / – | 0 | 106/106 full | Chiuso |
| 400×800 | overlay | 10 / 479,2 / 350 / 20,8 | 506 | 226,3 | **6** / – | 0 | 106/106 full | Chiuso |
| 412×915 | overlay | 10 / 594,2 / 350 / 20,8 | 621 | 226,3 | **6** / – | 0 | 106/106 full | Chiuso |
| 413×915 | overlay | 10 / 594,2 / 350 / 20,8 | 621 | 226,3 | **6** / – | 0 | 114/114 full | Chiuso |
| 414×896 | overlay | 10 / 575,2 / 350 / 20,8 | 602 | 226,3 | **6** / – | 0 | 114/114 full | Chiuso |
| 430×932 | overlay | 10 / 611,2 / 350 / 20,8 | 638 | 226,3 | **6** / – | 0 | 114/114 full | Chiuso |
| 568×320 | colonna | 366 / 272,3 / 188 / 35,7 | 109 | 109 | – / 14, 12 | 0 | 142/142 full | Chiuso |
| 667×375 | colonna | 376,1 / 327,3 / 276,9 / 35,7 | 109 | 109 | – / 14, 12 | 0 | 142/142 full | Chiuso |
| 768×1024 | colonna | 416 / 976,3 / 338 / 35,7 | 231,3 | 231,3 | – / 14, 12 | 0 | 158/158 full | Chiuso |
| 844×390 | colonna | 480 / 357,2 / 350 / 20,8 | 109 | 109 | – / 14, 12 | 0 | 103/103 full | Chiuso |
| 1024×768 | colonna | 660 / 735,2 / 350 / 20,8 | 231,3 | 231,3 | – / 14, 12 | 0 | 114/114 full | Chiuso |
| 1280×800 | colonna | 916 / 767,2 / 350 / 20,8 | 231,3 | 231,3 | – / 14, 12 | 0 | 114/114 full | Chiuso |
| 1440×900 | colonna | 1076 / 867,2 / 350 / 20,8 | 231,3 | 231,3 | – / 14, 12 | 0 | 114/114 full | Chiuso |
| 1920×1080 | colonna | 1543 / 1046,7 / 363 / 21,3 | 232,4 | 232,4 | – / 14, 12 | 0 | 116/116 full | Chiuso |
| 2560×1440 | colonna | 2166 / 1387,7 / 380 / 40,3 | 237,0 | 237,0 | – / 14, 12 | 0 | 125/125 full | Chiuso |

- **Overlay:** credito sempre **6,0 px sopra il foglio** (arrotondato: 5,97–6,0); 2 righe (35,7 px) a 320/360/375; 1 riga (20,8 px) da 390; 320: 250 px di larghezza (10–260), 390: 350 (10–360); a 400+ resta 350. **Colonna:** ancorato in basso a destra, **14 px** dal bordo destro e **12 px** dal fondo; 2 righe a 568×320 (188 px), 667×375 (276,9), 768 (338), 2560 (380); 1 riga altrove (350–363 px).
- **Dentro la mappa:** `inside.pane = true`, `inside.mapRect = true`, `inside.viewport = true` in tutte le 36; overlay: `credit.y ≥ header.bottom` e `credit.bottom ≤ sheet.y` (dentro la fascia di mappa visibile); colonna: `credit.x ≥ panel.right`. **Nota DOM:** il credito è figlio di `.map-pane`, fratello di `#map`, non discendente di `#map` (`insideMapDom=false`): geometricamente dentro l'area mappa, non nel contenitore MapLibre. È la scelta corretta per una riga statica (i controlli MapLibre stanno dentro `#map`); nessun effetto negativo.
- **Sovrapposizioni:** **0** in tutte le 36 + 20 simulate (foglio, intestazione, tabbar, controlli, zoom, zoom-in, avviso, toast, brand, ricerca, POI). Verificato anche l'hit-test del centro di ogni link (colpisce `<a>`).
- **Overflow:** `document/body scrollWidth − clientWidth = 0/0` in tutte le 36 + simulate; nessun testo tagliato; `scrollWidth=clientWidth` del credito.
- **`sheetTop`/header reali vs dichiarati:** 320 → **290,17 / 153,0** (dich. 290/153); 390 → **550,0 / 226,3** (550/226); 768 e 1440 → **231,3 / 231,3** (231/231); 568×320 → **109,0 / 109,0** (109/109). Differenze solo di arrotondamento (+0,17/+0,3 px, dovute all'altezza reale del testo/font). Altri reali: 360→346/213,3; 375→373/226,3; 400→506; 412/413→621; 414→602; 430→638; 667×375→109; 844×390→109; 1024/1280→231,3; 1920→232,4; 2560→237,0. **Nessuna differenza sostanziale.**
- **313/414:** il salto card 412→413 (106 → 114 px a fine giornata; 106 → 114 con «Chiude presto») è il breakpoint `@media (max-width: 412px)` (`styles.css:528`), non un difetto: la prima scheda resta intera in entrambi i casi.

## 3. Toast 3D e credito

| Viewport | Modo | durante toast: credito | toast x/y/w/h | sovrapposizioni | dopo toast | credito dopo | esito |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 320×568 | overlay | **`display:none`** (0 visibile) | 57,6 / 227,1 / 204,8 / 55,1 | **0** (foglio 290,2; controlli; zoom; header; tabbar) | toast rimosso a **3,07 s** dal click | torna `flex`, 10/248,5/250/35,7; 0 ov | ✓ |
| 390×844 | overlay | **`display:none`** | 70,2 / 486,9 / 249,6 / 55,1 | **0** (foglio 550; attribuzione assente perché nascosta) | **2,99 s** | torna `flex`, 10/523,2/350/20,8; 0 ov | ✓ |
| 430×932 | overlay | **`display:none`** | 77,4 / 574,9 / 275,2 / 55,1 | **0** | **3,12 s** | torna `flex`, 10/611,2/350/20,8; 0 ov | ✓ |
| 768×1024 | colonna | **`flex` visibile**, 416/976,3/338/35,7 | 478,3 / 902,9 / 277,8 / 55,1 | **0** (gap verticale 18,3 px; controlli/zoom/foglio/header/tabbar ok) | **3,05 s** | visibile, 0 ov | ✓ |
| 1440×900 | colonna | **`flex` visibile**, 1076/867,2/350/20,8 | 1108 / 778,9 / 320 / 55,1 | **0** (gap verticale 33,2 px; zoom bottom 108; controlli x 440–504) | **3,24 s** | visibile, 0 ov | ✓ |

- Overlay: il credito sparisce per la durata del toast (`.app:has(.toast) .map-credit{display:none}`) e **torna nella stessa posizione**; in colonna resta visibile e il toast sta sopra senza coprirlo (`bottom:66px` vs credito a 12 px dal fondo, alto 20,8/35,7). A 320/430 il comportamento è identico a 390.
- Dopo il toast, con 3D ancora attivo: credito visibile, 0 sovrapposizioni; a 390 foglio a `peek` 550, header 226,3 → **323,7 px** di mappa visibile; pitch 57.
- Evidenza: `states-3d.json` (`overlay`, `column`).

## 4. Loading ed errore

### Loading (route `**/map-style*.json` ritardata 2,6 s) — 19 configurazioni (18 viewport + 390 scuro)

- In tutte: `data-map="loading"`, `.map-credit` **`display:none`** (0 crediti visibili), **1** `.map-status[role=status]` con «Caricamento della mappa…», **1** `.map-status-credit` con **3 link** (OpenFreeMap, OpenMapTiles, OSM — href/target/rel corretti), **nessun doppione** (`.map-credit` DOM = 1 ma nascosto; `.map-status-credit` = 1); vecchio controllo/popup = 0; overflow 0/0 in tutte; link tutti dentro l'avviso (`linkOut=[]`); nessuna sovrapposizione con foglio/header/tabbar/controlli.
- A `ready`: avviso e `.map-status-credit` spariscono, `.map-credit` torna visibile (`flex`, 1 solo), 0 vecchi controlli.
- **Rilievo P3:** a **320** l'avviso di caricamento (48–272 × 224,3–284,2) si sovrappone per **8 × 26,7 px** allo zoom-out (264–308 × 163–251, zona 207–251); a **360** per **2 × 30,8 px** (avviso 54–306 × 280,2–340 vs zoom 304–348 × 223–311). A 375 il bordo destro dell'avviso è 318,8 vs zoom 319 → 0,2 px, nessuna sovrapposizione. È transitorio (solo durante il caricamento, ~3 s con stile lento), lo zoom non serve finché la mappa non è pronta, e il centro dei pulsanti resta cliccabile; non riguarda il credito (nascosto). Non presente in errore (controlli/zoom nascosti). Vedi P3-1.

### Errore (abort `tiles.openfreemap.org`) — 19 configurazioni

- In tutte: `data-map="error"`; `.map-credit` **nascosto**; **1** `.map-status[role=alert]` con «Mappa non disponibile: controlla la connessione.», **1** `.map-status-credit` con «Dati:» + **3 link** (testi: OpenFreeMap, © OpenMapTiles, © OpenStreetMap contributors; href/target/rel esatti), **nessun doppione**; `.map-controls` e zoom nascosti; vecchio controllo/popup/dialog = 0; overflow 0/0; avviso dentro viewport; nessuna sovrapposizione con foglio/header/tabbar; nessun testo tagliato.
- **Errore 320:** avviso **12–308 × 163–286,7** (296 × 123,7), foglio a 290,2 → **gap +3,47 px**; **Riprova 77 × 44** (hit test centro = `button.map-status-retry`); overflow 0/0; 3 link dentro l'avviso. ✓
- **Recupero** (320 e 390, sbloccando le tessere e premendo Riprova): `data-map="ready"`, avviso e `.map-status-credit` spariscono, `.map-credit` visibile (1), 0 vecchi controlli. ✓
- Altri: 360/375/400–414 → avviso 12–328/420 × 236 (106,1); 430 → 91,8; 568×320 → 344,5–493,5 × 20–189,8; 667×375 → 376,8–570,2 × 20–158; 768 → 432–656; 844×390 → 476,9–721,7; 1024 → 540,2–862,8; 1280/1440 → 360 px larghi; 1920 → 990–1350; 2560 → 1310–1670. Tutti senza overflow e con Riprova ≥44 (77–84 × 44).
- Evidenza: `loading-error.json`, `shots/loading-*.png`, `shots/error-*.png`.

## 5. Regressioni verificate

### 5.1 Prima scheda, `sheetTop`/header (tutti gli orari)

- **Reale 23:15 (tutte «Chiuso»):** prima scheda **intera in 18/18 viewport** (108/108 a 320; 106/106 a 360–412; 114/114 a 413–430; 142/142 a 568×320/667×375; 158/158 a 768; 103/103 a 844×390; 114/114 a 1024–1440; 116/116 a 1920; 125/125 a 2560), nessun titolo/pillola fuori posto; `sheetTop`/header della tabella §2.3.
- **Simulato 21:30** (prima scheda «Chiude presto», 4 closing-soon + 14 chiuse): **18/18 intera** (320: 108/108; 360/375/390/400: **131/131** su body 133,4; 412: 106/106; 413/414/430: 114/114; 568×320/667×375: 142/142; 768: 158/158; 844×390: 123/123; 1024: 139/139; 1280/1440: 114/114; 1920: 142/142; 2560: 153/153); `sheetTop`/header **identici** al reale (320 290,2/153; 390 550/226,3; 768/1440 231,3; 568×320 109/109); credito sempre visibile, 0 sovrapposizioni; 390/1440 scuro idem. Coerente con la fix QA:107 (413+ 113,8; 412 105,8; 320 107,6).
- **Simulato 10:30** (18 sedi «Aperto»): 320 108/108, 390 106/106, 768 133/133, 1440 114/114; `sheetTop` invariato.
- **Nota:** dopo le 22:00 tutte le sedi sono «Chiuso»; senza simulazione non si sarebbe coperto lo stato «Chiude presto» (che è quello più stretto). Le misure reali sono state fatte alle 23:15; le simulate con `page.clock` dichiarate sopra.

### 5.2 Mappa 3D e monumenti

| Misura | 1440×900 | 390×844 | Atteso |
| --- | --- | --- | --- |
| pitch / bearing / zoom | **57° / −21° / 15,2** | **57° / −21° / 15,2** | 57 / −21 / ≥15,2 ✓ |
| `#map[data-pitch]` / `aria-pressed` | `57` / `true` | `57` / `true` | ✓ |
| `building-3d` visibilità / edifici | `visible` / **276** | `visible` / **184** | 276 / 184 ✓ |
| `__fsmLandmarks` | `{ready:true, count:5, error:null}`; ids: castello-estense, cattedrale-san-giorgio, palazzo-diamanti, palazzo-della-ragione, palazzo-municipale | idem | 5 modelli ✓ |
| layer `landmarks-3d` | presente (custom, 3D) | presente | ✓ |
| on/off pixel (setVisible false, 700 ms) | **3.412 px** | **2.576 px** | §15/§16: 3.716 / 2.763 (−8,2% / −6,8%; vedi P3-4) |
| on/on2 (stabilità) | **0 px** | **0 px** | 0 ✓ |
| on → off (pulsante) | pitch 0, bearing 0, edifici 0, layer `none`, hook `null`, pressed false | idem | ✓ |
| riaccensione | ready true, count 5, pitch 57 | idem | ✓ |
| errori | pageerror 0, console error 0 | 0 / 0 | 0 ✓ |

- 3D attivo anche a 320/430/768: hook ready/count 5; dopo assestamento edifici 166 (320), 195 (430), 198 (768), 276 (1440), 184 (390); durante il toast i conteggi sono più bassi (155–224) perché le tessere 3D stanno ancora arrivando — a toast finito tornano ai valori attesi.
- On/off pixel: differenza inferiore ai valori di §15/§16 (3.716/2.763) nonostante on/on2 = 0; probabile differenza di timing/cattura (non ho misurato i centroidi né le regioni per monumento). I 5 modelli sono presenti, visibili e stabili; il numero va riconciliato o dichiarato come intervallo (P3-4).
- Evidenza: `states-3d.json`, `shots/3d-on-*.png`, `3d-toast-*.png`.

### 5.3 Tema

- 18 viewport × **chiaro/scuro** automatici: credito con colori/token corretti (chiaro: testo 76,68,61 su vetro chiaro; scuro: 210,201,188 su vetro scuro), geometria identica, 0 errori; mappa ricreata al cambio (nessun errore console).
- Info → **Scuro**: `data-theme="dark"`, `localStorage.fsm-theme="dark"`, mappa ricreata e `ready`; dopo reload resta scuro, `data-map="ready"`, credito `flex`. Pulsanti «Automatico/Chiaro/Scuro» con `aria-pressed` corretto (Automatico premuto all'inizio). Host richiesti: solo `127.0.0.1` + `tiles.openfreemap.org` (nessuna richiesta a `challenges.cloudflare.com`).

### 5.4 PWA

- `dist/sw.js`: **25 voci** in `precacheAndRoute` (confermato contando `url:"…"`); ma solo **22 risorse uniche**: `manifest.webmanifest`, `favicon.svg`, `apple-touch-icon.png` compaiono **due volte** (includeAssets + glob). La cache reale `workbox-precache-v2` contiene **22 chiavi**; più `fsm-map-tiles` (8 tessere/font al primo caricamento). **Offline:** reload con `context.setOffline(true)` → appbar, tabbar, brand presenti, **18 card**, `data-map="ready"`, credito `flex`, 0 pageerror. Offline 3D non testato (GLB/Three sono in cache runtime, non precache).
- Rilievo P3-3: la dicitura «precache 25 voci» è vera come voci della lista, ma le risorse distinte sono 22; README:40/QA:22 potrebbero dire «25 voci (22 risorse uniche)». Nessun impatto funzionale. Evidenza: `quick.json`, cache elencata in `cache.mjs`.

### 5.5 Accessibilità, focus, link esterni

- **Tab da inizio pagina (390, chiaro):** 1 canvas mappa → 2 zoom-in → 3 zoom-out → **4–6 i tre link del credito** → 7 posizione → 8 3D → 9 FIT → 10 ricerca → 11–15 chip → 16 maniglia foglio. I 3 link del credito sono raggiungibili da tastiera, `:focus-visible` attivo, **outline computed `solid 2px rgb(154,59,38) offset 2px`** (il CSS dichiara 2.5 px; il browser lo computa 2 px, come già in §15/§16) su tutti e 3 (`creditFocusVisibleCount=3`), nessun link saltato.
- **Link esterni:** tutti i 9 `a[target=_blank]` della pagina Info hanno `rel` con `noopener`; 0 `javascript:`; `h1` unico («Ferrara Study Map»); overflow 0. Credito: attivazione con **Invio** sul link OSM → nuova scheda `https://www.openstreetmap.org/copyright`, `window.opener === null`; 0 richieste a `challenges.cloudflare.com`.
- **Nomi:** l'ordine di Tab mostra nomi accessibili per zoom («Zoom in»/«Zoom out»), controlli («Mostra la mia posizione», «Vista 3D degli edifici», «Inquadra tutte le sedi»), maniglia («Espandi il pannello»), chip; credito `role=note` + `aria-label`; non ho rifatto l'audit completo dei nomi su tutte le rotte.
- **Canvas:** `.maplibregl-canvas:focus-visible { outline: none }` e computed `none 3px` — il canvas è la prima fermata Tab ma non ha indicatore di focus. È **eccezione documentata** in `a11y.spec.ts:294-296` («scelta grafica»), pre-esistente e non introdotta dalla revisione 12; la segnalo come P3-6 (WCAG 2.4.7).
- **Contrasto:** oltre al credito (§2.2), non ho rifatto lo scan DOM completo (home/dettaglio/Info/admin/errore). Il pixel reale del credito (min 7,87) è la misura nuova; i valori dichiarati 9,3/10,2 sono confermati come token.
- **Non verificati:** `prefers-reduced-transparency`, `prefers-contrast: more`, forced-colors, zoom 200%, screen reader/axe.

### 5.6 Voto, segnalazione, admin (server 8794, stesso dist; risposte API)

- `GET /api/health` 200; `GET /api/ratings/biblioteca-lettere` senza device 400 (atteso); `POST /api/ratings` score 7.5 → 200; `GET` con device → `{mine:7.5, count:1, average:7.5}`.
- `POST /api/reports` senza token Turnstile → **200** («Segnalazione ricevuta (#1)…»): è il comportamento atteso in build locale senza site key (il widget non esiste, nessuna richiesta a challenges.cloudflare.com; il server non richiede token). `GET /api/ratings` ecc. restano coerenti.
- Admin: `GET /api/admin/reports` senza auth → 401; `POST /api/admin/session` token errato → 401; token corretto → 200 + `Set-Cookie: fsm_admin=1; Path=/; HttpOnly; SameSite=Strict; Max-Age=3600`; lista con Bearer → 200 e contiene la segnalazione; `POST /api/admin/reports/1 {status:"accepted"}` → 200; `pending` non la contiene più, `accepted` sì.
- **Non verificata in questa passata la UI** di voto/segnalazione/admin (slider, form, login/pagina admin): coperta dalla suite esistente (`detail.spec.ts`, `admin.spec.ts`); qui ho verificato API + assenza Turnstile + richieste di rete. Evidenza: `api.json`.

### 5.7 Build, test, codice

- **Build:** `dist` 22:11; `index-DAwiBQOT.js` **1.434.917 B**, `index-nb7mav37.css` **112.737 B**; **gzip -6 = 395.150 / 19.218 B** (identici ai dichiarati; `gzip -9` = 394.018 / 19.087). GLB 5 file = **1.604.168 B** (manifest 23.700 tri). `sw.js` 3.808 B, precache 25 voci / 22 uniche.
- **Unit:** `npm run test:unit` → **15/15 pass**, 0 fail.
- **Conteggio test (statico):** 13 file; 93 test non-api (responsive 42 = 16 viewport × 2 + 10; più 51 degli altri) × 2 profili (`mobile`, `desktop`) + 13 `api` = **199**, coerente con `playwright.config.ts` (3 progetti) e con l'etichetta CI. **Non eseguiti** E2E 199 né Worker 47 in questa passata (vincolo); CI run 8/9 non ricontrollate.
- **Codice:** la regola CSS morta per il vecchio cerchio è ancora presente in `src/styles.css:363-365` (`:root[data-theme="dark"] #map .maplibregl-ctrl-attrib…`): nessun elemento la matcha, nessun effetto; già segnalata come D2 in §16. P3-5.
- **Repo:** HEAD `5ad80ba`; `dist` 22:11. Al momento dell'audit il worktree aveva modifiche non mie (11 file di documentazione + `FERRARA_STUDY_MAP_CHECKLIST.md`, `MASTER_REVIEW.md`, `README.md`, `docs/*`; untracked `scripts/perf-audit.mjs`, `scripts/verify-deploy.mjs`). Non ho toccato né committato nulla oltre a questo report; `README:224` ora dice correttamente «13 file, 199 test» (D1 di §16 chiuso).

## 6. Cose non coperte dai test esistenti / extra

Verificate in questa passata:
1. **1920×1080 e 2560×1440** per il credito (non in `attribution.spec`, che copre 390/768/1440): 1920 → 1543–1906 × 1046,7–1068 (363×21,3; right 14, bottom 12; 0 ov; scheda 116/116); 2560 → 2166–2546 × 1387,7–1428 (380×40,3, 2 righe; right 14, bottom 12; 0 ov; scheda 125/125).
2. **844×390 e 667×375** (non in `attribution.spec`): 844×390 → 480–830 × 357,2–378; 667×375 → 376,1–653 × 327,3–363; entrambi in colonna, 0 sovrapposizioni (controlli a sinistra, zoom in alto a destra), 0 overflow, scheda intera (103/103, 142/142).
3. **Focus ring e navigazione da tastiera sui link del credito** (non in `attribution.spec`): ordine Tab 4–6, outline 2px brick offset 2, Invio → nuova scheda con `opener=null` (§5.5).
4. **Stato «Chiude presto» sulla prima scheda** (simulato 21:30) su tutte le 18 viewport + 390/1440 scuro: scheda intera ovunque, `sheetTop`/header invariati; 320: 108/108, 360–400: 131/131, 412: 106/106, 413+: 114/114 (§5.1).
5. **Contrasto sui pixel reali** del credito (non solo token): min 7,87 chiaro / 10,14 scuro (§2.2).
6. **PWA offline + cache reale**: 22 chiavi precache (25 voci, 3 duplicate), 8 tessere in `fsm-map-tiles`, offline con 18 card e mappa `ready` (§5.4).
7. **Stati loading/errore su 18 viewport**: 0 cerchio «i», 0 popup, credito nell'avviso, Riprova 77×44, recupero; unico rilievo: avviso loading vs zoom a 320/360 (P3-1).
8. **API voto/segnalazione/admin** su DB fresco + cookie HttpOnly/SameSite/Path + moderazione reale + assenza Turnstile (§5.6).

Non coperte (dichiarate): zoom 200%, `prefers-reduced-transparency`, alto contrasto/forced-colors, scan contrasto DOM globale, UI voto/segnalazione/admin, 3D offline, worker 47/47, E2E 199, CI.

## 7. Difetti (P0–P3) con evidenza

| # | Gravità | Difetto | Evidenza | Impatto / nota |
| --- | --- | --- | --- | --- |
| **P0** | — | **Nessuno** | — | — |
| **P1** | — | **Nessuno** | — | — |
| **P2** | — | **Nessuno** | — | — |
| **P3-1** | basso (transitorio, 320/360) | **Avviso di caricamento sopra lo zoom-out**: 320 → 8×26,7 px di sovrapposizione (avviso 48–272 × 224,3–284,2 vs zoom 264–308 × 163–251); 360 → 2×30,8 px. A 375+ nessuna. In errore non avviene (zoom nascosto). Non riguarda il credito (nascosto). | `loading-error.json` (`overlaps.statusZoom`; `statusRect`, `boxes.zoom`); `flows` | Solo durante caricamento lento; centro dei pulsanti zoom resta libero; nessun blocco. Suggerimento: `max-width` dell'avviso a ≤360 o alzare l'avviso sopra lo zoom. Pre-esistente, non regressione rev12. |
| **P3-2** | basso (a11y/touch) | **Link del credito alti 14,84 px** (164×14,84; 75×14,84; 73×14,84) → sotto i 24×24 di WCAG 2.5.8; l'esenzione «inline» è discutibile perché separati da `·`. Focus ring 2 px, contrasto ≥7,87, larghezze 73–164. | `credit-matrix-real.json` → `links[].rect`; `quick.json` focus | Già O1 in §16; non bloccante; eventuale `padding` verticale/min-height 24 (o 44 su touch) se si vuole applicare lo standard anche ai link. |
| **P3-3** | basso (doc) | **«Precache 25 voci» = 22 risorse uniche**: `manifest.webmanifest`, `favicon.svg`, `apple-touch-icon.png` sono duplicati nella lista di `sw.js` (includeAssets + glob); cache reale 22 chiavi. Offline ok. | `dist/sw.js`; `cache.mjs` output; `quick.json`; README:40, QA:22 | Nessun impatto funzionale; correggere la dicitura in doc («25 voci, 22 risorse uniche») o deduplicare in `vite.config.ts` (non ora). |
| **P3-4** | basso (doc/misura) | **Pixel 3D on/off** misurati **3.412** (1440) e **2.576** (390) vs **3.716 / 2.763** di §15/§16 (−8,2% / −6,8%); on/on2 = 0, 5/5 modelli, hook ok, 0 errori. | `states-3d.json` → `pixelsOn`, `pixelsOn2`; `shots/3d-on-1440.png`, `3d-on-390.png` | Differenza di metodo/timing (non ho misurato centroidi/regioni); i modelli ci sono e sono stabili. Riconciliare il numero nei doc o dichiarare un intervallo. |
| **P3-5** | basso (pulizia) | **CSS morto** `src/styles.css:363-365`: regola scura per `.maplibregl-ctrl-attrib.maplibregl-compact .maplibregl-ctrl-attrib-button` (controllo rimosso); nessun match, nessun effetto. | `styles.css:363-365`; `credit-matrix` (0 elementi attrib) | Già D2 in §16; rimuovere o correggere la frase in QA:539. |
| **P3-6** | basso (a11y, pre-esistente) | **Canvas mappa senza indicatore di focus**: `.maplibregl-canvas:focus-visible { outline: none }`; prima fermata Tab, computed `outline none 3px`. | `quick.json` focus[0]; `styles.css:235-236`; `a11y.spec.ts:294-296` | Eccezione dichiarata («scelta grafica»), non rev12; WCAG 2.4.7 discutibile. Se si vuole chiudere: outline visibile su `#map:focus-within` o `canvas:focus-visible`. |
| **P3-7** | basso (processo) | **Worktree non pulito**: 11 file doc modificati (non miei) + 2 script untracked; HEAD `5ad80ba`; `dist` 22:11. | `git status --short` | Igiene pre-push: committare/valutare le modifiche pendenti prima della pubblicazione. |
| **P3-8** | ambiente | **8787 non in ascolto** dopo ~23:25 (curl 000); verifiche finali su 8794 con lo stesso `dist/` 22:11. | `curl 127.0.0.1:8787 → 000`; `server2.log` | Nessun impatto sul prodotto; il server 8794 è mio (nessuna modifica a 8787 né a `dist/`). |

Nessun difetto trovato su: cerchio «i»/popup, link del credito (testi/href/target/rel), posizione/ingombri/sovrapposizioni/overflow del credito, `sheetTop`/header, prima scheda, toast overlay/colonna, loading/errore (credito nell'avviso, no doppioni, Riprova), 3D (57°/−21°/15,2; 276/184; 5 monumenti; on/off; 0 errori), tema, PWA offline, focus/keyboard del credito, link esterni Info, API voto/segnalazione/admin.

## 8. Esito per gli 8 criteri e voto

| Criterio | Voto | Motivazione (misure mie) |
| --- | --- | --- |
| Design | **9,5** | Riga di credito coerente col vetro, 3 link leggibili, 2 righe solo dove serve; nessuna sovrapposizione in 18 viewport × 2 temi; 6 px sopra il foglio; colonna a 14/12 px. |
| Mappa / 3D | **9,5** | 57°/−21°/15,2; **276/184** edifici; **5/5** monumenti; on/off 3.412/2.576 px, on/on2 = 0; 0 errori; unica nota: numeri pixel diversi da §15/§16 (P3-4). |
| UX | **9,4** | Toast: credito nascosto in overlay e ripristinato, visibile in colonna, 0 overlap; loading/errore: credito nell'avviso, Riprova 77×44, recupero; P3-1 (avviso loading sopra lo zoom a 320/360). |
| Responsive | **9,5** | 18 viewport (320→2560, 667×375, 844×390, 568×320): 0 overflow, 0 overlap, prima scheda intera in tutti gli orari (Chiuso/Chiude presto/Aperto), `sheetTop`/header invariati; 412/413 = breakpoint noto. |
| Contrasto | **9,5** | Pixel reali **7,87–9,32** chiaro / **10,14–10,59** scuro; token 9,36/10,20; link stesso colore; min 7,87 ≥ 4,5. Scan DOM completo non rifatto. |
| Accessibilità | **9,3** | Credito nel Tab 4–6, focus ring 2 px brick su 3/3, Invio → nuova scheda noopener, ruoli/etichette; P3-2 (target 14,84 px), P3-6 (canvas senza focus ring, dichiarato); non testati screen reader/axe/forced-colors. |
| Codice / test | **9,4** | Build/hash/gzip -6 identici; unit **15/15**; conteggio statico **199** coerente con 3 profili; API ok; P3-5 CSS morto; E2E/worker/CI non rieseguiti in questa passata. |
| Documentazione | **9,0** | README:224 corretto (13/199); restano P3-3 (25 voci vs 22 uniche), P3-4 (pixel 3D), P3-7 (worktree pendente); §16 per il resto coerente con le mie misure (posizioni, contrasto token, link, toast, errore). |

**Voto complessivo: 9,5/10** (confermato; P0/P1/P2 = 0; solo P3). La revisione 12 raggiunge l'obiettivo del committente: **nessun cerchio «i» né controllo attribuzione MapLibre in nessuno stato**, credito statico sempre presente con i **3 link obbligatori** e contrasto reale ≥7,87:1; nessuna regressione rilevata su 3D, tema, PWA, focus, link esterni, API.

## 9. Cosa manca per pubblicare

1. **Autorizzazione Cloudflare** (deploy/DB remoto/segreto): nulla è stato deployato né verificato in remoto; è l'unico blocco reale alla pubblicazione (come già in §15/§16).
2. **Commit delle modifiche pendenti** (P3-7): 11 file doc + 2 script untracked non miei; allineare HEAD e `dist` 22:11 prima del push.
3. **Riconciliare 3 numeri doc** (P3-3, P3-4; P3-5 se si tocca `src/`): «25 voci / 22 risorse uniche», pixel 3D on/off (o intervallo), regola CSS morta.
4. **Opzionali P3**: P3-1 (avviso loading vs zoom a 320/360), P3-2 (target link credito ≥24 px), P3-6 (focus canvas); nessuno bloccante.
5. **Copertura non rieseguita da me**: suite E2E 199, worker 47/47, CI run 8/9, UI voto/segnalazione/admin, zoom 200%, reduced-transparency, alto contrasto, 3D offline; per il via libera finale conviene una run E2E/worker sulla build 22:11 (già verde nelle run del lead e del revisore §16) e, se si vuole, uno smoke su device reale.

## Appendice — artefatti (in `.tmp/audit-qa/`, non versionati)

- Script: `lib.mjs`, `credit-matrix.mjs`, `pixel-contrast.mjs`, `states-3d.mjs`, `loading-error.mjs`, `quick.mjs`, `api.mjs`, `cache.mjs`, `extract.mjs`.
- Dati: `out/credit-matrix-{real,sim2130,sim1030}.json`, `out/pixel-contrast.json`, `out/states-3d.json`, `out/loading-error.json`, `out/quick.json`, `out/api.json`.
- Screenshot: `shots/full-*.png` (18 viewport chiave chiaro/scuro + 21:30), `shots/credit-*.png`, `shots/creditbg-*.png`, `shots/loading-*.png`, `shots/error-*.png`, `shots/3d-on-*.png`, `shots/3d-toast-*.png`, `shots/pwa-offline-390.png`.
- Server audit: 8794 (`DATA_DIR=.tmp/audit-qa`, `ADMIN_TOKEN=auth-audit-token-1234567890`), log `.tmp/audit-qa/server2.log`; 8787 non modificato; `dist/` non modificato.

---

*QA indipendente — qa-auditor, 18/12/2026 23:35 CET. Nessun commit/push; nessuna modifica a `src/`, `tests/`, `functions/`, `public/`, `vite.config.ts`, `wrangler.toml`, `package.json`, `dist/`; unico file scritto nel repo: `docs/reviews/QA_REV12_INDEPENDENT.md`.*
