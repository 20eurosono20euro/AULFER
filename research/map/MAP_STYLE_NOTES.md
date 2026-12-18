# Stile cartografico e vista 3D — note tecniche

Documento di riferimento per lo stile della mappa introdotto nel restyling del 18 dicembre 2026. File coinvolti:

- `public/map-style.json` — stile MapLibre completo (54 layer; 61 nell istanza con i 7 layer applicativi aggiunti a runtime), servito da `/map-style.json` e precacheato.
- `src/lib/mapStyle.ts` — URL dello stile, attribuzione, colori di stato, colori delle etichette, cielo.
- `src/lib/map3d.ts` — estratto del layer `building-3d`, luce, cielo e funzione `setThreeD`.
- `src/components/MapCanvas.tsx` — sorgenti GeoJSON di sedi/POI/utente, marker, etichette, controlli, toggle 3D.

## 1. Obiettivo e vincoli

La mappa doveva sembrare una mappa moderna e curata (riferimento: Apple Mappe) restando **gratuita, senza chiavi e senza servizi a pagamento**. Lo stile pubblico `liberty` di OpenFreeMap (scaricato in `research/liberty-style.json`) è servito come base di partenza per capire quali layer e proprietà esistono nei dati OpenMapTiles, ma la tavolozza e la gerarchia sono state riscritte.

Vincoli rispettati:

- **Nessuna chiave API**: le tessere vettoriali arrivano da `https://tiles.openfreemap.org/planet` (OpenFreeMap), i glifi da `https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf`.
- **Nessuna dipendenza da sprite**: i simboli non usano immagini esterne; i POI generici sono puntini, i nostri POI e le nostre sedi sono layer `circle`/`symbol` aggiunti a runtime.
- **Attribuzione**: OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors, sempre presente nel controllo in basso (compresso a icona «i» sugli schermi piccoli, espandibile al tocco).
- **CSP invariata**: `connect-src`, `img-src` e `font-src` consentono solo `tiles.openfreemap.org` oltre a `self`.

## 2. Palette cartografica

| Elemento | Colore | Note |
| --- | --- | --- |
| Terra / sfondo | `#f8f4ec` | identico alla carta dell interfaccia (`--paper #f8f4ed`) |
| Aree residenziali | `#f3ede2` | opacità crescente con lo zoom (0 → 0,5) |
| Aree scolastiche/universitarie | `#f0ecde` | |
| Parchi | `#dce7cf` | bordo `#c9d8ba` |
| Bosco / macchia | `#dde8d1` | |
| Prato / prato stabile | `#e9eedd` | |
| Acqua | `#c2dbe6` | corsi d acqua `#c2dbe6` con spessore 0,8→2,8 px; etichette `#4a6673` su alone `#f0f5f7` (5,56:1) |
| Edifici (2D) | `#ede5d8` | bordo `#e0d6c6` a 0,4–0,7 px; opacità 0→0,95 tra zoom 13,6 e 16 |
| Edifici (3D) | `#e9dfce` → `#cfc0a9` | gradiente per zoom; opacità 0,94; altezza `render_height` |
| Strade principali | `#fffefb`, cordolo `#e8dccb` | spessore 0,9→11 px |
| Strade secondarie | `#ffffff`, cordolo `#e9dfd2` | spessore 0,7→8,6 px |
| Strade minori | `#ffffff`, cordolo `#ece3d8` | spessore 0,5→7,4 px |
| Strade di servizio | `#fdfbf7`, cordolo `#efe7dd` | da zoom 14 |
| Sentieri | `#d8cfc3` | tratteggio morbido |
| Ferrovie | `#f8f4ec` su cordolo `#cec7ba` | effetto binario a tratti |
| Etichette stradali | principali `#665a4d` (6,58:1 su `#fffdf6`), secondarie `#6b5f52` (6,10:1) | colori scuriti il 18/12/2026 per superare 4,5:1 |
| Etichette parchi | `#566b4e`, alone `#eff5e9` (5,24:1) | corsivo |
| Etichette POI | `#6d6155`, alone `#fffdf6` (5,91:1) | |
| Etichette quartieri | `#6a5d50`, maiuscolo, spaziatura 0,1 (6,26:1) | |

