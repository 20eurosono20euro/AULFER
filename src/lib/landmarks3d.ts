import { MercatorCoordinate, type Map as MapLibreMap } from "maplibre-gl";

/**
 * Monumenti 3D di Ferrara: modelli GLB modellati con Blender 4.2 LTS
 * (scripts/blender/build_landmarks.py) da footprint e altezze OpenStreetMap,
 * disegnati nella mappa con un custom layer MapLibre + Three.js.
 *
 * - Caricamento pigro: Three.js, GLTFLoader e i GLB vengono scaricati solo
 *   quando si attiva la vista 3D (non entrano nel bundle iniziale ne nel
 *   precache del service worker; il service worker li mette in cache runtime
 *   alla prima richiesta, vedi vite.config.ts).
 * - I modelli compaiono solo in 3D: attivando il 3D il layer viene aggiunto,
 *   tornando in pianta viene rimosso.
 * - Se il caricamento fallisce (rete, WebGL) la mappa resta pienamente
 *   funzionante: il layer non viene aggiunto e l errore e esposto solo
 *   nell hook di verifica (window.__fsmLandmarks).
 */

export interface LandmarkModel {
  id: string;
  name: string;
  short: string;
  file: string;
  /** sha1 (12 hex) del GLB: accodato come ?v= per il cache-busting. */
  sha1?: string;
  origin: [number, number];
  height: number;
  kind: string;
  tris: number;
  bounds: { x: [number, number]; y: [number, number]; z: [number, number] };
  osm: string[];
  sources: { height: string; footprint: string };
  note: string;
}

export interface LandmarksManifest {
  source: string;
  footprintData: string;
  license: string;
  generated: string;
  upAxis: string;
  units: string;
  orientation: string;
  totalTris: number;
  totalBytes: number;
  landmarks: LandmarkModel[];
}

export interface LandmarksHandle {
  layerId: string;
  ready: Promise<boolean>;
  count: number;
  remove: () => void;
  setVisible: (visible: boolean) => void;
}

export const LANDMARKS_LAYER_ID = "landmarks-3d";
export const LANDMARKS_MANIFEST_URL = "/models/landmarks/manifest.json";

interface LandmarksHook {
  ready: boolean;
  count: number;
  layerId: string;
  error: string | null;
  ids: string[];
  visible: boolean;
  setVisible: (visible: boolean) => void;
}

declare global {
  interface Window {
    __fsmLandmarks?: LandmarksHook;
  }
}

type ThreeNamespace = typeof import("three");
type GltfLoaderModule = typeof import("three/examples/jsm/loaders/GLTFLoader.js");

interface ThreeRendererLike {
  autoClear: boolean;
  outputColorSpace: string;
  resetState: () => void;
  render: (scene: unknown, camera: unknown) => void;
  dispose: () => void;
}

