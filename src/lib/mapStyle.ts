export const MAP_STYLE_URL = "/map-style.json";

export const MAP_ATTRIBUTION =
  '<a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · ' +
  '<a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">© OpenMapTiles</a> · ' +
  'Dati <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>';

export const FERRARA_CENTER = { lat: 44.8375, lng: 11.6225 };

/**
 * Colori dei segnaposto: devono restare allineati ai token --open, --soon,
 * --closed, --unknown di src/styles.css (contrasto AA sulle pillole).
 */
export const STATUS_COLORS = {
  open: "#17603f",
  "closing-soon": "#7a5200",
  closed: "#675e56",
  unknown: "#47546a",
  expired: "#47546a",
} as const;

export const POI_COLOR = "#3d352d";

/** Colori delle etichette dei segnaposto (testo e alone). */
export const LABEL_INK = "#201b17";
export const LABEL_HALO = "#fffdfa";

// Cielo/atmosfera in stile Apple Maps (tonalità desaturate). Deve restare
// allineato al blocco `sky` di public/map-style.json; MapCanvas lo applica
// dopo applySceneTuning() per neutralizzare il blu saturo di map3d.ts.
export const APPLE_SKY = {
  "sky-color": "#c9dceb",
  "horizon-color": "#f5f2ea",
  "fog-color": "#ebeeef",
  "fog-ground-blend": 0.12,
  "horizon-fog-blend": 0.35,
  "sky-horizon-blend": 0.45,
  "atmosphere-blend": 0.9,
} as const;