Rispetto alla base `liberty` (acqua `#9ebdff`, verde `#d8e8c8`, strade `#fea`/`#fc8`) la saturazione è stata ridotta e i toni spostati verso il caldo; il risultato è una mappa «muta» su cui i segnaposto dell app (verde/ambra/grigio/blu ardesia) e il terracotta dell interfaccia risaltano senza competere con lo sfondo.

## 3. Gerarchia e leggibilità

- Le etichette sono in italiano quando il dato `name:it` esiste (`coalesce(name:it, name)`).
- `symbol-sort-key` per rango: prima i luoghi importanti.
- I POI generici di OpenMapTiles sono filtrati a 25 classi (attrazioni, musei, biblioteche, università, ospedali, parchi, fermate…) e ai ranghi 1–6: niente negozi o ristoranti che affollino la mappa. Sul centro di Ferrara a zoom 14,1 ne vengono disegnati circa 250 come puntini da 2 px, opacità 0,9.
- Le etichette dei POI generici compaiono da zoom 14,6; i nostri 4 POI (Duomo, Castello, Stazione, Lidl) sono sempre etichettati da zoom 12,8.
- Le etichette delle 18 sedi compaiono da zoom 13,7 (prima: 14,9), con collision detection: a zoom 14,1 sul desktop se ne leggono 11 su 15 visibili, le altre restano raggiungibili dal marker e dall elenco.
- I colori dei marker sono allineati ai token di stato dell interfaccia: `#17603f` (aperto), `#7a5200` (chiude presto), `#675e56` (chiuso), `#47546a` (da verificare / scaduto).
- Lo zoom nativo e i controlli applicativi sono raggruppati in alto: nessuno copre l intestazione, il foglio, l attribuzione o l avviso di caricamento (verificato su 16 viewport, vedi `docs/QA.md`).

## 4. Vista 3D

La vista 3D è una funzione richiesta esplicitamente dal committente e **funziona davvero**, non è un abbozzo:

1. Il layer `building-3d` (`fill-extrusion`) è presente nello stile con `fill-extrusion-height` da `coalesce(render_height, 10)`, `fill-extrusion-base` da `coalesce(render_min_height, 0)`, `fill-extrusion-opacity` 0,93, `minzoom` 14, `visibility: none` di default.
2. Al `load`, `MapCanvas` chiama `applySceneTuning` (luce e cielo) e poi nasconde `building-3d`: la mappa parte in pianta.
3. Il pulsante con l icona a strati (`.map-controls`, `aria-pressed`) chiama `setThreeD`:
   - se lo zoom è sotto 15,2 porta la camera a zoom 15,2 (sotto zoom 14 gli edifici non esistono nei dati);
   - inclina a **pitch 57°** con **bearing −21°** (ricetta OpenFreeMap), durata 620 ms (0 ms con «riduci il movimento»);
   - rende visibile `building-3d` e abilita rotazione con trascinamento;
   - al secondo tocco riporta pitch e bearing a 0, nasconde il layer e disabilita la rotazione.
4. Cielo e luce: `sky-color #c9dceb`, `horizon-color #f5f2ea`, `fog-color #ebeeef`; luce direzionale `intensity 0.82`, colore `#fff6e8`.
5. Colore degli edifici in 3D: `#cfc6b8` con opacità 0,94 (applicato da `map3d.ts`).

### Verifica (18 dicembre 2026, build `dist/`, Chromium headless, rete attiva; misure ripetute dopo le correzioni della revisione)

