/**
 * Genera public/map-style-dark.json a partire da public/map-style.json.
 *
 * Lo stile scuro e lo stesso stile cartografico (stessi layer, stessi filtri,
 * stessi font, stesse sorgenti OpenFreeMap) con una tavolozza notturna calda:
 * fondo carbone, acqua petrolio, parchi oliva profonda, edifici grigio-caldo
 * poco sopra il terreno, strade con gerarchia di grigi caldi, etichette crema
 * con alone scuro. I colori sono scelti per restare leggibili (etichette
 * >= 4,5:1 sull'alone; contrasti calcolati in docs/QA.md).
 *
 * Uso: node scripts/build-map-style-dark.mjs
 * Il file generato e versionato; rieseguire dopo ogni modifica allo stile chiaro.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const light = JSON.parse(readFileSync(join(root, "public/map-style.json"), "utf8"));
const dark = structuredClone(light);

dark.name = "Ferrara Study Map - Apple-inspired Dark";
dark.theme = "dark";
dark.sky = {
  "sky-color": "#0f1720",
  "horizon-color": "#26292c",
  "fog-color": "#191b1d",
  "fog-ground-blend": 0.16,
  "horizon-fog-blend": 0.42,
  "sky-horizon-blend": 0.5,
  "atmosphere-blend": 0.85,
};
dark.light = {
  anchor: "viewport",
  color: "#ffe6c6",
  intensity: 0.72,
  position: [1.2, 210, 36],
};

/**
 * Mappa per layer: { proprieta: { chiaro: scuro } } oppure stringa per
 * sostituire tutti i colori del layer con un solo valore.
 */
const LAYER_COLORS = {
  background: { "background-color": "#191815" },
  landcover_wood: { "fill-color": "#1c281c" },
  landcover_grass: { "fill-color": "#202b1f" },
  landcover_sand: { "fill-color": "#2a251b" },
  landcover_ice: { "fill-color": "#1f2a30" },
  landcover_wetland: { "fill-color": "#1b2925" },
  landuse_residential: { "fill-color": "#201f1c" },
  landuse_commercial: { "fill-color": "#24221e" },
  landuse_pitch: { "fill-color": "#1f2b1f" },
  landuse_cemetery: { "fill-color": "#1f281f" },
  landuse_hospital: { "fill-color": "#292220" },
  landuse_school: { "fill-color": "#27241d" },
  park: { "fill-color": "#1f2b1e" },
  park_outline: { "line-color": "#2c3a28" },
  water: { "fill-color": "#1c2f37" },
  water_line: { "line-color": "#1c2f37" },
  waterway: { "line-color": "#1c2f37" },
  waterway_tunnel: { "line-color": "#1c2f37" },
  aeroway_fill: { "fill-color": "#24221e" },
  aeroway_runway: { "line-color": "#34302a" },
  aeroway_taxiway: { "line-color": "#2c2924" },
  road_tunnel_casing: { "line-color": "#11100e" },
  road_tunnel: { "line-color": "#2a2722" },
  rail_casing: { "line-color": "#12110f" },
  rail_dash: { "line-color": "#4a443c" },
  road_major_casing: { "line-color": "#2a2318" },
  road_primary_casing: { "line-color": "#2a2318" },
  road_secondary_casing: { "line-color": "#2a2318" },
  road_minor_casing: { "line-color": "#2a2318" },
  road_service_casing: { "line-color": "#26231e" },
  road_major: { "line-color": "#5a4a32" },
  road_primary: { "line-color": "#474034" },
  road_secondary: { "line-color": "#3d372f" },
  road_minor: { "line-color": "#3b352d" },
  road_service: { "line-color": "#2a2620" },
  road_path: { "line-color": "#302c27" },
  road_bridge_casing: { "line-color": "#11100e" },
  road_bridge: { "line-color": "#3d372f" },
  building: { "fill-color": "#2a2621" },
  "building-outline": { "line-color": "#3a352e" },
  "building-3d": {
    "fill-extrusion-color": ["interpolate", ["linear"], ["zoom"], 4, "#3b352e", 14, "#4a4238", 30, "#5a5042", 60, "#6c604f"],
  },
  boundary_region: { "line-color": "#3a352e" },
  boundary_municipal: { "line-color": "#3a352e" },
  water_name_label: { "text-color": "#9dc0cd", "text-halo-color": "#14242b" },
  road_label_major: { "text-color": "#d9d0c3", "text-halo-color": "#1a1916" },
  road_label_minor: { "text-color": "#c8bfb1", "text-halo-color": "#1a1916" },
  aerodrome_label: { "text-color": "#c6bcae", "text-halo-color": "#1a1916" },
  park_label: { "text-color": "#a9c1a2", "text-halo-color": "#16211a" },
  "poi-dot": { "circle-color": "#8a7d6c", "circle-stroke-color": "#1a1916" },
  "poi-label": { "text-color": "#cfc5b7", "text-halo-color": "#1a1916" },
  place_suburb: { "text-color": "#cfc6b8", "text-halo-color": "#1a1916" },
  place_village: { "text-color": "#c6bcae", "text-halo-color": "#1a1916" },
  place_town: { "text-color": "#ded6c8", "text-halo-color": "#1a1916" },
  place_city: { "text-color": "#f2ecdf", "text-halo-color": "#1a1916" },
};

const seen = new Set();
for (const layer of dark.layers) {
  const rules = LAYER_COLORS[layer.id];
  if (!rules) continue;
  seen.add(layer.id);
  for (const [prop, value] of Object.entries(rules)) {
    if (!layer.paint || !(prop in layer.paint)) {
      console.warn("proprieta assente:", layer.id, prop);
      continue;
    }
    layer.paint[prop] = value;
  }
}
const missing = Object.keys(LAYER_COLORS).filter((id) => !seen.has(id));
if (missing.length) console.warn("layer non trovati:", missing);

// Controllo: nessun colore chiaro residuo nelle proprieta paint/layout.
const leftover = [];
for (const layer of dark.layers) {
  for (const group of ["paint", "layout"]) {
    for (const [prop, value] of Object.entries(layer[group] || {})) {
      if (/color|fill|stroke/.test(prop) && typeof value === "string" && value.startsWith("#")) {
        const lightValue = light.layers.find((l) => l.id === layer.id)?.[group]?.[prop];
        if (value === lightValue && !["#ffffff", "#fff"].includes(value)) leftover.push(layer.id + "." + prop + "=" + value);
      }
    }
  }
}
if (leftover.length) console.warn("colori invariati da verificare:", leftover);

writeFileSync(join(root, "public/map-style-dark.json"), JSON.stringify(dark, null, 2) + "\n");
console.log("map-style-dark.json:", dark.layers.length, "layer,", Math.round(JSON.stringify(dark).length / 1024), "KB");
