import type { Map as MapLibreMap } from "maplibre-gl";
import monumentMasks from "../data/monument-masks.json";

/**
 * Resa 3D "cartografica" della mappa.
 *
 * Lo stile pubblico `liberty` di OpenFreeMap contiene già il layer
 * `building-3d` (`fill-extrusion`, minzoom 14) ma NON dichiara né `sky` né una
 * luce propria: la vista inclinata risultava piatta e senza orizzonte.
 * Qui aggiungiamo solo ciò che manca allo stile, lasciando intatti i dati:
 * le altezze restano `render_height` di OpenMapTiles, non vengono mai riscritte.
 *
 * Riferimenti verificati in `docs/MAP_RESEARCH.md`.
 */

export const BUILDING_LAYER_ID = "building-3d";

/** Lo stile espone il layer 3D solo da questo zoom: sotto, gli edifici non esistono. */
export const BUILDING_MIN_ZOOM = 14;

/** Camera della vista 3D: inclinazione e rotazione come nella ricetta OpenFreeMap. */
export const THREE_D_PITCH = 57;
export const THREE_D_BEARING = -21;

/** Sotto questo zoom il 3D sarebbe invisibile: prima si avvicina, poi si inclina. */
const MIN_3D_ZOOM = 15.2;

/**
 * Cielo e foschia. I valori predefiniti di MapLibre sono azzurro pieno
 * (`#88C6FC`) con bianco pieno all'orizzonte: troppo saturi su una mappa chiara.
 * Questi sono desaturati e coerenti con la tavolozza dell'app.
 */
export const SKY_SPEC = {
  "sky-color": "#a9ccea",
  "horizon-color": "#fff1dc",
  "fog-color": "#f5ecdc",
  "fog-ground-blend": 0.14,
  "horizon-fog-blend": 0.38,
  "sky-horizon-blend": 0.5,
  "atmosphere-blend": 0.9,
};

/**
 * Cielo del tema scuro: notte desaturata, senza blu acceso, con foschia calda
 * all'orizzonte per staccare gli edifici dal fondo.
 */
export const DARK_SKY_SPEC = {
  "sky-color": "#0a1524",
  "horizon-color": "#2b2a33",
  "fog-color": "#131a22",
  "fog-ground-blend": 0.16,
  "horizon-fog-blend": 0.42,
  "sky-horizon-blend": 0.5,
  "atmosphere-blend": 0.85,
};

/**
 * Luce direzionale. Il default MapLibre (`intensity: 0.5`, bianco pieno) non
 * distingue le facciate: i volumi sembrano macchie. Alzando l'intensità e
 * spostando la sorgente le pareti si separano per orientamento.
 */
export const LIGHT_SPEC = {
  anchor: "viewport" as const,
  color: "#fff2dc",
  intensity: 1.0,
  position: [1.4, 200, 30] as [number, number, number],
};

/** Luce del tema scuro: più bassa e più calda, per non bruciare i volumi. */
export const DARK_LIGHT_SPEC = {
  anchor: "viewport" as const,
  color: "#ffd6ad",
  intensity: 0.9,
  position: [1.4, 200, 30] as [number, number, number],
};

/**
 * Colore degli edifici in 3D: una rampa terracotta legata all'altezza reale
 * (render_height, in metri) invece di un unico tono piatto. Ferrara è la
 * "città rossa": i tetti bassi sono sabbia chiara, i palazzi più alti scendono
 * verso il cotto profondo. Il contrasto con il fondo chiaro rende i volumi
 * immediatamente leggibili (prima erano beige su beige).
 * Nel tema scuro la rampa parte da un cotto bruno e sale verso l'ambra chiara,
 * così gli edifici brillano sul fondo blu notte.
 */
export const BUILDING_RAMP_LIGHT = [
  "interpolate", ["linear"], ["coalesce", ["get", "render_height"], 8],
  0, "#fbe7c8",
  8, "#f4cd9c",
  16, "#e9ab6f",
  28, "#d88248",
  42, "#bb5f2e",
  60, "#9c4a24",
];

export const BUILDING_RAMP_DARK = [
  "interpolate", ["linear"], ["coalesce", ["get", "render_height"], 8],
  0, "#7a5236",
  10, "#9c633e",
  22, "#c67c46",
  36, "#e39655",
  52, "#f5b273",
];

/**
 * Esagerazione verticale dichiarata: l'altezza resta legata a render_height
 * (nessun dato inventato), ma viene resa 1,4x con un minimo di 7 m perche a
 * zoom 15,2 e con il foglio aperto gli edifici bassi sarebbero altrimenti
 * pochi pixel. E la stessa licenza cartografica dei map provider 3D.
 */
