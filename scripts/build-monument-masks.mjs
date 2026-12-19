/**
 * Genera src/data/monument-masks.json: le impronte dei monumenti 3D usate per
 * "spegnere" l'estrusione generica di OpenMapTiles (building-3d) sotto i modelli.
 *
 * Perche: l'estrusione generica usa max(7, render_height x 1,4) e non conosce i
 * nostri modelli; nella zona del Castello gli edifici OSM (fino a 48 m) e il
 * blocco del castello (5 m) convivono con le mura del modello, coprendolo e
 * facendo z-fighting. Il filtro "within" di MapLibre funziona solo sui punti,
 * quindi la resa usa l'espressione "distance" verso queste maschere.
 *
 * Le maschere sono ricavate da data/landmarks.json (stessi anelli OSM, ODbL):
 * - castello-estense: fossato (0,96), mura (0,99), cortile (0,99), 4 torri (0,99);
 * - palazzo-della-ragione: corpo (0,99) + Torre dei Ribelli (0,99);
 * - cattedrale-san-giorgio: corpo (0,99);
 * - palazzo-diamanti: palazzo (0,95);
 * - palazzo-municipale: corpo (0,99) + torri Vittoria e Orologio (0,99).
 * I fattori < 1 restringono leggermente l'anello per non spegnere edifici
 * vicini che semplicemente toccano il bordo del monumento.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const data = JSON.parse(readFileSync(join(ROOT, "data", "landmarks.json"), "utf8"));

/** Anello [lat, lon] -> poligono GeoJSON [lon, lat] scalato attorno al centroide. */
function ringToPolygon(origin, ring, k) {
  const [lat0, lon0] = origin;
  const mx = 111320 * Math.cos((lat0 * Math.PI) / 180);
  const my = 110540;
  const local = ring.map(([lat, lon]) => [(lon - lon0) * mx, -(lat - lat0) * my]);
  const cx = local.reduce((s, p) => s + p[0], 0) / local.length;
  const cy = local.reduce((s, p) => s + p[1], 0) / local.length;
  const out = local.map(([x, y]) => {
    const sx = cx + (x - cx) * k;
    const sy = cy + (y - cy) * k;
    return [Number((lon0 + sx / mx).toFixed(7)), Number((lat0 - sy / my).toFixed(7))];
  });
  out.push(out[0]);
  return out;
}

const byId = (id) => data.landmarks.find((l) => l.id === id);
const polygons = [];

const castello = byId("castello-estense");
for (const ring of castello.moat) polygons.push(ringToPolygon(castello.origin, ring, 0.96));
for (const ring of castello.outer) polygons.push(ringToPolygon(castello.origin, ring, 0.99));
for (const ring of castello.inner) polygons.push(ringToPolygon(castello.origin, ring, 0.99));
for (const tower of castello.towers) polygons.push(ringToPolygon(castello.origin, tower.ring, 0.99));

const ragione = byId("palazzo-della-ragione");
for (const ring of ragione.outer) polygons.push(ringToPolygon(ragione.origin, ring, 0.99));
for (const tower of ragione.towers ?? []) polygons.push(ringToPolygon(ragione.origin, tower.ring, 0.99));

// Duomo: anello del corpo (0,99). Le "parti" OSM del duomo (18-35 m) sono
// tutte dentro il footprint; il modello copre quella impronta.
const duomo = byId("cattedrale-san-giorgio");
for (const ring of duomo.outer) polygons.push(ringToPolygon(duomo.origin, ring, 0.99));

// Diamanti: solo il palazzo (anello reale, 0,95 per non toccare i vicini).
// Il modello resta sull OBB (P1 D2 aperto): la maschera evita che l estrusione
// generica di 32 m copra il modello.
const diamanti = byId("palazzo-diamanti");
for (const ring of diamanti.outer) polygons.push(ringToPolygon(diamanti.origin, ring, 0.95));

// Municipale: corpo a corte (0,99) + torri della Vittoria e dell'Orologio (0,99).
const municipale = byId("palazzo-municipale");
for (const ring of municipale.outer) polygons.push(ringToPolygon(municipale.origin, ring, 0.99));
for (const tower of municipale.towers ?? []) polygons.push(ringToPolygon(municipale.origin, tower.ring, 0.99));

const out = {
  generated: "2026-12-19",
  source: "data/landmarks.json (anelli OSM, ODbL) — generato da scripts/build-monument-masks.mjs",
  note: "Poligoni (lon, lat) in cui l'estrusione generica building-3d viene spenta: i modelli 3D dei monumenti sono l'unica lettura 3D di quelle impronte.",
  mask: { type: "MultiPolygon", coordinates: polygons.map((p) => [p]) },
};
writeFileSync(join(ROOT, "src", "data", "monument-masks.json"), JSON.stringify(out, null, 2) + "\n");
console.log("monument-masks.json:", polygons.length, "poligoni,", out.mask.coordinates.length, "parti MultiPolygon");
