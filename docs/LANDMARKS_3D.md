# Monumenti 3D di Ferrara — modellazione con Blender e resa nella mappa

La vista 3D della mappa non mostra solo gli edifici estrusi dalle tessere OpenMapTiles: quando si attiva il pulsante **3D** compaiono **cinque monumenti modellati in 3D** con Blender 4.2 LTS a partire dai footprint e dalle altezze reali di OpenStreetMap, disegnati sopra la mappa con un custom layer MapLibre + Three.js.

| Monumento | Modello | Dettagli modellati | Footprint OSM | Altezza | Torri | Triangoli | GLB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Castello Estense | `castello-estense` | mura sul perimetro reale, cortile (Largo Castello), merlature, 4 torri angolari, fossato con acqua, portale e ponte in pietra sul lato sud-ovest (revisione 17) | relation 1549744 (mura 98 pt + cortile 7 pt), torri way 265042100/101/102/105, fossato relation 19456923 | mura 19 m (stima), torri 34 m (OSM `height`) | Marchesana, dei Leoni, Santa Caterina, San Paolo | 4.616 | 260 KB |
| Cattedrale di San Giorgio Martire | `cattedrale-san-giorgio` | corpo, tetto sul footprint, facciata marmorea con tre portali, rosone, loggia cieca, cornici, finestre alte sui fianchi sul muro reale (revisione 20) | way 338822833 (53 pt, ~4.479 m²) | 21 m (OSM `height`), tetto `gabled` | — | 770 | 46 KB |
| Palazzo dei Diamanti | `palazzo-diamanti` | corpo sul footprint reale a uncino attorno al giardino, tetto ad anello sul footprint, **bugne a punta di diamante solo sulle facciate su strada** (1.284), 6 cantonali, portale est su Corso Ercole I d'Este, 82 finestre (revisione 20) | way 324339626 (10 pt, ~1.016 m²) | 23 m (OSM `height`), tetto `hipped` | — | 6.216 | 461 KB |
| Palazzo della Ragione | `palazzo-della-ragione` | portico su catena reale del muro verso la piazza (17 campate, 18 colonne), trave, loggia superiore, tetto sul footprint, fianchi con finestre sul muro reale, Torre dei Ribelli (revisione 20) | way 1423037615 (17 pt, ~1.271 m²) + way 1423037616 | 16 m (stima), torre 26 m (OSM) | Torre dei Ribelli (26 m) | 2.079 | 115 KB |
| Palazzo Municipale | `palazzo-municipale` | corpo a corte con cortile interno, merlature, portale e finestre sul muro reale lato piazza (revisione 20), torri della Vittoria e dell'Orologio | relation 4127725 (42 pt + cortile 17 pt, ~8.133 m²) | 18 m (OSM `height`, 3 piani) | Vittoria (30 m), Orologio (29 m) | 3.239 | 181 KB |

Totale: **16.920 triangoli**, **1.062.784 B** di GLB (1,06 MB; Castello 259.548 B, 4.616 tri; Duomo 45.892 B; Diamanti 461.392 B; Ragione 114.936 B; Municipale 181.016 B). I sorgenti modificabili sono in `models-src/*.blend` (4,5 MB); il generatore è `scripts/blender/build_landmarks.py`; il manifest servito è `public/models/landmarks/manifest.json` (**5.631 B** dalla revisione 20, con `sha1` per modello e `cacheBust`).

## 1. Dati (OpenStreetMap, ODbL)

- Estratti con **OSM API 0.6** il 18/12/2026 (`/api/0.6/map` su due riquadri del centro storico), salvati in `data/landmarks.json`: anelli `[lat, lon]` (WGS84), origine locale, torri, fossato, id OSM, tag e note.
- **Altezze**: dai tag OSM `height` dove presenti (Duomo 21 m, Diamanti 23 m, Municipale 18 m, torri 34/30/29/26 m); **stime dichiarate** per le mura del Castello (19 m) e per Palazzo della Ragione (16 m), che non hanno tag `height`. Le altezze delle torri includono le merlature (≈ +1,2 m).
- I footprint non sono stati semplificati né spostati: il perimetro del Castello (98 punti), del Duomo (53), del Municipale (42+17) e degli altri è quello reale OSM, riportato in metri locali (X est, Y sud, Z su) con origine al centro del footprint.
- Licenza: **ODbL 1.0 — © OpenStreetMap contributors** (vedi `THIRD_PARTY_NOTICES.txt` §3 e `docs/IMAGE_CREDITS.md` per le foto).

