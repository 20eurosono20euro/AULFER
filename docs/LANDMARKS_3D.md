# Monumenti 3D di Ferrara — modellazione con Blender e resa nella mappa

La vista 3D della mappa non mostra solo gli edifici estrusi dalle tessere OpenMapTiles: quando si attiva il pulsante **3D** compaiono **cinque monumenti modellati in 3D** con Blender 4.2 LTS a partire dai footprint e dalle altezze reali di OpenStreetMap, disegnati sopra la mappa con un custom layer MapLibre + Three.js.

| Monumento | Modello | Dettagli modellati | Footprint OSM | Altezza | Torri | Triangoli | GLB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Castello Estense | `castello-estense` | mura sul perimetro reale, cortile (Largo Castello), merlature, 4 torri angolari, fossato con acqua, portale e ponte | relation 1549744 (mura 98 pt + cortile 7 pt), torri way 265042100/101/102/105, fossato relation 19456923 | mura 19 m (stima), torri 34 m (OSM `height`) | Marchesana, dei Leoni, Santa Caterina, San Paolo | 4.568 | 256 KB |
| Cattedrale di San Giorgio Martire | `cattedrale-san-giorgio` | corpo, tetto a due falde, facciata marmorea con tre portali, rosone, loggia cieca, cornici, finestre alte | way 338822833 (53 pt, ~4.479 m²) | 21 m (OSM `height`), tetto `gabled` | — | 701 | 42 KB |
| Palazzo dei Diamanti | `palazzo-diamanti` | corpo, tetto a padiglione, **bugne a punta di diamante** su tutte e quattro le facciate, cantonali, portale, finestre | way 324339626 (10 pt, ~1.016 m²) | 23 m (OSM `height`), tetto `hipped` | — | 12.838 | 996 KB |
| Palazzo della Ragione | `palazzo-della-ragione` | porticato a colonne, trave, loggia superiore, tetto a due falde, Torre dei Ribelli | way 1423037615 (17 pt, ~1.271 m²) + way 1423037616 | 16 m (stima), torre 26 m (OSM) | Torre dei Ribelli (26 m) | 2.258 | 124 KB |
| Palazzo Municipale | `palazzo-municipale` | corpo a corte con cortile interno, merlature, portale, finestre, torri della Vittoria e dell'Orologio | relation 4127725 (42 pt + cortile 17 pt, ~8.133 m²) | 18 m (OSM `height`, 3 piani) | Vittoria (30 m), Orologio (29 m) | 3.335 | 186 KB |

Totale: **23.700 triangoli**, 1,60 MB di GLB. I sorgenti modificabili sono in `models-src/*.blend` (4,5 MB); il generatore è `scripts/blender/build_landmarks.py`; il manifest servito è `public/models/landmarks/manifest.json`.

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

## 6. Audit indipendente (18/12/2026) e P1/P2 aperti

Report completo: [`docs/reviews/LANDMARKS_3D_AUDIT.md`](reviews/LANDMARKS_3D_AUDIT.md). **Precisione 6,5/10 — nessun P0; 2 P1, 4 P2, 6 P3.**

- **Posizione, orientamento, scala: 9/10** — i GLB riproducono i footprint OSM (0,00 m), l'orientamento non è specchiato, la proiezione runtime coincide con quella indipendente (Diamanti: IoU 0,931, centroide entro 1,0 px); l'offset −18/−18 px a zoom 17 è la proiezione attesa dell'altezza, non un errore di piazzamento. **GLB: 9/10** (validi, coerenti con manifest/altezze; `models-src` non ispezionati). **Modellazione vs realtà: 5,5/10**.
- **P1 (a)**: le estrusioni generiche `building-3d` (altezza OSM × 1,4) sono più alte dei modelli e sporgono sopra/li occultano — Diamanti 32,2 m vs 23,2 m: sporge ~35 px e a bearing 90 copre il 46,6% del modello. Da chiudere con una maschera `building-3d` sui 5 monumenti.
- **P1 (b)**: il Palazzo dei Diamanti costruisce tetto, bugne e finestre sull'OBB 51,6 × 52 m (2.680 m²) invece del footprint OSM (1.016 m², forma a uncino attorno al giardino): 3.108 punte su 3.108 finiscono fuori dal footprint, fino a 37 m. Da ricostruire sul footprint reale.
- **P2**: portale e ponte del Castello in acqua/fuori dal fossato; portale/finestre del Municipale; tetti su OBB di Duomo/Ragione. **P3**: metrica equirettangolare (errore max 0,585 m), e altri minori nel report.
- Lo stato è dichiarato in `docs/QA.md` §10 e §18 e in `docs/reviews/README.md`; nessuno di questi rilievi blocca il deploy.

## 7. Punti salienti ed etichette sulla mappa (revisione 14)

Da revisione 14 tutti e cinque i monumenti modellati sono anche **punti salienti** (POI) dell'app: Duomo di Ferrara, Castello Estense, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale (più la Stazione ferroviaria = 6 POI; il Lidl di via Oroboni è stato rimosso). I POI usano le coordinate del footprint OSM dei modelli (tranne Duomo/Castello/Stazione da Nominatim) e vengono disegnati con i layer `pois-points`/`pois-labels` sopra i modelli 3D. A zoom 14,5 e 390×844 le etichette visibili sono **Palazzo dei Diamanti, Castello Estense, Duomo di Ferrara**; Ragione e Municipale sono troppo vicine a Duomo/Castello e compaiono zoomando (collisione gestita da MapLibre). Restano aperti: legenda/auto-zoom al primo 3D, foto per i tre palazzi, i P1 dell'audit (estrusione generica `building-3d` più alta dei modelli; Diamanti sull'OBB invece del footprint; ancoraggi Castello/Municipale).
