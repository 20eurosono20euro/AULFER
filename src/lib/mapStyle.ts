export const MAP_STYLE_URL = "/map-style.json";
/** Variante scura dello stesso stile (generata da scripts/build-map-style-dark.mjs). */
export const MAP_STYLE_DARK_URL = "/map-style-dark.json";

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

/**
 * Colori delle aree verdi e dell'acqua, allineati a park/water in
 * public/map-style.json e public/map-style-dark.json (usati dalla legenda).
 */
export const MAP_AREA_COLORS = {
  light: { park: "#c3e0ad", water: "#9fd0ec" },
  dark: { park: "#1a3a27", water: "#12465f" },
} as const;

/** Colori delle etichette dei segnaposto (testo e alone). */
export const LABEL_INK = "#201b17";
export const LABEL_HALO = "#fffdfa";

/**
 * Palette dei livelli applicativi (segnaposto, etichette, POI, posizione)
 * per i due temi. Nel tema scuro i colori di stato sono schiariti e l alone
 * delle etichette diventa scuro, cosi restano leggibili sulla mappa notturna.
 * Contrasti verificati in docs/QA.md.
 */
export type MarkerPalette = {
  status: Record<"open" | "closing-soon" | "closed" | "unknown" | "expired", string>;
  labelInk: string;
  labelHalo: string;
  poi: string;
  stroke: string;
  poiLabel: string;
  poiLabelHalo: string;
  user: string;
};

export const MARKER_PALETTES: Record<"light" | "dark", MarkerPalette> = {
  light: {
    status: STATUS_COLORS,
    labelInk: LABEL_INK,
    labelHalo: LABEL_HALO,
    poi: POI_COLOR,
    stroke: "#ffffff",
    poiLabel: "#3d352d",
    poiLabelHalo: "rgba(255,253,250,0.94)",
    user: "#1d6fd4",
  },
  dark: {
    status: {
      open: "#4fca93",
      "closing-soon": "#e7ae4b",
      closed: "#b3aa9e",
      unknown: "#93aac9",
      expired: "#93aac9",
    },
    labelInk: "#f4eee3",
    labelHalo: "#191815",
    poi: "#e8dfd0",
    stroke: "#171614",
    poiLabel: "#f0e9de",
    poiLabelHalo: "rgba(25,24,21,0.94)",
    user: "#5aa7f2",
  },
};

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