## 2. Modellazione con Blender

`scripts/blender/build_landmarks.py` (Blender **4.2.3 LTS**, headless) legge `data/landmarks.json` e, per ogni monumento, costruisce la geometria procedurale con `bpy`/`bmesh`:

- pareti estrude dai footprint (anelli esterni + cortili), coperture con `tessellate_polygon` (anche con fori: Castello e Municipale), tetti a due falde o a padiglione da OBB del footprint con colmo e gronde;
- dettagli architettonici: merlature lungo i perimetri, torri poligonali con merlature e feritoie, colonne e travi per il porticato della Ragione, bugne piramidali per le facciate dei Diamanti, cantonali, portali, rosoni, cornici e finestre;
- materiali PBR (base color, roughness, metallic; double-sided) in 12 tinte: cotto, cotto chiaro/scuro, tetto, tetto scuro, pietra, pietra calda/scura, intonaco, scuro, acqua, oro;
- esporta un **GLB** per monumento (`export_yup=True`, glTF 2.0 Y-up), salva il **.blend** sorgente e aggiorna il manifest con triangoli, vertici, bounding box, byte.

Rigenerazione (richiede Blender 4.2 nel PATH; su questa macchina è stato usato il binario portatile in `.tmp/`, non versionato):

```bash
npm run models     # blender --background --python scripts/blender/build_landmarks.py
```

Il comando riscrive `public/models/landmarks/*.glb`, `manifest.json` e `models-src/*.blend`. L'output è deterministico (stessi input → stessi byte) e viene validato dal test `landmarks3d.spec.ts`.

## 3. Resa nella mappa (MapLibre + Three.js)

`src/lib/landmarks3d.ts`:

- **Custom layer MapLibre** (`id: "landmarks-3d"`, `type: "custom"`, `renderingMode: "3d"`), inserito **prima** dei segnaposto delle sedi (così marker, etichette e POI restano sopra) e **solo quando il 3D è attivo**; tornando in pianta il layer viene rimosso e l'eventuale hook `window.__fsmLandmarks` cancellato.
- **Three.js 0.180 + GLTFLoader** caricati in modo **pigro** con `import()` dinamico: i GLB sono scaricati con **timeout 20 s** e poi passati a `parseAsync` (revisione 13: prima, su rete lenta, il primo 3D restava senza feedback); in fallback compare il toast «Monumenti 3D non disponibili: la mappa resta in 3D con gli edifici.». sono chunk separati (`three.core`, `three.module`, `GLTFLoader`, ~746 KB raw / ~193 KB gzip) e **non** sono nel precache del service worker; i GLB (1,6 MB) nemmeno. Il service worker li mette in cache runtime (`fsm-3d-runtime`, `fsm-landmarks`) alla prima richiesta. Il bundle iniziale cresce solo di ~3 KB.
- **Posizionamento geografico**: per ogni monumento `MercatorCoordinate.fromLngLat([lon, lat], 0)`; matrice del modello = `translate(origin) · rotateX(π/2) · scale(meterInMercatorCoordinateUnits)`; la matrice di proiezione è `defaultProjectionData.mainMatrix` (MapLibre 6 passa un oggetto `CustomRenderMethodInput`, non più la matrice nuda; layout column-major). Verificato a pixel: i modelli cadono esattamente sui punti proiettati da `map.project`.
- **Luci**: ambiente caldo + luce direzionale (più intensa in chiaro, più bassa e calda in scuro) + riempimento freddo; materiali double-sided con `polygonOffset` per vincere il depth test contro l'estrusione generica della mappa.
- **Fallback**: se manifest, GLB o Three non si caricano (o superano il timeout di 20 s), il layer non viene aggiunto, l'errore finisce solo in `window.__fsmLandmarks.error`, compare il toast «Monumenti 3D non disponibili: la mappa resta in 3D con gli edifici.» e la mappa resta pienamente utilizzabile (3D compreso). Verificato con `serviceWorkers: "block"` + route abort sui modelli.

