/**
 * Genera public/map-style-dark.json a partire da public/map-style.json.
 *
 * Stesso stile cartografico (layer, filtri, font, sorgenti OpenFreeMap) con una
 * tavolozza notturna più ricca: fondo blu notte, acqua ottanio, parchi verdi,
 * edifici terracotta, strade ambra, punti di interesse colorati per categoria,
 * etichette chiare con alone scuro (contrasti calcolati in docs/QA.md).
 * I colori sono scelti per restare leggibili (etichette >= 4,5:1 sull'alone).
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
dark.sky = { "sky-color": "#0a1524", "horizon-color": "#2b2a33", "fog-color": "#131a22", "fog-ground-blend": 0.16, "horizon-fog-blend": 0.42, "sky-horizon-blend": 0.5, "atmosphere-blend": 0.85 };
dark.light = { anchor: "viewport", color: "#ffd6ad", intensity: 0.9, position: [1.4, 200, 30] };

/** POI notturni: colori più luminosi per staccare dal fondo blu notte. */
const POI_DARK = ["match", ["get", "class"],
  "school", "#f08a5f", "college", "#f08a5f", "university", "#f08a5f",
  "library", "#5fc3dd",
  "park", "#7fd06a", "garden", "#7fd06a", "stadium", "#7fd06a", "zoo", "#7fd06a",
  "hospital", "#f08aa0",
  "railway", "#a8aee0", "bus", "#7fb0e0", "ferry", "#7fb0e0",
  "museum", "#e0a25a", "attraction", "#e0a25a", "artwork", "#e0a25a", "information", "#e0a25a", "monument", "#c9a07a", "memorial", "#c9a07a", "viewpoint", "#b7c27a",
  "place_of_worship", "#b0a0e0",
  "theatre", "#c78fd8", "cinema", "#c78fd8",
  "town_hall", "#d09a6a", "police", "#7f9fe0", "fire_station", "#f07a5a", "post", "#f0c85a",
  "cemetery", "#8fbf8a",
  "#b0a08a"];

/**
 * Mappa per layer: { proprieta: valore scuro } (stringa o espressione).
 * I valori sono sostituiti nel clone dello stile chiaro; il controllo finale
 * segnala eventuali colori rimasti identici al tema chiaro.
 */
const LAYER_COLORS = {
  background: { "background-color": "#101820" },
  landcover_wood: { "fill-color": "#15301f" },
  landcover_grass: { "fill-color": "#1a3524" },
  landcover_sand: { "fill-color": "#2a2519" },
  landcover_ice: { "fill-color": "#1c2f3a" },
  landcover_wetland: { "fill-color": "#15302c" },
  landuse_residential: { "fill-color": "#1b2129" },
  landuse_commercial: { "fill-color": "#23242c" },
  landuse_pitch: { "fill-color": "#183826" },
  landuse_cemetery: { "fill-color": "#1a3024" },
  landuse_hospital: { "fill-color": "#33222d" },
  landuse_school: { "fill-color": "#322b1c" },
  park: { "fill-color": "#1a3a27" },
  park_outline: { "line-color": "#2f5a3c" },
  water: { "fill-color": "#12465f" },
  water_line: { "line-color": "#12465f" },
  waterway: { "line-color": "#12465f" },
  waterway_tunnel: { "line-color": "#12465f" },
  aeroway_fill: { "fill-color": "#232329" },
  aeroway_runway: { "line-color": "#3a3d44" },
  aeroway_taxiway: { "line-color": "#2e3138" },
  road_tunnel_casing: { "line-color": "#0b0e12" },
  road_tunnel: { "line-color": "#262a31" },
  rail_casing: { "line-color": "#0b0e12" },
  rail_dash: { "line-color": "#5c6470" },
  road_major_casing: { "line-color": "#1a1712" },
  road_primary_casing: { "line-color": "#1a1712" },
  road_secondary_casing: { "line-color": "#1a1712" },
  road_minor_casing: { "line-color": "#14161a" },
  road_service_casing: { "line-color": "#14161a" },
  road_major: { "line-color": "#8a6a36" },
  road_primary: { "line-color": "#5f5138" },
  road_secondary: { "line-color": "#45423a" },
  road_minor: { "line-color": "#353a42" },
  road_service: { "line-color": "#2c3037" },
  road_path: { "line-color": "#30343a" },
  road_bridge_casing: { "line-color": "#1a1712" },
  road_bridge: { "line-color": "#5f5138" },
  building: { "fill-color": "#3d3229" },
  "building-outline": { "line-color": "#5c4a38" },
  "building-3d": {
    "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 8], 0, "#7a5236", 10, "#9c633e", 22, "#c67c46", 36, "#e39655", 52, "#f5b273"],
  },
  boundary_region: { "line-color": "#2f3640" },
  boundary_municipal: { "line-color": "#2f3640" },
  water_name_label: { "text-color": "#a6d8ee", "text-halo-color": "#0b1c26" },
  road_label_major: { "text-color": "#e6dccb", "text-halo-color": "#1a1916" },
  road_label_minor: { "text-color": "#d2c8b6", "text-halo-color": "#1a1916" },
  aerodrome_label: { "text-color": "#cdbfa9", "text-halo-color": "#1a1916" },
  park_label: { "text-color": "#a9d49a", "text-halo-color": "#10251a" },
  "poi-dot": { "circle-color": POI_DARK, "circle-stroke-color": "#1a1916", "circle-opacity": 0.95 },
  "poi-label": { "text-color": "#d6ccbd", "text-halo-color": "#1a1916" },
  place_suburb: { "text-color": "#d6ccbd", "text-halo-color": "#1a1916" },
  place_village: { "text-color": "#c9bfae", "text-halo-color": "#1a1916" },
  place_town: { "text-color": "#e2d8c7", "text-halo-color": "#1a1916" },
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
