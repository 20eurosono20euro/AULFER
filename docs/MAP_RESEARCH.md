# Ricerca: come i servizi di mappe rendono la loro "versione 3D"

Data: 2026-12-15. Tutto ciò che segue è stato **verificato** su fonti ufficiali o
sul runtime dell'app, non dedotto. Dove non ho potuto verificare, è scritto
esplicitamente.

Domanda di partenza: i servizi concorrenti come rendono la vista 3D, e cosa
possiamo replicare **senza chiavi API** e senza inventare dati?

---

## 1. Cosa fanno i servizi commerciali (verificato)

| Servizio | Come ottiene il 3D | Serve una chiave? | Replicabile qui? |
| --- | --- | --- | --- |
| Apple Maps (MapKit JS) | Rilievo fotogrammetrico proprietario + `MapKit` con camera 3D; le mappe 3D sono coperte solo in alcune città | Sì (token MapKit JS) | No: dataset chiuso e licenza d'uso |
| Google Maps | `Photorealistic 3D Tiles` (fotogrammetria) + edifici estrusi nei `Map Tiles API` | Sì | No: chiave + fatturazione |
| Mapbox Standard | Edifici estrusi dallo stesso OpenStreetMap/OpenMapTiles, resi con `fill-extrusion`, luce e nebbia nello stile | Sì (`access_token`) | **Sì nella tecnica**, no nel servizio |
| OpenFreeMap | Stile pubblico `liberty` che include già `building-3d` | **No** | **Sì** |

Conclusione utile: la differenza percepita tra "Apple Maps 3D" e la nostra mappa
non è (solo) il dato, è la **resa**: inclinazione della camera, altezza degli
edifici, luce direzionale, foschia sull'orizzonte, colori desaturati.

Nota di onestà intellettuale: Apple e Google usano fotogrammetria (foto reali
proiettate su volumi). Noi non possiamo replicarla: non esiste un dataset aperto
di fotogrammetria per Ferrara. Quello che possiamo replicare è la **resa
cartografica** 3D, non il fotorrealismo. Chi promette il contrario mente.

---

## 2. Il caso OpenFreeMap, verificato riga per riga

Ho scaricato gli stili pubblici il 2026-12-15 e li ho ispezionati.

```
GET https://tiles.openfreemap.org/styles/liberty      -> 200, 43311 byte, 111 layer
GET https://tiles.openfreemap.org/styles/bright       -> 200, 48762 byte
GET https://tiles.openfreemap.org/styles/positron     -> 200, 25202 byte
GET https://tiles.openfreemap.org/styles/dark         -> 200, 20960 byte
GET https://tiles.openfreemap.org/styles/fiord        -> 200, 22234 byte
GET https://tiles.openfreemap.org/styles/liberty-3d   -> 404
GET https://tiles.openfreemap.org/styles/3d           -> 404
```

Il 404 su `liberty-3d` è la scoperta più importante. Nella pagina ufficiale
`https://openfreemap.org/quick_start/` esiste un pulsante "3D", ma leggendo il
JavaScript della pagina (`/_astro/openFreeMap.*.js`) si vede cosa fa davvero:

```js
function a(e) {
  let t = `${tk}/${e.split("-")[0]}`;   // "liberty-3d" -> ".../styles/liberty"
  i.setStyle(t);
  e === "liberty-3d"
    ? (i.jumpTo(rk), i.dragRotate.enable())   // rk = {center:[-0.114,51.506], zoom:14.2, bearing:55.2, pitch:60}
    : i.getBearing() !== 0 && (i.jumpTo(nk), i.dragRotate.disable());
}
```

Cioè: **non esiste uno stile 3D separato**. Il "3D" è lo stesso stile `liberty`,
con la camera inclinata a `pitch: 60` e ruotata a `bearing: 55.2`. Gli edifici
sono già nel tileset, sempre.

Questo smentisce due convinzioni sbagliate:

1. «Serve uno stile 3D dedicato» → falso, si usa `liberty`.
2. «Lo stile non espone l'edificio 3D» (commento attuale in
   `MapCanvas.tsx`) → falso, il layer c'è.

### Il layer esiste davvero

Dentro `liberty`, layer `building-3d`:

```json
{
  "id": "building-3d",
  "type": "fill-extrusion",
  "source": "openmaptiles",
  "source-layer": "building",
  "minzoom": 14,
  "filter": ["!", ["has", "hide_3d"]],
  "paint": {
    "fill-extrusion-base":   ["get", "render_min_height"],
    "fill-extrusion-height": ["get", "render_height"],
    "fill-extrusion-color":  "hsl(35,8%,85%)",
    "fill-extrusion-opacity": 0.8
  }
}
```

Le altezze vengono da `render_height` / `render_min_height`, campi calcolati da
OpenMapTiles a partire da `building:levels` e `height` di OpenStreetMap. **Non
sono stimate da noi**: è dato reale, verificabile.

Altri due fatti verificati sullo stile:

- `minzoom: 14` sul layer 3D → **sotto zoom 14 gli edifici non esistono**. La
  mappa parte a `zoom: 14.1`, quindi siamo al limite: al primo zoom-out il 3D
  sparisce senza spiegazione.
- Lo stile **non ha** né `sky` né `terrain` né `light` (`light: null`). Per
  questo l'orizzonte in vista inclinata è vuoto e l'apparenza è "piatta".