| Stato | Pitch | Bearing | Layer `building-3d` | Edifici disegnati | `#map[data-pitch]` |
| --- | --- | --- | --- | --- | --- |
| Iniziale (2D) | 0° | 0° | `none` | 0 | `"0"` |
| Dopo un tocco su «Vista 3D» (1440×900) | 57° | −21° | `visible` | 276 | `"57"` |
| Dopo il secondo tocco | 0° | 0° | `none` | 0 | `"0"` |

Sul telefono (390×844) il foglio parte da `peek` (232 px): sheetTop 550, mappa visibile **324 px** sotto l intestazione; attivando il 3D lo snap resta `peek`, la camera va a 57°/−21° e vengono disegnati 184 edifici; un toast sopra il foglio (y 468–542) spiega come ruotare. Il pulsante ha l etichetta visibile «3D» (64×44, `aria-pressed`).

### Edifici 3D: rampa per altezza, luce e tema scuro (revisione 5)

- **Rampa**: `fill-extrusion-color` non è più un colore piatto ma un'espressione `interpolate` su `render_height` (metri): chiaro `0 #efe5d3 → 10 #e4d7c1 → 22 #d6c4a9 → 38 #c6b191`; scuro `0 #3b352e → 12 #4b4339 → 26 #5c5244 → 42 #6c604f`. `fill-extrusion-vertical-gradient: true`. Altezze e basi restano `render_height`/`render_min_height` di OpenMapTiles.
- **Luce/cielo**: intensità 0,90 con colore `#fff6e8` (chiaro) e 0,72 con `#ffe6c6` + cielo notturno (`#0f1720`, orizzonte `#26292c`, foschia `#191b1d`) nel tema scuro.
- **Gesti**: il trascinamento col mouse ruota con **Ctrl + trascina** o **tasto destro**; la tastiera usa **Maiusc + frecce**; il touch due dita. `Maiusc + trascina` NON ruota (il vecchio toast lo citava per errore: corretto in «Ctrl + trascina»). `dragRotate` è attivo solo in 3D.
- **Toast**: compare sopra il foglio; in colonna è in basso a destra dentro la mappa per non coprire i controlli (568×320: toast x 371–556, controlli 284–348). Edifici: 276 (1440×900), 198 (768×1024), 184 (390×844), 166 (320×568), 149 (844×390), 76 (568×320).
- **Test**: `tests/e2e/three-d.spec.ts` (6 test × 2 profili) + i 2 test in `responsive.spec.ts`; dettagli in `docs/QA.md` §12.

### Stile scuro (`map-style-dark.json`)

Generato da `scripts/build-map-style-dark.mjs` a partire dallo stile chiaro: stessi 54 layer, filtri, font e sorgenti; cambiano solo i colori (fondo `#191815`, acqua `#1c2f37`, parchi `#1f2b1e`, edifici `#2a2621`/`#3a352e`, strade `#3b352d → #5a4a32`, etichette crema con alone `#1a1916` — 8,24–14,93:1). Anche `sky`/`light` del JSON sono notturni; a runtime `applySceneTuning(map, true)` li riallinea. I marker e le etichette applicative usano `MARKER_PALETTES.dark`; le icone native MapLibre vengono schiarite via CSS. Rigenerare con `node scripts/build-map-style-dark.mjs` dopo ogni modifica allo stile chiaro.

La verifica automatica è in `tests/e2e/three-d.spec.ts` e `tests/e2e/responsive.spec.ts` (`mappa 3D: attivazione reale`): legge `window.__fsmMap` (istanza MapLibre esposta solo per QA, nessun dato utente) e `#map[data-pitch]`, e controlla anche la visibilità del layer e il numero di edifici disegnati. I test vengono saltati con motivazione esplicita se `tiles.openfreemap.org` non è raggiungibile dalla macchina di test; con rete attiva passano.

Limite dichiarato: non è stato provato su GPU/telefoni reali; le prestazioni 3D su dispositivi modesti non sono state misurate (vedi `docs/QA.md`, «Limiti»).

## 5. Come si modifica