## 4. Verifiche (`tests/e2e/landmarks3d.spec.ts`, 2 test × 2 profili = 4)

- **Layer e posizione**: in 2D nessun hook/layer; attivando il 3D 5 modelli caricati (`ready`, `count=5`, id attesi), layer `custom` con `renderingMode: "3d"`; screenshot con modelli visibili vs nascosti: **3.412–3.716 pixel** di differenza a 1440×900 e **2.576–2.763** a 390 a seconda di frame/timing (sonda QA/lead 3.412/2.576; revisore §15 3.716/2.763; il test asserisce ≥1.600 / ≥800; on/on2 = 0), centroide entro 110 px dalla media dei 5 punti proiettati, ≥80% dei pixel entro 200 px da un monumento, area del Castello ≥250 px; nessun rumore tra due schermate consecutive; tornando in 2D layer e hook rimossi, pitch 0.
- **390×844 scuro**: modelli visibili (2.576–2.763 pixel di differenza a seconda di frame/timing; il test asserisce ≥800), centroidi coerenti, nessun errore console.
- **Precisione dei modelli**: GLB con magic `glTF`, versione 2, chunk JSON, mesh, ≥3 materiali, accessor POSITION; altezze massime coerenti (torri 34 m + merlature, Duomo 21, Diamanti 23, Ragione 26+, Municipale 30+); span planimetrici plausibili; origini nel centro storico; `.blend` presenti; somma triangoli/byte coerente col manifest.
- **Fallback**: manifest/GLB bloccati → `ready: false`, `count: 0`, `error` valorizzato, nessun layer, 3D comunque attivo (pitch ≥ 56, edifici estrusi), nessun errore JavaScript.
- **A zoom ravvicinato** (17,2–17,4): Castello ≈ 74.000 pixel di differenza, Duomo ≈ 44.800 → i dettagli (merlature, bugne, rosone, porticato) si leggono; a zoom 15,2 (attivazione 3D) i monumenti sono 20–50 px, riconoscibili come volumi terracotta.

## 5. Limiti dichiarati

- **Non è fotogrammetria**: i modelli sono ricostruzioni architettoniche semplificate ma metricamente ancorate a footprint e altezze reali; dettagli (numero di merli, colonne, bugne, finestre) sono una lettura tipologica, non un rilievo.
- Due altezze sono stime dichiarate (mura del Castello 19 m, Palazzo della Ragione 16 m); le altre vengono da OSM.
- A zoom 15,2 i modelli sono piccoli (20–50 px): per apprezzarli bisogna zoomare (pinch/rotella fino a 16,5–18). Non è stato cambiato lo zoom minimo del 3D (15,2) per non alterare i conteggi di edifici e i test esistenti.
- I GLB non sono nel precache: al primo 3D servono ~2,3 MB di rete (Three.js + modelli), poi il service worker li tiene in cache; offline senza un precedente 3D restano solo gli edifici estrusi.
- Nessuna ombra proiettata, nessun riflesso, nessuna texture fotografica: materiali a colore pieno.
- Nessuna ispezione visiva umana (modello senza input immagini): la qualità è verificata con misure, differenze a pixel, validazione GLB e screenshot in `.artifacts/restyle/rev11-*.png` (mappa 3D 1440/390 chiaro e scuro, Castello, Duomo, Diamanti, Ragione ravvicinati).

## 6. Audit indipendente (18/12/2026), stato dopo la revisione 17

Report completo: [`docs/reviews/LANDMARKS_3D_AUDIT.md`](reviews/LANDMARKS_3D_AUDIT.md). **Precisione 6,5/10 — nessun P0; 2 P1, 4 P2, 6 P3.**