export function addLandmarksLayer(map: MapLibreMap, options: { dark: boolean }): LandmarksHandle {
  let disposed = false;
  let visible = true;
  let count = 0;
  let ids: string[] = [];
  const groups: Array<{ visible: boolean }> = [];
  let renderer: ThreeRendererLike | null = null;
  let cleanupRenderer: (() => void) | null = null;

  const publish = (error: string | null): void => {
    window.__fsmLandmarks = {
      ready: error === null,
      count,
      layerId: LANDMARKS_LAYER_ID,
      error,
      ids: [...ids],
      visible,
      setVisible: (value: boolean) => handle.setVisible(value),
    };
  };

  const handle: LandmarksHandle = {
    layerId: LANDMARKS_LAYER_ID,
    ready: Promise.resolve(false),
    count: 0,
    remove: () => {
      disposed = true;
      try {
        cleanupRenderer?.();
      } catch {
        /* niente */
      }
      cleanupRenderer = null;
      renderer = null;
      groups.length = 0;
      try {
        if (map.getLayer(LANDMARKS_LAYER_ID)) map.removeLayer(LANDMARKS_LAYER_ID);
      } catch {
        /* mappa non piu disponibile */
      }
      if (window.__fsmLandmarks) delete window.__fsmLandmarks;
      map.triggerRepaint();
    },
    setVisible: (value: boolean) => {
      visible = value;
      for (const item of groups) item.visible = value;
      if (window.__fsmLandmarks) window.__fsmLandmarks.visible = value;
      map.triggerRepaint();
    },
  };

  handle.ready = (async () => {
    try {
      const [THREE, gltfModule]: [ThreeNamespace, GltfLoaderModule] = await Promise.all([
        import("three"),
        import("three/examples/jsm/loaders/GLTFLoader.js"),
      ]);
      if (disposed) return false;
      // Manifest sempre fresco lato HTTP (no-store); il service worker lo
      // serve con NetworkFirst e tiene la copia in cache solo come fallback
      // offline. Contiene gli hash ?v= dei GLB: se restasse in cache vecchia,
      // i client continuerebbero a chiedere i modelli vecchi.
      const response = await fetch(LANDMARKS_MANIFEST_URL, { cache: "no-store" });
      if (!response.ok) throw new Error("manifest " + response.status);
      const manifest = (await response.json()) as LandmarksManifest;
      const loader = new gltfModule.GLTFLoader();
      // I GLB vengono scaricati con un timeout (20 s) e poi passati a parseAsync:
      // su rete molto lenta il 3D non resta appeso e la mappa usa il fallback.
      const loaded = await Promise.all(
        manifest.landmarks.map(async (landmark) => {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 20_000);
          try {
            // Cache-busting: i GLB hanno URL stabili e cache lunga (HTTP 30
            // giorni + CacheFirst del service worker). Senza ?v=<sha1> un
            // modello aggiornato resterebbe quello vecchio sul dispositivo.
            const version = landmark.sha1 ? "?v=" + landmark.sha1 : "";
            const response = await fetch("/" + landmark.file + version, { signal: controller.signal });
            if (!response.ok) throw new Error("modello " + landmark.id + ": " + response.status);
            const buffer = await response.arrayBuffer();
            const gltf = await loader.parseAsync(buffer, "/models/landmarks/");
            return { landmark, gltf };
          } finally {
            window.clearTimeout(timer);
          }
        }),
      );
      if (disposed) return false;

      const scene = new THREE.Scene();
      scene.add(new THREE.AmbientLight(0xfff2e0, options.dark ? 0.95 : 1.15));
      const sun = new THREE.DirectionalLight(0xfff3df, options.dark ? 2.1 : 2.4);
      sun.position.set(70, 150, 40);
      scene.add(sun);
      const fill = new THREE.DirectionalLight(0xbcd6ff, options.dark ? 0.55 : 0.45);
      fill.position.set(-80, 60, -60);
      scene.add(fill);

      for (const { landmark, gltf } of loaded) {
        const root = gltf.scene;
        root.traverse((node: unknown) => {
          const mesh = node as { isMesh?: boolean; frustumCulled?: boolean; material?: unknown };
          if (!mesh.isMesh) return;
          mesh.frustumCulled = false;
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const material of materials) {
            const m = material as {
              side?: number;
              polygonOffset?: boolean;
              polygonOffsetFactor?: number;
              polygonOffsetUnits?: number;
              roughness?: number;
              metalness?: number;
              needsUpdate?: boolean;
            };
            // I modelli sono l autorevole lettura 3D dei monumenti: devono
            // vincere il depth test contro l estrusione generica della mappa.
            m.side = THREE.DoubleSide;
            m.polygonOffset = true;
            m.polygonOffsetFactor = -2;
            m.polygonOffsetUnits = -2;
            m.roughness = Math.min(1, m.roughness ?? 0.8);
            m.metalness = 0;
            m.needsUpdate = true;
          }
        });
        const group = new THREE.Group();
        group.add(root);
        group.frustumCulled = false;
        group.matrixAutoUpdate = false;
        const origin = MercatorCoordinate.fromLngLat([landmark.origin[1], landmark.origin[0]], 0);
        const scale = origin.meterInMercatorCoordinateUnits();
        // MapLibre: X est, Y sud, Z su (unita Mercator). Three/glTF: Y su.
        // Il modello (glTF) ha X est, Y su, Z sud; rotateX(+90) porta Y->su
        // e Z->nord... la combinazione usata e quella dell esempio ufficiale
        // MapLibre "Add a 3D model": translation * rotateX(pi/2) * scale.
        group.matrix = new THREE.Matrix4()
          .makeTranslation(origin.x, origin.y, origin.z)
          .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))
          .multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
        group.visible = visible;
        scene.add(group);
        groups.push(group as unknown as { visible: boolean });
        ids.push(landmark.id);
      }
      count = groups.length;

      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 1000);
      camera.matrixAutoUpdate = false;

      const customLayer = {
        id: LANDMARKS_LAYER_ID,
        type: "custom" as const,
        renderingMode: "3d" as const,
        onAdd: (mapInstance: MapLibreMap, gl: WebGL2RenderingContext) => {
          const instance = new THREE.WebGLRenderer({ canvas: mapInstance.getCanvas(), context: gl, antialias: true, alpha: false });
          instance.autoClear = false;
          instance.outputColorSpace = THREE.SRGBColorSpace;
          renderer = instance as unknown as ThreeRendererLike;
        },
        render: (_gl: WebGL2RenderingContext, args: unknown) => {
          if (!renderer || disposed) return;
          // MapLibre 6 passa un oggetto CustomRenderMethodInput (non piu la
          // matrice nuda): per un custom layer mercator la matrice e
          // defaultProjectionData.mainMatrix (fallback: modelViewProjectionMatrix).
          const input = args as { defaultProjectionData?: { mainMatrix?: ArrayLike<number> }; modelViewProjectionMatrix?: ArrayLike<number> };
          const matrix = input.defaultProjectionData?.mainMatrix ?? input.modelViewProjectionMatrix;
          if (!matrix) return;
          renderer.resetState();
          camera.projectionMatrix = new THREE.Matrix4().fromArray(Array.from(matrix));
          renderer.render(scene, camera);
        },
      };

      const beforeId = map.getLayer("venues-halo") ? "venues-halo" : undefined;
      if (map.getLayer(LANDMARKS_LAYER_ID)) map.removeLayer(LANDMARKS_LAYER_ID);
      map.addLayer(customLayer as unknown as Parameters<MapLibreMap["addLayer"]>[0], beforeId);
      map.triggerRepaint();
      cleanupRenderer = () => {
        try {
          renderer?.dispose();
        } catch {
          /* niente */
        }
      };
      handle.count = count;
      publish(null);
      return true;
    } catch (error) {
      const message = String((error as Error)?.message ?? error);
      publish(message);
      return false;
    }
  })();

  return handle;
}