/**
 * Maschere dei monumenti 3D (src/data/monument-masks.json, generato da
 * scripts/build-monument-masks.mjs, anelli OSM): l'estrusione generica
 * building-3d viene "spenta" (altezza 0,01 m e colore della base) sugli
 * edifici che intersecano le impronte del Castello e di Palazzo della
 * Ragione, dove il modello 3D e l unica lettura. Senza maschera gli edifici
 * OSM sotto il Castello (fino a 48 m) e il blocco del castello (5 m) coprono
 * il modello e fanno z-fighting. MapLibre non supporta "within" sui poligoni:
 * si usa "distance" verso la maschera MultiPolygon (0 = dentro o a contatto).
 */
const MONUMENT_MASK = monumentMasks.mask as unknown as never;
const IN_MONUMENT_MASK = ["<=", ["distance", MONUMENT_MASK], 0.35];
const FLAT_BUILDING_HEIGHT = 0.01;
const BASE_BUILDING_FILL = { light: "#f0d6b4", dark: "#3d3229" };

export const BUILDING_HEIGHT_SPEC = [
  "case",
  IN_MONUMENT_MASK,
  FLAT_BUILDING_HEIGHT,
  ["max", 7, ["*", ["coalesce", ["get", "render_height"], 10], 1.4]],
];

const BUILDING_3D_OPACITY = 1;

export function hasBuildingLayer(map: MapLibreMap): boolean {
  try {
    return Boolean(map.getLayer(BUILDING_LAYER_ID));
  } catch {
    return false;
  }
}

/**
 * Applica cielo, luce e resa degli edifici per il tema corrente. Da chiamare
 * dopo `load`. Non lancia: se lo stile non supporta una proprietà, la salta.
 */
export function applySceneTuning(map: MapLibreMap, dark = false): void {
  try {
    map.setSky(dark ? DARK_SKY_SPEC : SKY_SPEC);
  } catch {
    /* cielo non supportato: la mappa resta utilizzabile */
  }
  try {
    map.setLight(dark ? DARK_LIGHT_SPEC : LIGHT_SPEC);
  } catch {
    /* luce non supportata */
  }
  if (!hasBuildingLayer(map)) return;
  try {
    // La rampa è un'espressione: MapLibre la valuta per ogni edificio in base
    // a render_height; niente colori piatti, niente altezze inventate.
    // La tipizzazione di MapLibre non esporta ExpressionSpecification: il cast
    // resta confinato a questa chiamata, l'espressione e quella dello stile.
    // (MapLibre non esporta il tipo ExpressionSpecification: il cast resta qui.)
    // Sotto i monumenti il colore torna quello della base 2D (niente terracotta
    // 3D dove il modello copre), altrove la rampa legata a render_height.
    const ramp = [
      "case",
      IN_MONUMENT_MASK,
      dark ? BASE_BUILDING_FILL.dark : BASE_BUILDING_FILL.light,
      dark ? BUILDING_RAMP_DARK : BUILDING_RAMP_LIGHT,
    ] as unknown as never;
    const height = BUILDING_HEIGHT_SPEC as unknown as never;
    map.setPaintProperty(BUILDING_LAYER_ID, "fill-extrusion-color", ramp);
    map.setPaintProperty(BUILDING_LAYER_ID, "fill-extrusion-height", height);
    map.setPaintProperty(BUILDING_LAYER_ID, "fill-extrusion-opacity", BUILDING_3D_OPACITY);
    map.setPaintProperty(BUILDING_LAYER_ID, "fill-extrusion-vertical-gradient", true);
  } catch {
    /* paint non modificabile: si tengono i valori dello stile */
  }
}

function hideLayer(map: MapLibreMap, hide: boolean): void {
  if (!hasBuildingLayer(map)) return;
  try {
    map.setLayoutProperty(BUILDING_LAYER_ID, "visibility", hide ? "none" : "visible");
  } catch {
    /* niente da fare */
  }
}

/**
 * Accende o spegne la vista 3D.
 *
 * Accendendo: avvicina se serve (sotto zoom 14 gli edifici non esistono),
 * inclina e ruota la camera, abilita la rotazione col trascinamento.
 * Spegnendo: riporta la camera in pianta e disabilita la rotazione.
 */
export function setThreeD(map: MapLibreMap, enabled: boolean, reduceMotion: boolean): void {
  const duration = reduceMotion ? 0 : 620;
  const usable = hasBuildingLayer(map);

  if (enabled && usable) {
    if (map.getZoom() < MIN_3D_ZOOM) {
      map.easeTo({ zoom: MIN_3D_ZOOM, pitch: THREE_D_PITCH, bearing: THREE_D_BEARING, duration });
    } else {
      map.easeTo({ pitch: THREE_D_PITCH, bearing: THREE_D_BEARING, duration });
    }
    hideLayer(map, false);
    map.dragRotate.enable();
    map.touchZoomRotate.enableRotation();
    return;
  }

  map.easeTo({ pitch: 0, bearing: 0, duration });
  hideLayer(map, true);
  map.dragRotate.disable();
  map.touchZoomRotate.disableRotation();
}