- **Posizione, orientamento, scala: 9/10** — i GLB riproducono i footprint OSM (0,00 m), l'orientamento non è specchiato, la proiezione runtime coincide con quella indipendente (Diamanti: IoU 0,931, centroide entro 1,0 px); l'offset −18/−18 px a zoom 17 è la proiezione attesa dell'altezza, non un errore di piazzamento. **GLB: 9/10** (validi, coerenti con manifest/altezze; `models-src` non ispezionati). **Modellazione vs realtà: 5,5/10**.
- **P1 (a)**: le estrusioni generiche `building-3d` (altezza OSM × 1,4) sono più alte dei modelli e sporgono sopra/li occultano — Diamanti 32,2 m vs 23,2 m: sporge ~35 px e a bearing 90 copre il 46,6% del modello. Da chiudere con una maschera `building-3d` sui 5 monumenti.
- **P1 (b)**: il Palazzo dei Diamanti costruisce tetto, bugne e finestre sull'OBB 51,6 × 52 m (2.680 m²) invece del footprint OSM (1.016 m², forma a uncino attorno al giardino): 3.108 punte su 3.108 finiscono fuori dal footprint, fino a 37 m. Da ricostruire sul footprint reale.
- **P2**: portale e ponte del Castello in acqua/fuori dal fossato; portale/finestre del Municipale; tetti su OBB di Duomo/Ragione. **P3**: metrica equirettangolare (errore max 0,585 m), e altri minori nel report.
- **Stato dopo la revisione 20**: **D1 (P1 a) risolto** in revisione 17 (maschera `building-3d` sui 5 monumenti, 45 edifici OSM spenti); **D3 (P2) risolto** in revisione 17 (portale e ponte del Castello sul lato SW, way 265042968); **D2 (P1 b) risolto** in revisione 20 (Diamanti sul footprint reale a uncino: tetto ad anello, 1.284 bugne su facciate su strada, 6 cantonali, portale est, 82 finestre; tris 6.216, GLB 461.392 B); **D4 risolto** in revisione 20 (portale e finestre del Municipale sul muro reale lato piazza); **D5 risolto** in revisione 20 (tetti di Duomo e Ragione sul footprint, non più OBB); **restano aperti**: **D6/P3** (torri +1,2 m, roof:height, fossato piatto, bounds manifest, metrica), la **facciata del Duomo costruita sull'OBB ruotato** (portali/rosone in pietra ≤ 2,2 m fuori footprint: noto e dichiarato, non peggiora) e le **feritoie delle torri separate** (Municipale 32–33 m, Ragione 7,1 m: atteso). Dettagli in §10 e nella «Nota del lead (revisione 20)» in coda a `docs/reviews/LANDMARKS_3D_AUDIT.md`. Dettagli in §8 e nella «Nota del lead (revisione 17)» in coda a `docs/reviews/LANDMARKS_3D_AUDIT.md`; **cache e aggiornamenti dei modelli** in §9 (revisione 19). Lo stato è dichiarato in `docs/QA.md` §10 e §21 e in `docs/reviews/README.md`; nessuno di questi rilievi blocca il deploy (sito online).

## 7. Punti salienti ed etichette sulla mappa (revisione 14)