---

## 3. Cosa ho misurato sull'app attuale (non opinioni)

Sonda Playwright su `http://127.0.0.1:8794/` (build di produzione), viewport
1440×900, Chromium:

| Misura | Valore |
| --- | --- |
| Canvas mappa | 1000×900, contesto `webgl2` |
| Pulsante "Vista 3D degli edifici" | presente, `disabled: false`, `aria-pressed: "false"` |
| Errori in console | nessuno |
| Pixel cambiati dopo il click su 3D | **44,2%** (soglia 12/255) |
| Pixel cambiati in modo netto | 16,3% (soglia 30/255) |

Quindi il pulsante **funziona** e il 3D **si vede**. Il difetto non è
"il 3D non c'è", è che:

- l'inclinazione è fissa a `pitch: 52` senza regolazione;
- **non c'è cielo**: lo stile non dichiara `sky`, e in MapLibre il cielo viene
  disegnato solo se lo spec `sky` esiste (`this.sky = null` nel bundle). Sopra
  gli edifici resta il colore di sfondo;
- la luce direzionale **esiste già** (default MapLibre: `anchor: viewport`,
  `position: [1.15, 210, 30]`, `color: #ffffff`, `intensity: 0.5`) ma è debole e
  lo stile non la usa per differenziare le facciate;
- il colore `hsl(35,8%,85%)` è quasi bianco su una base quasi bianca: contrasto
  insufficiente per percepire la profondità.

> Correzione rispetto a una prima stesura di questo documento: avevo scritto che
> «non c'è luce direzionale». È falso. MapLibre applica una luce di default anche
> quando lo stile non la dichiara. Il problema è che è *debole e monocroma*, non
> che manchi.

Questi punti sono la differenza concreta con la resa "alla Apple".

### Cosa NON è disponibile in MapLibre (verificato)

- `fill-extrusion-flood-light-*`, `fill-extrusion-emissive-*`,
  `fill-extrusion-ambient-occlusion-*`: **assenti** dalla style spec di MapLibre
  (sono estensioni Mapbox). Verificato con `grep` su
  `@maplibre/maplibre-gl-style-spec/dist/index.cjs` → 0 occorrenze.
- Le proprietà `fill-extrusion` disponibili sono solo: `height`, `base`,
  `color`, `opacity`, `pattern`, `translate`, `translate-anchor`,
  `vertical-gradient` (default `true`), `roof-height`.
- Ombre proiettate fra edifici: non calcolate.

---

## 4. Miglioramenti adottabili, in ordine di rapporto resa/costo

Tutti senza nuove dipendenze e senza chiavi.

1. **Cielo e foschia** — `map.setSky({...})` (API presente in MapLibre 6.22,
   verificata nei typings: `sky-color`, `horizon-color`, `sky-horizon-blend`,
   `fog-color`, `fog-ground-blend`). Riempie l'orizzonte e dà profondità.
2. **Luce direzionale più marcata** — `map.setLight({ anchor: "viewport",
   color, intensity, position })`. Il default è `intensity: 0.5` con
   `position: [1.15, 210, 30]`; portando l'intensità verso 0.8 e inclinando la
   posizione le facciate si differenziano per orientamento e i volumi si
   leggono. È il singolo intervento con più effetto.
3. **Colore degli edifici con contrasto** — scurire leggermente il
   `fill-extrusion-color` e ridurre l'opacità, così le strade restano leggibili
   ma gli edifici si staccano.
4. **Inclinazione progressiva legata allo zoom** — a zoom basso `pitch` 0,
   sopra 15 inclinazione fino a 55-60°. Evita l'effetto "mappa piegata" quando si
   è larghi.
5. **Rotazione opzionale** — `dragRotate` attivo solo in modalità 3D, come fa
   OpenFreeMap stesso (`dragRotate.enable()` solo per il 3D).
6. **minzoom coerente** — se il 3D è attivo, non scendere sotto 14.5, altrimenti
   gli edifici spariscono e sembra un bug.

Da NON fare: alzare artificialmente `render_height` per "far vedere" gli
edifici. Sarebbe dato falso.

---

## 5. Cosa resta fuori portata (dichiarato, non nascosto)

- Fotogrammetria reale: non disponibile per Ferrara in open data.
- Ombre proiettate fra edifici: MapLibre non le calcola.
- Alberi 3D, automobili, persone: assenti dal tileset.
- `terrain`: lo stile non ha DEM; aggiungerlo richiederebbe una fonte esterna
  (es. tile DEM) e non serve a Ferrara, che è pianeggiante.

---

## Fonti

- `https://openfreemap.org/quick_start/` — stili pubblici, sezione "3D".
- `https://tiles.openfreemap.org/styles/liberty` — stile effettivo (ispezionato).
- `https://tiles.openfreemap.org/styles/liberty-3d` — **404**, verificato.
- `https://openfreemap.org/_astro/openFreeMap.Bmh0lgKh.js` — codice che mappa
  `liberty-3d` → `liberty` + `pitch 60`.
- `node_modules/maplibre-gl/dist/maplibre-gl.d.ts` — `setSky`, `setLight`.
- `https://www.openmaptiles.org/` — schema `building` con `render_height`.
