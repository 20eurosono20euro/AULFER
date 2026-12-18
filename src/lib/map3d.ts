import type { Map as MapLibreMap } from "maplibre-gl";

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
  "sky-color": "#c9dceb",
  "horizon-color": "#f5f2ea",
  "fog-color": "#ebeeef",
  "fog-ground-blend": 0.12,
  "horizon-fog-blend": 0.35,
  "sky-horizon-blend": 0.45,
  "atmosphere-blend": 0.9,
};

/**
 * Cielo del tema scuro: notte desaturata, senza blu acceso, con foschia calda
 * all'orizzonte per staccare gli edifici dal fondo.
 */
export const DARK_SKY_SPEC = {
  "sky-color": "#0f1720",
  "horizon-color": "#26292c",
  "fog-color": "#191b1d",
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
  color: "#fff6e8",
  intensity: 0.9,
  position: [1.2, 210, 36] as [number, number, number],
};

/** Luce del tema scuro: più bassa e più calda, per non bruciare i volumi. */
export const DARK_LIGHT_SPEC = {
  anchor: "viewport" as const,
  color: "#ffe6c6",
  intensity: 0.72,
  position: [1.2, 210, 36] as [number, number, number],
};

/**
 * Colore degli edifici in 3D: una rampa legata all'altezza reale
 * (render_height, in metri) invece di un unico tono piatto. Gli edifici bassi
 * restano chiari e caldi, i palazzi più alti scendono verso un ocra profondo:
 * la città acquista gerarchia e le facciate si leggono meglio.
 * Nel tema scuro la rampa parte da un grigio caldo poco sopra il terreno e
 * sale verso un ocra più chiaro, così i volumi emergono dal fondo notturno.
 */
export const BUILDING_RAMP_LIGHT = [
  "interpolate", ["linear"], ["coalesce", ["get", "render_height"], 8],
  0, "#efe5d3",
  10, "#e4d7c1",
  22, "#d6c4a9",
  38, "#c6b191",
];

export const BUILDING_RAMP_DARK = [
  "interpolate", ["linear"], ["coalesce", ["get", "render_height"], 8],
  0, "#3b352e",
  12, "#4b4339",
  26, "#5c5244",
  42, "#6c604f",
];

const BUILDING_3D_OPACITY = 0.94;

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
    const ramp = (dark ? BUILDING_RAMP_DARK : BUILDING_RAMP_LIGHT) as unknown as never;
    map.setPaintProperty(BUILDING_LAYER_ID, "fill-extrusion-color", ramp);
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
