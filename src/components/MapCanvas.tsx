import { useEffect, useRef, useState } from "react";
import { GeoJSONSource, Map as MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl";
import type { MapGeoJSONFeature, MapMouseEvent } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { FeatureCollection, Point as GeoPointGeometry } from "geojson";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Poi, Venue } from "../types";
import type { StatusKind } from "../lib/hours";
import { FERRARA_CENTER, MAP_STYLE_DARK_URL, MAP_STYLE_URL, MARKER_PALETTES } from "../lib/mapStyle";
import { BUILDING_LAYER_ID, applySceneTuning, setThreeD as applyThreeD } from "../lib/map3d";
import { addLandmarksLayer, type LandmarksHandle } from "../lib/landmarks3d";
import { FitIcon, LayersIcon, LegendIcon, LocateIcon, MapIcon } from "./icons";

export type MapState = "loading" | "ready" | "error";

// MapLibre risolve il worker con un URL relativo al bundle: indicandolo esplicitamente
// Vite lo emette come asset e il worker funziona anche nella build di produzione.
setWorkerUrl(workerUrl);

interface MarkerProps {
  id: string;
  name: string;
  shortName: string;
  category: string;
  status: StatusKind;
}

function venuesCollection(venues: Venue[], statuses: Map<string, StatusKind>): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: venues.map((venue) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [venue.geo.lng, venue.geo.lat] },
      properties: {
        id: venue.id,
        name: venue.name,
        shortName: venue.shortName,
        category: venue.category,
        status: statuses.get(venue.id) ?? "unknown",
        seats: venue.seatsTotal,
      },
    })),
  } as FeatureCollection<GeoPointGeometry, MarkerProps>;
}

function poisCollection(pois: Poi[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: pois.map((poi) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [poi.geo.lng, poi.geo.lat] },
      properties: { id: poi.id, name: poi.name, subtype: poi.subtype },
    })),
  } as FeatureCollection<GeoPointGeometry, { id: string; name: string; subtype: string }>;
}

const reduceMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function MapCanvas(props: {
  venues: Venue[];
  statuses: Map<string, StatusKind>;
  pois: Poi[];
  selectedId: string | null;
  userPosition: { lat: number; lng: number } | null;
  locating: boolean;
  /** Tema risolto (chiaro/scuro): decide stile della mappa, palette e scena 3D. */
  theme: "light" | "dark";
  onSelect: (id: string) => void;
  onLocate: () => void;
  onState: (state: MapState) => void;
  onThreeDChange?: (enabled: boolean) => void;
  /** Chiamata se i monumenti 3D non si caricano (rete lenta/assente): la mappa resta viva. */
  onLandmarksUnavailable?: () => void;
  /** Apre la legenda della mappa (dialogo gestito da App). */
  onLegend?: () => void;
}) {
  const { venues, statuses, pois, selectedId, userPosition, locating, theme, onSelect, onLocate, onState, onThreeDChange, onLandmarksUnavailable } = props;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const loadedRef = useRef(false);
  const selectRef = useRef(onSelect);
  const stateRef = useRef(onState);
  const [threeD, setThreeD] = useState(false);
  const [hasThreeD, setHasThreeD] = useState(false);
  const landmarksRef = useRef<LandmarksHandle | null>(null);
  const landmarksWarnedRef = useRef(false);

  selectRef.current = onSelect;
  stateRef.current = onState;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    // La palette dei livelli applicativi cambia con il tema (segnaposto,
    // etichette, POI, posizione); il componente viene rimontato al cambio tema.
    const palette = MARKER_PALETTES[theme];
    // Su telefono (o finestra stretta) i segnaposto sono più grandi e l area di
    // tocco è ~52 px: si toccano facilmente col pollice. Su desktop restano
    // compatti e precisi.
    const touchLike = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 760;
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container: containerRef.current,
        style: theme === "dark" ? MAP_STYLE_DARK_URL : MAP_STYLE_URL,
        center: [FERRARA_CENTER.lng, FERRARA_CENTER.lat],
        zoom: 14.1,
        minZoom: 11,
        maxZoom: 19,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        fadeDuration: 120,
      });
    } catch {
      stateRef.current("error");
      return;
    }
    mapRef.current = map;
    // Hook di verifica (E2E / QA): consente di leggere pitch, zoom e layer
    // senza modificare il comportamento dell app. Nessun dato utente.
    (window as unknown as { __fsmMap?: MapLibreMap }).__fsmMap = map;
    // Sorveglianza delle tessere di base: se dopo il caricamento dello stile
    // nessuna tessera di OpenMapTiles arriva (rete assente, fornitore bloccato),
    // la mappa non deve restare muta: si passa allo stato di errore con «Riprova».
    let baseTiles = 0;
    let tileWatchdog: number | null = null;
    const armTileWatchdog = (ms: number) => {
      if (tileWatchdog !== null) window.clearTimeout(tileWatchdog);
      tileWatchdog = window.setTimeout(() => {
        if (baseTiles === 0) stateRef.current("error");
      }, ms);
    };
    // Il watchdog parte subito, non solo dopo il load: se la rete e cosi lenta
    // che nemmeno il load arriva, la mappa non deve restare per sempre su
    // "Caricamento..." (dopo 8 s senza tessere si mostra l avviso con Riprova;
    // a 5 s l avviso di caricamento segnala la rete lenta, cfr. App.tsx).
    armTileWatchdog(8000);
    map.on("sourcedata", (event: { sourceId?: string; tile?: unknown; sourceDataType?: string }) => {
      if (event.sourceId !== "openmaptiles") return;
      if (!event.tile && event.sourceDataType !== "metadata" && event.sourceDataType !== "content") return;
      baseTiles += 1;
      if (tileWatchdog !== null) {
        window.clearTimeout(tileWatchdog);
        tileWatchdog = null;
      }
      // Appena arriva la prima tessera (se lo stile e gia caricato) la mappa e pronta;
      // se prima era scattato il watchdog, questo la riporta a ready senza ricaricare.
      if (loadedRef.current) stateRef.current("ready");
    });
    const syncCamera = () => {
      if (containerRef.current) containerRef.current.dataset.pitch = String(Math.round(map.getPitch() * 10) / 10);
    };
    map.on("move", syncCamera);
    map.on("pitch", syncCamera);
    map.on("rotate", syncCamera);
    // Niente controllo attribuzione MapLibre (il cerchio "i" da aprire): il
    // credito dati e una riga statica sempre visibile resa sotto (.map-credit),
    // con i tre link a OpenStreetMap, OpenMapTiles e OpenFreeMap.
    map.addControl(new NavigationControl({ showCompass: false, visualizePitch: false }), "top-right");

    map.on("load", () => {
      loadedRef.current = true;
      map.addSource("venues", { type: "geojson", data: venuesCollection(venues, statuses), promoteId: "id" });
      map.addSource("pois", { type: "geojson", data: poisCollection(pois), promoteId: "id" });
      map.addSource("user", { type: "geojson", data: { type: "FeatureCollection", features: [] } });

      map.addLayer({
        id: "venues-halo",
        type: "circle",
        source: "venues",
        paint: {
          "circle-radius": ["case", ["boolean", ["feature-state", "selected"], false], touchLike ? 21 : 15, touchLike ? 16 : 11],
          "circle-color": ["match", ["get", "status"], "open", palette.status.open, "closing-soon", palette.status["closing-soon"], "closed", palette.status.closed, "unknown", palette.status.unknown, "expired", palette.status.expired, palette.status.closed],
          "circle-opacity": ["case", ["boolean", ["feature-state", "selected"], false], 0.24, 0.16],
          "circle-blur": 0.4,
        },
      });
      map.addLayer({
        id: "venues-points",
        type: "circle",
        source: "venues",
        paint: {
          "circle-radius": ["case", ["boolean", ["feature-state", "selected"], false], touchLike ? 13 : 9, touchLike ? 10.5 : 7],
          "circle-color": ["match", ["get", "status"], "open", palette.status.open, "closing-soon", palette.status["closing-soon"], "closed", palette.status.closed, "unknown", palette.status.unknown, "expired", palette.status.expired, palette.status.closed],
          "circle-stroke-width": touchLike ? 2.8 : 2,
          "circle-stroke-color": palette.stroke,
          "circle-stroke-opacity": 0.95,
        },
      });
      map.addLayer({
        id: "venues-labels",
        type: "symbol",
        source: "venues",
        minzoom: 13.7,
        layout: {
          "text-field": ["get", "shortName"],
          "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 14, touchLike ? 11.5 : 10.5, 16, touchLike ? 13.5 : 12, 18, touchLike ? 15 : 13.5],
          "text-offset": [0, touchLike ? 1.6 : 1.15],
          "text-anchor": "top",
          "text-max-width": 8,
          "text-optional": true,
          "text-padding": touchLike ? 6 : 4,
          "text-allow-overlap": false,
          "symbol-sort-key": ["get", "seats"],
        },
        paint: {
          "text-color": palette.labelInk,
          "text-halo-color": palette.labelHalo,
          "text-halo-width": touchLike ? 2 : 1.6,
          "text-halo-blur": 0.4,
        },
      });

      map.addLayer({
        id: "pois-points",
        type: "circle",
        source: "pois",
        paint: {
          "circle-radius": touchLike ? 6 : 4.2,
          "circle-color": palette.poi,
          "circle-stroke-width": touchLike ? 2.2 : 1.6,
          "circle-stroke-color": palette.stroke,
        },
      });
      map.addLayer({
        id: "pois-labels",
        type: "symbol",
        source: "pois",
        minzoom: 12.8,
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": touchLike ? 11.5 : 10.5,
          "text-offset": [0, touchLike ? 1.4 : 1.1],
          "text-anchor": "top",
          "text-optional": true,
          "text-padding": touchLike ? 5 : 3,
        },
        paint: {
          "text-color": palette.poiLabel,
          "text-halo-color": palette.poiLabelHalo,
          "text-halo-width": touchLike ? 1.9 : 1.5,
        },
      });

      map.addLayer({
        id: "user-ring",
        type: "circle",
        source: "user",
        paint: { "circle-radius": 16, "circle-color": palette.user, "circle-opacity": 0.18 },
      });
      map.addLayer({
        id: "user-dot",
        type: "circle",
        source: "user",
        paint: {
          "circle-radius": 6.5,
          "circle-color": palette.user,
          "circle-stroke-width": 2.5,
          "circle-stroke-color": palette.stroke,
        },
      });

      applySceneTuning(map, theme === "dark");
      // applySceneTuning() di map3d.ts mostra la layer `building-3d` al load:
      // lo stato di default della mappa resta 2D, quindi la estrusione viene
      // nascosta finché l'utente non attiva il pulsante 3D (che la ri-mostra).
      map.setLayoutProperty(BUILDING_LAYER_ID, "visibility", "none");
      setHasThreeD(Boolean(map.getLayer("building-3d")));
      syncCamera();
      if (baseTiles > 0) {
        if (tileWatchdog !== null) {
          window.clearTimeout(tileWatchdog);
          tileWatchdog = null;
        }
        stateRef.current("ready");
      } else {
        // Stile caricato ma nessuna tessera ancora: si resta in "Caricamento"
        // (con il credito dati nell avviso) finche non arrivano o scatta il watchdog.
        armTileWatchdog(3000);
      }
    });

    let failed = false;
    map.on("error", (event: { error?: { message?: string } }) => {
      const message = String((event && event.error && event.error.message) || "");
      const isTile = /tile|glyph|sprite|source/i.test(message);
      if (!loadedRef.current && !failed && !isTile) {
        failed = true;
        stateRef.current("error");
      }
    });

    const clickTargets = ["venues-points", "pois-points"];
    // Area di tocco: ~52 px di lato su telefono (dito), 20 px su desktop (mouse).
    // Tra i segnaposto nell area si sceglie il più vicino al punto toccato.
    const hitHalf = touchLike ? 26 : 10;
    map.on("click", (event: MapMouseEvent) => {
      const heard = map.queryRenderedFeatures(
        [
          [event.point.x - hitHalf, event.point.y - hitHalf],
          [event.point.x + hitHalf, event.point.y + hitHalf],
        ],
        { layers: clickTargets },
      );
      const byDistance = (features: MapGeoJSONFeature[]): MapGeoJSONFeature[] =>
        features
          .map((feature) => {
            const geometry = feature.geometry as unknown as { coordinates?: [number, number] } | undefined;
            const coordinates = geometry?.coordinates;
            if (!coordinates) return { feature, distance: Number.POSITIVE_INFINITY };
            const point = map.project(coordinates);
            return { feature, distance: Math.hypot(point.x - event.point.x, point.y - event.point.y) };
          })
          .sort((a, b) => a.distance - b.distance)
          .map((item) => item.feature);
      const venueHits = byDistance(heard.filter((feature: MapGeoJSONFeature) => feature.layer && feature.layer.id === "venues-points"));
      if (venueHits.length > 0) {
        const ids: string[] = [];
        for (const hit of venueHits) {
          const id = String((hit.properties && hit.properties.id) || "");
          if (id && !ids.includes(id)) ids.push(id);
        }
        if (ids.length > 0) {
          selectRef.current(ids[0] as string);
          return;
        }
      }
      const poiHits = byDistance(heard.filter((feature: MapGeoJSONFeature) => feature.layer && feature.layer.id === "pois-points"));
      const poiHit = poiHits[0];
      if (poiHit) {
        selectRef.current("poi:" + String(poiHit.properties && poiHit.properties.id));
      }
    });

    map.on("mouseenter", "venues-points", () => {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", "venues-points", () => {
      map.getCanvas().style.cursor = "";
    });
    map.on("mouseenter", "pois-points", () => {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", "pois-points", () => {
      map.getCanvas().style.cursor = "";
    });

    return () => {
      if (tileWatchdog !== null) window.clearTimeout(tileWatchdog);
      const scope = window as unknown as { __fsmMap?: MapLibreMap };
      if (scope.__fsmMap === map) delete scope.__fsmMap;
      map.remove();
      mapRef.current = null;
      loadedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const source = map.getSource("venues") as GeoJSONSource | undefined;
    if (source) source.setData(venuesCollection(venues, statuses));
  }, [venues, statuses]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const source = map.getSource("pois") as GeoJSONSource | undefined;
    if (source) source.setData(poisCollection(pois));
  }, [pois]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current || !selectedId || selectedId.startsWith("poi:")) return;
    const venue = venues.find((item) => item.id === selectedId);
    if (!venue) return;
    map.easeTo({
      center: [venue.geo.lng, venue.geo.lat],
      zoom: Math.max(map.getZoom(), 16),
      duration: reduceMotion() ? 0 : 620,
      offset: [0, -40],
    });
  }, [selectedId, venues]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const source = map.getSource("user") as GeoJSONSource | undefined;
    if (!source) return;
    if (!userPosition) {
      source.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    source.setData({
      type: "FeatureCollection",
      features: [
        { type: "Feature", geometry: { type: "Point", coordinates: [userPosition.lng, userPosition.lat] }, properties: {} },
      ],
    });
    map.easeTo({ center: [userPosition.lng, userPosition.lat], zoom: Math.max(map.getZoom(), 15.4), duration: reduceMotion() ? 0 : 700 });
  }, [userPosition]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current || !hasThreeD) return;
    applyThreeD(map, threeD, reduceMotion());
    // Monumenti 3D (Blender + Three.js): layer aggiunto solo in 3D e caricato
    // in modo pigro; in 2D viene rimosso. Se fallisce, la mappa resta viva.
    if (threeD) {
      if (!landmarksRef.current) {
        const handle = addLandmarksLayer(map, { dark: theme === "dark" });
        landmarksRef.current = handle;
        void handle.ready.then((ok) => {
          if (!ok && !landmarksWarnedRef.current) {
            landmarksWarnedRef.current = true;
            onLandmarksUnavailable?.();
          }
        });
      } else {
        landmarksRef.current.setVisible(true);
      }
    } else {
      const handle = landmarksRef.current;
      landmarksRef.current = null;
      landmarksWarnedRef.current = false;
      handle?.remove();
    }
    const sync = () => {
      if (containerRef.current) containerRef.current.dataset.pitch = String(Math.round(map.getPitch() * 10) / 10);
    };
    map.once("moveend", sync);
    const timer = window.setTimeout(sync, 900);
    return () => {
      window.clearTimeout(timer);
      map.off("moveend", sync);
    };
    // theme: la mappa viene ricreata al cambio tema (key in App), il layer
    // vecchio sparisce con la mappa; qui basta il tema corrente alla creazione.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threeD, hasThreeD]);

  // Alla chiusura del componente (cambio tema, cambio rotta, unmount) i
  // monumenti 3D e il renderer Three vengono rimossi insieme alla mappa.
  useEffect(
    () => () => {
      const handle = landmarksRef.current;
      landmarksRef.current = null;
      try {
        handle?.remove();
      } catch {
        /* mappa gia distrutta */
      }
    },
    [],
  );

  const fitAll = () => {
    const map = mapRef.current;
    if (!map) return;
    if (venues.length === 0) return;
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;
    for (const venue of venues) {
      minLng = Math.min(minLng, venue.geo.lng);
      maxLng = Math.max(maxLng, venue.geo.lng);
      minLat = Math.min(minLat, venue.geo.lat);
      maxLat = Math.max(maxLat, venue.geo.lat);
    }
    map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      { padding: { top: 120, bottom: 300, left: 40, right: 40 }, duration: reduceMotion() ? 0 : 700, maxZoom: 15.5 },
    );
  };

  return (
    <>
      <div id="map" ref={containerRef} aria-label="Mappa interattiva delle sale studio di Ferrara" role="application" />
      <div className="map-credit" role="note" aria-label="Fonti dei dati cartografici">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
        <span className="sep" aria-hidden="true">·</span>
        <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a>
        <span className="sep" aria-hidden="true">·</span>
        <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>
      </div>
      <div className="map-controls">
        <button className="icon-btn" type="button" onClick={onLocate} disabled={locating} aria-label={locating ? "Ricerca della posizione in corso" : "Mostra la mia posizione"} title="La mia posizione">
          {locating ? <MapIcon size={20} /> : <LocateIcon size={20} />}
        </button>
        <button
          className="icon-btn map-3d-btn"
          type="button"
          onClick={() => {
            // Gli effetti collaterali (toast, riduzione del foglio) stanno FUORI
            // dall updater: chiamare onThreeDChange dentro setThreeD eseguiva
            // setState del genitore durante il render e su CI il toast a volte
            // non compariva (run 14). Qui e un normale handler di evento.
            const next = !threeD;
            setThreeD(next);
            onThreeDChange?.(next);
          }}
          aria-pressed={threeD}
          aria-label="Vista 3D degli edifici"
          title={threeD ? "Torna alla vista in pianta" : "Attiva la vista 3D degli edifici"}
          disabled={!hasThreeD}
        >
          <LayersIcon size={19} />
          <span className="map-3d-label" aria-hidden="true">3D</span>
        </button>
        <button className="icon-btn map-fit-btn" type="button" onClick={fitAll} aria-label="Inquadra tutte le sedi" title="Inquadra tutte le sedi">
          <FitIcon size={20} />
        </button>
        <button
          className="icon-btn map-legend-btn"
          type="button"
          onClick={() => props.onLegend?.()}
          aria-label="Legenda della mappa"
          aria-haspopup="dialog"
          title="Legenda della mappa"
        >
          <LegendIcon size={20} />
        </button>
      </div>
    </>
  );
}