Da revisione 14 tutti e cinque i monumenti modellati sono anche **punti salienti** (POI) dell'app: Duomo di Ferrara, Castello Estense, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale (più la Stazione ferroviaria = 6 POI; il Lidl di via Oroboni è stato rimosso). I POI usano le coordinate del footprint OSM dei modelli (tranne Duomo/Castello/Stazione da Nominatim) e vengono disegnati con i layer `pois-points`/`pois-labels` sopra i modelli 3D. A zoom 14,5 e 390×844 le etichette visibili sono **Palazzo dei Diamanti, Castello Estense, Duomo di Ferrara**; Ragione e Municipale sono troppo vicine a Duomo/Castello e compaiono zoomando (collisione gestita da MapLibre). Restano aperti: legenda/auto-zoom al primo 3D, foto per i tre palazzi, i P1 dell'audit (estrusione generica `building-3d` più alta dei modelli; Diamanti sull'OBB invece del footprint; ancoraggi Castello/Municipale).

## 8. Revisione 17 — maschera building-3d, portale/ponte del Castello, GLB ricostruiti (19/12/2026, commit `811bbd9`)

Richiesta del committente: «guarda che la parte 3d è tutta buggata nella zona del castello».

- **Causa (D1 dell'audit)**: l'estrusione generica OSM `building-3d` (`max(7, render_height × 1,4)`) estrudeva anche le parti OSM dei monumenti stessi: per il Castello 19 parti (blocco 5 m; torri 48/44/34 m → fino a 67 m con ×1,4; Via Coperta 20 m; passaggi 4,5 m; muri 1–2 m) contro il modello (mura 19 m, torri 35,2 m), con lo stesso footprint → copertura e z-fighting sulle pareti. Stessa cosa per Duomo (parti OSM 18–35 m → 49 m vs modello 21,2 m), Municipale (30/29 m → 42/40,6 m vs torri 31,2/30,2 m), Ragione (26 m → 36,4 vs 27,2), Diamanti (23 m → 32,2 vs 23,2).
- **Fix**: `src/data/monument-masks.json` (generato da `scripts/build-monument-masks.mjs`, `npm run masks`, da `data/landmarks.json`; **14 poligoni/MultiPolygon**): Castello = fossato (0,96) + mura (0,99) + cortile (0,99) + 4 torri (0,99); Ragione = corpo (0,99) + Torre dei Ribelli (0,99); Duomo = corpo (0,99); Municipale = corpo (0,99) + torri Vittoria/Orologio (0,99); Diamanti = palazzo (0,95). In `src/lib/map3d.ts`: `BUILDING_HEIGHT_SPEC = ["case", ["<=", ["distance", MASCHERA], 0.35], 0.01, ["max", 7, ["*", ["coalesce", ["get","render_height"], 10], 1.4]]]` e colore `["case", dentroMaschera, base 2D (#f0d6b4 chiaro / #3d3229 scuro), rampa]`. MapLibre non supporta `within` sui poligoni (filtrava solo punti): si usa `distance` (0 = dentro o a contatto). **45 edifici OSM spenti** (Castello 19, Duomo 11, Municipale 10, Ragione 4, Diamanti 1), nessun edificio vicino; FPS trascurabile (58 vs 62 frame/2 s).
- **Castello — portale e ponte (D3)**: prima sul lato OBB SE → in acqua (portale (40,3; 29,7) a 11,0 m dalle mura; ponte (46,7; 33,5), 18,2 m dal muro, 1,1 m fuori dal fossato). Ora in `scripts/blender/build_landmarks.py` (`build_castello`): raggio dal centro verso il ponticello OSM sud-ovest (way 265042968, verso Largo Castello; punto locale E −26,3 / S 17,3); portale in pietra sul muro di cinta (E −17,0..−12,6, S 6,9..12,6; 7,6 m alto, apertura scura 5,6 m, stipiti); ponte in pietra dal muro al bordo del fossato (E −31,1..−13,6, S 7,8..21,7; impalcato 5,0 m, z 0,14–0,60; parapetti 0,58–1,02 m); il ponticello OSM è a E −27,9..−24,7, S 14,6..20,1 → allineato. Rimossi i vecchi portale/ponte (`stone_warm` max x 41,9 → 25,6).
- **GLB ricostruiti** (tutti e 5; `models-src/*.blend` aggiornati): Castello 4.616 tris (era 4.568), 9.420 vertici, 259.548 B (era 256.148); manifest: 5 modelli, **23.748 tris** (era 23.700), **1.607.568 B** (era 1.604.168), 5.351 B.
- **Misure after** (pixel cambiati vs build 01:48): 1440 b0 **371.930 px**, b90 **262.616**, piazza **344.519**, 390 **50.759**.
- **Stato D1–D5/P3**: D1 risolto (maschere su 5 monumenti); D3 risolto; **D2 aperto** (Diamanti modello ancora su OBB 51,6×52 m = 2.680 m² vs footprint OSM 1.016 m²; ora però l'OSM non lo copre più); **D4 aperto** (portale/finestre Municipale sull'OBB); **D5 aperto** (tetti Duomo/Ragione su OBB); P3 invariati (torri +1,2 m, roof:height, fossato piatto, bounds manifest, metrica).

## 9. Cache e aggiornamenti dei modelli (revisione 19, 19/12/2026, commit `cde8222`)

**Perché serviva**: dopo i fix della revisione 17, i client che avevano già visitato il sito continuavano a vedere il Castello vecchio (portale e ponte flottanti nel fossato SE, senza il ponte SW). Non era geometria: il GLB aveva URL stabile `/models/landmarks/castello-estense.glb`, `Cache-Control: public, max-age=2592000` (30 gg), il manifest era letto con `fetch(cache: "force-cache")` ed era precached, e il service worker usava `CacheFirst` su `/models/landmarks/` (`fsm-landmarks`): stesso URL = stessa chiave anche dopo un nuovo deploy. Risultato: nuova SW + nuovo JS, ma GLB vecchio per 30 giorni; e finché il vecchio JS era in esecuzione tornavano le estruzioni OSM non mascherate.

**Come funziona ora**:

- **`sha1` nel manifest**: `scripts/blender/build_landmarks.py` (`npm run models`) calcola per ogni GLB uno `sha1` di 12 hex del contenuto (`hashlib`) e lo scrive nel manifest (`sha1` per voce + `cacheBust: "sha1 (12 hex) del GLB, accodato come ?v= nell URL di fetch…"` + `generated`); il manifest passa da 5.351 a **5.632 B**. sha1: castello `8d13d2a437b3`, cattedrale `2c8b466e0829`, diamanti `af61d674f1ad`, ragione `5642b5bc0cf4`, municipale `52acc61c2512`.
- **`?v=sha1`**: `src/lib/landmarks3d.ts` legge il manifest con `cache: "no-store"` e richiede i GLB come `"/" + landmark.file + "?v=" + landmark.sha1` (es. `/models/landmarks/castello-estense.glb?v=8d13d2a437b3`).
- **Manifest fresco**: `vite.config.ts` → regola `NetworkFirst` (`fsm-landmarks-manifest`, `networkTimeoutSeconds: 4`) registrata **prima** della regola modelli; il manifest resta nel precache e viene aggiornato con la nuova SW. `public/_headers`: `/models/landmarks/manifest.json` → `Cache-Control: no-cache` **dopo** `/models/landmarks/*` (l'ultima regola che matcha vince; live: `cache-control: public, max-age=2592000, no-cache`, vince no-cache; il browser rivalida).
- **GLB versionati**: `CacheFirst` su cache nuova **`fsm-landmarks-v2`** (maxEntries 24, 30 gg) + HTTP `max-age=2592000`: è sicuro perché l'URL cambia con lo `sha1` — un modello aggiornato ha URL nuovo e non trova la cache vecchia; la vecchia `fsm-landmarks` è ignorata.

**Procedura quando si rigenerano i modelli** (`npm run models`): il builder ricalcola i GLB e scrive automaticamente i nuovi `sha1`/`cacheBust` nel manifest — **nessun bump manuale**; al deploy successivo la nuova SW sostituisce il manifest precached e l'app richiede i GLB con il nuovo `?v=sha1`; i client aggiornati scaricano il modello nuovo, gli altri continuano col vecchio finché non arriva la SW nuova.

**Verifica** (simulazione cliente stantio, profilo persistente): fase 1 = build rev18 + GLB vecchio (`1da0cbe`, 256.148 B): richieste `/models/landmarks/castello-estense.glb` **senza `?v=`**, 256.148 B, cache `fsm-landmarks`; switch del deploy → reload: vecchia SW → nuova SW → auto-reload (Workbox activated isUpdate → `location.reload`) → nuovo JS `index-CloZo5YL.js` → manifest 5.632 B con sha1 → GLB `?v=8d13d2a437b3` → 259.548 B → cache `fsm-landmarks-v2`; hook 5 modelli pronto. Live (16:01, `d584f3b8`): manifest 5.632 B con sha1; GLB `?v=sha1` → 200 259.548 B; vecchio URL senza query → 200 259.548 B (non più richiesto dall'app). Test: `landmarks3d.spec.ts` verifica `?v=<12hex>` (≥5 richieste) e che lo sha1 del manifest combaci con lo sha1 del file; `verify-deploy.mjs` (28 check) verifica manifest con sha1 e scarica `file + "?v=" + sha1`.

**Per chi aveva il GLB vecchio**: si aggiorna al primo reload con la SW nuova (auto-reload); non serve pulire la cache a mano. **Revisione 20**: i 4 modelli modificati (Duomo, Diamanti, Ragione, Municipale) sono arrivati ai client proprio grazie a `?v=sha1` (nuovi sha1: duomo `f0fcc377f5b0`, diamanti `51c8f66dc0f8`, ragione `94ac52f5b9b7`, municipale `30b2bb24a33e`; Castello invariato `8d13d2a437b3`): il manifest passa a 5.631 B e la nuova SW lo aggiorna; i GLB nuovi hanno URL nuovo e non trovano la cache vecchia.

## 10. Revisione 20 — D2/D4/D5 chiusi: modelli sul footprint reale (19/12/2026, commit `ebd79b1`)

Richiesta del committente: «continua» (dopo la revisione 19) → chiusura dei rilievi 3D aperti dell'audit. Solo `scripts/blender/build_landmarks.py` + GLB + `models-src/*.blend`; nessun file di test modificato.

### 10.1 Nuovi helper nel builder

`street_edges` (lati di facciata su strada: normale uscente fuori dall'involucro convesso → esclude baie interne/giardino), `best_street_edge`, `facade_chain` (catena di lati consecutivi → frame cordale sul muro reale), `roof_poly` (tetto che segue il footprint: falde dalla gronda anello+sporgenza al colmo lungo l'asse), `roof_follow` (tetto ad anello per footprint non convessi: gronda esterna + colmo su anello interno a 3,2 m + cap).

### 10.2 Interventi e verifiche (max fuori footprint, prima → dopo)

- **D5 — tetti Duomo e Ragione** (`roof_poly`, niente più tetto OBB sospeso): Duomo `fsm_roof` max **0,5 m** (era 14,9 m; 14/14 vertici fuori), Ragione max **1,0 m** (era 9,6; 14/14 fuori). Bounds: Duomo x −65,0..56,8 / y −44,7..32,5 (era x −65..64,9 / y −44,7..45,7); Ragione x −32,8..35,8 / y −27,7..26,0 (era −33,6..37,8 / −27,7..27,5).
- **D2 — Diamanti sul footprint reale a uncino** (10 pt attorno al giardino): tetto `roof_follow` (`fsm_roof` max **0,4 m** fuori; era 36,7); **bugne solo sulle facciate su strada** (nord, est Corso Ercole, sud, ovest), con buchi per portale e finestre: **1.284 bugne** (erano 3.108; niente bugne sul giardino/lato baia); **6 cantonali** sui vertici del footprint toccati da facciate (A–F; prima 4 sull'OBB); portale sul lato est (Corso Ercole I d'Este) al centro del lato D→E (15,0; 20,9) appoggiato al muro; **82 finestre** (2 file × 41) su tutte le facciate su strada. Verificato: `fsm_stone` max **0,6 m** fuori footprint (era 37,0; 91% vertici fuori, media 8,8 m), `fsm_dark` max **0,5 m** (erano 588/588 vertici fuori); bounds x −26,5..26,4 / y −29,2..33,8 (era −36,9..26,5 / −29,2..34,4); tris **6.216** (era 12.838), GLB **461.392 B** (era 996.064).
- **D4 — Municipale**: portale e finestre sul muro reale, lato su strada più esposto verso la piazza (catena SE (26,44)→(59,−34), 85 m); portale nella posizione prevista (proiezione del vecchio centro OBB sul lato reale ≈(36,6; 18,9)) appoggiato alla facciata (max **0,4 m** fuori; era 4,2 m, 12/12 vertici); **6 finestre** (2 file × 3, passo 4,2 m) sulla stessa facciata (max **0,4 m**; erano 492/492 vertici fuori, media 8,5 m). Restano fuori solo le feritoie delle torri Vittoria/Orologio (torri separate: 32–33 m dall'anello outer, atteso). tris **3.239** (era 3.335), GLB **181.016 B** (era 186.200).
- **Ragione (oltre D5)**: portico/colonne/loggia/finestre sulla **catena reale** del muro verso la piazza ((−22,−27)→(8,−8)→(26,3), corda 57,9 m; 17 campate, 18 colonne) invece del lato OBB (che sporgeva 10 m alle estremità); fianchi con finestre sul muro reale. Verificato: `fsm_stone`/`stone_dark`/`stone_warm` max **0,9–1,2 m** fuori (erano 10,2–10,3), `fsm_roof` 1,0 (era 9,6); `fsm_dark` max 7,1 m = feritoie Torre dei Ribelli (torre separata addossata: atteso); tris **2.079** (era 2.258), GLB **114.936 B** (era 123.716).
- **Duomo (oltre D5)**: finestre alte sui fianchi sul muro reale (prima su OBB: 276 vertici > 1,5 m, max 6,3 m → ora `fsm_dark` max **2,2 m**; i 204 vertici > 1,5 m residui sono portali/rosone/facciata in pietra costruiti sull'OBB ruotato, ≤ 2,2 m: noto e dichiarato, non peggiora); tris **770** (era 701), GLB **45.892 B** (era 42.040).
- **Castello**: invariato (4.616 tris / 259.548 B / sha1 `8d13d2a437b3`).
- **Totali**: manifest **16.920 tris** (era 23.748), GLB **1.062.784 B** (era 1.607.568), manifest **5.631 B** (era 5.632). sha1: castello `8d13d2a437b3`, duomo `f0fcc377f5b0`, diamanti `51c8f66dc0f8`, ragione `94ac52f5b9b7`, municipale `30b2bb24a33e`.

### 10.3 Deploy e arrivo ai client

- Deploy 19/12 **16:01**, deployment **`d584f3b8`** (6 file: 4 GLB + manifest + `sw.js`), `publish:verify` **28 PASS / 0 FAIL / 0 SKIP** (`landmarks-glb` 5/5 validi, 1,01 MB; `landmarks-manifest` 5 con sha1). JS/CSS invariati (`index-CloZo5YL.js` 1.453.776 B, `index-D0vw3OQF.css` 125.104 B); build test `index-XzbU6g0m.js` 1.453.752 B; precache deploy 25 / 2.396,21 KiB, test 25 / 2.396,19 KiB; cache reale ≈2.702.663 B (test; deploy ≈2.702.687 B) = 2.639,3 KiB (non rimisurata; −1 B di manifest rispetto a rev19).
- **Perché i modelli nuovi arrivano**: grazie a `?v=sha1` della revisione 19 i 4 GLB modificati hanno URL nuovo; `sw.js` cambia per la revisione del manifest e la nuova SW aggiorna il manifest precached → al primo reload il client chiede i nuovi `?v=sha1` e non trova la cache vecchia (`fsm-landmarks-v2`).
- **Test**: 203/203 (14 file; nessun file di test modificato: `landmarks3d.spec.ts` è auto-coerente su sha1/tris/bounds); 15/15 unit; 50/50 worker; tsc 0; contrasto invariato. **CI**: run 29 (`cde8222`) verde; run 30–32 (docs) verdi; run 33 (`ebd79b1`) in corso.

### 10.4 Cosa resta

- **D6/P3**: torri +1,2 m, `roof:height`, fossato piatto, bounds manifest, metrica equirettangolare; **facciata Duomo sull'OBB** (portali/rosone in pietra ≤ 2,2 m fuori footprint: noto e dichiarato); **torri separate** (feritoie Municipale 32–33 m, Ragione 7,1 m: atteso). **D1/D3** risolti in rev17; **D2/D4/D5** risolti in rev20.