- **Colori** dello stile: `public/map-style.json` (blocchi `paint` dei layer). Le anteprime dei token sono anche in `metadata["map-style:palette"]`.
- **Colori dei marker/etichette**: `src/lib/mapStyle.ts` (`STATUS_COLORS`, `POI_COLOR`, `LABEL_INK`, `LABEL_HALO`, `APPLE_SKY`, `MARKER_PALETTES` per chiaro/scuro). Devono restare coerenti con i token CSS `--open`, `--soon`, `--closed`, `--unknown`.
- **Cielo/luce/3D**: `src/lib/map3d.ts` (`SKY_SPEC`, `DARK_SKY_SPEC`, `LIGHT_SPEC`, `DARK_LIGHT_SPEC`, `BUILDING_RAMP_LIGHT/DARK`); `MapCanvas` chiama `applySceneTuning(map, theme === "dark")` dopo il load. **Stile scuro**: `scripts/build-map-style-dark.mjs` → `public/map-style-dark.json` (non modificare a mano il JSON scuro: rigenerarlo).
- **Marker**: layer `venues-halo`, `venues-points`, `venues-labels`, `pois-points`, `pois-labels`, `user-ring`, `user-dot` in `MapCanvas.tsx`.
- **Dati**: tessere OpenMapTiles via OpenFreeMap; nessun dato cartografico è ospitato nel repository (lo stile è un file di configurazione, non un archivio di tessere).

## 6. Font e glifi

Lo stile usa i font del server OpenFreeMap: `Noto Sans Regular`, `Noto Sans Bold`, `Noto Sans Italic`. Verificati con richiesta HTTP il 18/12/2026: `Noto Sans Regular`, `Bold` e `Italic` rispondono 200 su `/fonts/{nome}/0-255.pbf`; `Medium` e `SemiBold` non esistono e non sono usati.

## 7. Limiti e cose da sapere

- OpenFreeMap è un servizio gratuito senza chiavi né SLA: può cambiare o interrompersi. Se le tessere non rispondono (verificato bloccando `tiles.openfreemap.org`), la mappa passa a `data-map="error"` entro ~3,2 s e mostra l avviso «Mappa non disponibile: controlla la connessione.» con credito dati e pulsante «Riprova» (44 px); controlli, zoom e attribuzione MapLibre vengono nascosti; l attribuzione è nel credito dell avviso. «Riprova» rimonta la mappa e, sbloccata la rete, la carica; se arriva l evento `online` la mappa si ricrea da sola; se una tessera di base arriva dopo il load, lo stato torna ready. Con tessere ritardate 4,5 s il watchdog (armato alla creazione a 6,5 s, poi 3 s dopo il load) non scatta e la mappa arriva a ready. L elenco delle sedi resta utilizzabile. Lo stile locale è in cache del service worker. In condizioni normali l attribuzione arriva dal TileJSON di OpenFreeMap (3 link, nessun `customAttribution`).
- Se mancassero solo i glifi di OpenFreeMap, la mappa resterebbe leggibile ma senza etichette: non c è un avviso specifico per i glifi (limite dichiarato).
- Le altezze 3D sono quelle di OpenMapTiles (`render_height`), non misure nostre: edifici non mappati in OSM restano piatti. Non ci sono ombre proiettate realistiche (MapLibre `fill-extrusion` non le supporta): il rilievo viene da rampa di colore, gradiente verticale, luce e cielo.
- La vista 3D richiede zoom ≥ 15,2 e rete per le tessere; non è stata scaricata offline l intera mappa di Ferrara (per scelta: il peso sarebbe di centinaia di MB). La rotazione a due dita sul touch non è stata provata con dita reali (sono verificati handler, mouse e tastiera). Il tema scuro usa lo stesso stile con una tavolozza notturna; favicon e icone PWA restano chiare.
- Nessuno sprite: i POI generici non hanno icone (puntini); i nostri POI sono cerchi scuri con etichetta.
- La superficie dello stile è un file JSON di ~59 KB servito da `/map-style.json` e precacheato dal service worker (insieme a `map-style.json` non ci sono altri JSON di stile).


---

## Aggiornamento revisione 10 (18/12/2026) — mappa colorata e 3D terracotta

Questa sezione sostituisce i valori di palette e 3D delle sezioni precedenti (che restano come storia delle revisioni 4–9). Fonte: `public/map-style.json` (chiaro) e `scripts/build-map-style-dark.mjs` → `public/map-style-dark.json` (scuro); resa 3D in `src/lib/map3d.ts`. Dettagli e misure in `docs/QA.md` §15.

| Elemento | Chiaro | Scuro |
| --- | --- | --- |
| Fondo | `#f7f0e2` | `#101820` |
| Acqua / linee d acqua | `#9fd0ec` / `#8ec6e6` | `#12465f` |
| Parchi / boschi / prato / sport | `#c3e0ad` / `#b9d8a6` / `#d6e9c2` / `#bfe0b0` | `#1a3a27` / `#15301f` / `#1a3524` / `#183826` |
| Residenziale / commerciale / ospedale / scuole | `#f2e6d2` / `#f6dfca` / `#f8dde1` / `#f7e7bd` | `#1b2129` / `#23242c` / `#33222d` / `#322b1c` |
| Edifici 2D / bordo | `#f0d6b4` / `#d3a877` | `#3d3229` / `#5c4a38` |
| Strade principali (major) / primarie | `#f9d38f` (casing `#dfb171`) / `#ffedc2` | `#8a6a36` / `#5f5138` |
| Strade secondarie / minori / sentieri | `#fff9ec` / `#ffffff` / `#d9c3a4` | `#45423a` / `#353a42` / `#30343a` |
| POI (puntini) | `match` su `class`: scuola/università `#c0563a`, biblioteca `#2f7f93`, parco `#4f9440`, ospedale `#cc5a70`, ferrovia `#6a6f96`, musei `#a56a3f`, teatri `#9a5f9e`, fallback `#8a7a66` | `#f08a5f`, `#5fc3dd`, `#7fd06a`, `#f08aa0`, `#a8aee0`, `#e0a25a`, `#c78fd8`, fallback `#b0a08a` |
| Etichette (testo/alone) | acqua `#1f6285`/`#eaf6fc`; parchi `#33682f`/`#eef7e6`; strade `#5b452e`/`#fff9ea`; città `#3d2f21`/`#fff9ea` | acqua `#a6d8ee`/`#0b1c26`; parchi `#a9d49a`/`#10251a`; strade `#e6dccb`/`#1a1916`; città `#f2ecdf`/`#1a1916` |
| 3D rampa (render_height) | `0 #fbe7c8, 8 #f4cd9c, 16 #e9ab6f, 28 #d88248, 42 #bb5f2e, 60 #9c4a24` | `0 #7a5236, 10 #9c633e, 22 #c67c46, 36 #e39655, 52 #f5b273` |
| 3D altezza / opacità / gradiente | `max(7, render_height × 1,4)` / 1,0 / attivo | idem |
| Luce / cielo | 1,0 `#fff2dc`; cielo `#a9ccea`, orizzonte `#fff1dc` | 0,9 `#ffd6ad`; cielo `#0a1524`, orizzonte `#2b2a33` |

- Contrasto etichette calcolato: chiaro 6,04–12,29; scuro 9,66–14,93 (tutte ≥ 4,5:1). `validateStyleMin`: 0 errori su entrambi gli stili.
- Pixel terracotta nella mappa (screenshot): 2D 0,07–0,08% → 3D 16,7% (390 chiaro), 10,5% (1440 chiaro), 44,6% (390 scuro), 43,0% (1440 scuro).
- Nota: `light.intensity` massimo consentito = 1; una bozza a 1,05 faceva fallire la validazione e mandava la mappa in errore (corretto).
