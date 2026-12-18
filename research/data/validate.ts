/**
 * Validazione del dataset "Ferrara Study Map".
 * Esegue i controlli 1–8 del brief e scrive research/data/validation.json.
 * Uso: npx tsx research/data/validate.ts
 */
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import type { Dataset, Venue, Poi, HoursData, Weekday } from "../../src/types";
import { getStatus } from "../../src/lib/hours";
import { distanceMeters } from "../../src/lib/geo";
import { WEEKDAY_KEYS, parseMinutes, weekdayOf, addDays, isItalianHoliday } from "../../src/lib/time";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const read = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));

const dataset = read("data/venues.json") as Dataset;
const venues: Venue[] = dataset.venues;
const pois: Poi[] = dataset.pois;

const EXPECTED = { venues: 18, rooms: 35, seats: 1635 };
const out: Record<string, unknown> = {};

/* ---------------------------------------------------------------- 1. conteggi */
const roomCount = venues.reduce((n, v) => n + (v.rooms?.length ?? 0), 0);
const seatsSum = venues.reduce((n, v) => n + (v.seatsTotal ?? 0), 0);
const roomsSeatsSum = venues.reduce(
  (n, v) => n + (v.rooms ?? []).reduce((m, r) => m + (r.seats ?? 0), 0),
  0,
);
const perVenueRooms = venues.map((v) => ({ id: v.id, rooms: v.rooms.length, seats: v.seatsTotal }));

const countCheck = {
  venues: { actual: venues.length, expected: EXPECTED.venues, delta: venues.length - EXPECTED.venues },
  rooms: { actual: roomCount, expected: EXPECTED.rooms, delta: roomCount - EXPECTED.rooms },
  seats: { actual: seatsSum, expected: EXPECTED.seats, delta: seatsSum - EXPECTED.seats },
  metaDeclared: { venueCount: dataset.meta.venueCount, seatCount: dataset.meta.seatCount },
  roomsSeatsSum,
  seatsTotalVsRoomsDelta: seatsSum - roomsSeatsSum,
  perVenueRooms,
  venuesWithZeroRooms: venues.filter((v) => v.rooms.length === 0).map((v) => v.id),
};
out.counts = countCheck;

/* ---------------------------------------------------------------- 2. duplicati */
const byId = new Map<string, string[]>();
for (const v of venues) byId.set(v.id, [...(byId.get(v.id) ?? []), v.id]);
const dupIds = [...byId.entries()].filter(([, list]) => list.length > 1).map(([id]) => id);

const byName = new Map<string, string[]>();
for (const v of venues) {
  const key = v.name.trim().toLowerCase();
  byName.set(key, [...(byName.get(key) ?? []), v.id]);
}
const dupNames = [...byName.entries()].filter(([, list]) => list.length > 1);

const dupShort = new Map<string, string[]>();
for (const v of venues) {
  const key = v.shortName.trim().toLowerCase();
  dupShort.set(key, [...(dupShort.get(key) ?? []), v.id]);
}
const dupShortNames = [...dupShort.entries()].filter(([, list]) => list.length > 1);

const nearPairs: { a: string; b: string; meters: number }[] = [];
for (let i = 0; i < venues.length; i += 1) {
  for (let j = i + 1; j < venues.length; j += 1) {
    const d = distanceMeters(venues[i].geo, venues[j].geo);
    if (d < 1) nearPairs.push({ a: venues[i].id, b: venues[j].id, meters: Number(d.toFixed(3)) });
  }
}
const exactCoords = new Map<string, string[]>();
for (const v of venues) {
  const key = `${v.geo.lat},${v.geo.lng}`;
  exactCoords.set(key, [...(exactCoords.get(key) ?? []), v.id]);
}
const dupCoords = [...exactCoords.entries()].filter(([, list]) => list.length > 1);

out.duplicates = { dupIds, dupNames, dupShortNames, dupCoords, nearPairsUnder1m: nearPairs };

/* ------------------------------------------------------- 3. bbox Ferrara */
const BBOX = { latMin: 44.78, latMax: 44.90, lngMin: 11.55, lngMax: 11.7 };
const outside = venues
  .filter(
    (v) =>
      v.geo.lat < BBOX.latMin ||
      v.geo.lat > BBOX.latMax ||
      v.geo.lng < BBOX.lngMin ||
      v.geo.lng > BBOX.lngMax,
  )
  .map((v) => ({
    id: v.id,
    lat: v.geo.lat,
    lng: v.geo.lng,
    why: [
      v.geo.lat < BBOX.latMin ? "lat<44.78" : null,
      v.geo.lat > BBOX.latMax ? "lat>44.90" : null,
      v.geo.lng < BBOX.lngMin ? "lng<11.55" : null,
      v.geo.lng > BBOX.lngMax ? "lng>11.70" : null,
    ].filter(Boolean),
    precision: v.geo.precision,
    source: v.geo.source,
  }));

// distanza dal centro storico (Piazza Trento e Trieste ~ 44.8378, 11.6198)
const CENTER = { lat: 44.8378, lng: 11.6198 };
const farFromCenter = venues
  .map((v) => ({ id: v.id, meters: Math.round(distanceMeters(CENTER, v.geo)) }))
  .sort((a, b) => b.meters - a.meters)
  .slice(0, 5);

out.bbox = { bbox: BBOX, outside, farFromCenter };

/* ------------------------------------------------------- 4. campi mancanti */
const REQUIRED: (keyof Venue)[] = [
  "id",
  "name",
  "shortName",
  "category",
  "operator",
  "address",
  "geo",
  "rooms",
  "seatsTotal",
  "ac",
  "wifi",
  "accessible",
  "power",
  "access",
  "hours",
  "contacts",
  "photo",
  "notes",
  "sources",
];

function missingFields(v: Venue): string[] {
  const missing: string[] = [];
  for (const key of REQUIRED) {
    const value = v[key];
    if (value === undefined || value === null) missing.push(key);
    else if (typeof value === "string" && value.trim() === "") missing.push(`${key} (stringa vuota)`);
    else if (Array.isArray(value) && value.length === 0) missing.push(`${key} (array vuoto)`);
  }
  if (v.address) {
    for (const k of ["street", "cap", "city", "full"] as const) {
      if (!v.address[k] || String(v.address[k]).trim() === "") missing.push(`address.${k}`);
    }
  }
  if (v.geo) {
    for (const k of ["lat", "lng", "precision", "source"] as const) {
      if (v.geo[k] === undefined || v.geo[k] === null) missing.push(`geo.${k}`);
    }
  }
  if (v.contacts) {
    if (v.contacts.phone === null) missing.push("contacts.phone");
    if (v.contacts.email === null) missing.push("contacts.email");
    if (!v.contacts.website) missing.push("contacts.website");
  }
  return missing;
}

const missingByVenue = venues.map((v) => ({ id: v.id, missing: missingFields(v) }));
const accessUnknown = venues.filter((v) => v.access === "unknown").map((v) => v.id);
const powerUnknown = venues.filter((v) => v.power === "unknown").map((v) => v.id);
const bothUnknown = venues.filter((v) => v.access === "unknown" && v.power === "unknown").map((v) => v.id);
const acUnknown = venues.filter((v) => v.ac === "unknown").map((v) => v.id);
const accUnknown = venues.filter((v) => v.accessible === "unknown").map((v) => v.id);

const triStats = (field: "ac" | "accessible" | "power" | "access") => {
  const acc: Record<string, number> = {};
  for (const v of venues) acc[v[field]] = (acc[v[field]] ?? 0) + 1;
  return acc;
};

out.fields = {
  missingByVenue,
  accessUnknown,
  powerUnknown,
  bothUnknown,
  acUnknown,
  accessibleUnknown: accUnknown,
  triStats: {
    ac: triStats("ac"),
    accessible: triStats("accessible"),
    power: triStats("power"),
    access: triStats("access"),
  },
  wifiFalse: venues.filter((v) => v.wifi === false).map((v) => v.id),
  photoNull: venues.filter((v) => v.photo === null).map((v) => v.id),
  notesEmpty: venues.filter((v) => v.notes.length === 0).map((v) => v.id),
  sourcesEmpty: venues.filter((v) => v.sources.length === 0).map((v) => v.id),
  missingEmail: venues.filter((v) => v.contacts.email === null).map((v) => v.id),
  missingPhone: venues.filter((v) => v.contacts.phone === null).map((v) => v.id),
};

/* --------------------------------------------------------------- 5. foto */
const photoDirs = ["public/photos", "src/assets"];
const imageExt = /\.(webp|jpe?g|png|avif|gif|svg)$/i;
const imageFiles: { dir: string; file: string; path: string }[] = [];
for (const dir of photoDirs) {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) continue;
  for (const file of readdirSync(abs, { recursive: true }) as string[]) {
    if (imageExt.test(file)) imageFiles.push({ dir, file, path: `${dir}/${file}` });
  }
}

const norm = (p: string) => p.replace(/^\//, "").replace(/^public\//, "");

const referenced = new Set<string>();
for (const v of venues) {
  if (v.photo) {
    referenced.add(norm(v.photo.src));
    referenced.add(norm(v.photo.thumb));
  }
}
for (const p of pois) {
  if (p.photo) {
    referenced.add(norm(p.photo.src));
    referenced.add(norm(p.photo.thumb));
  }
}

const unreferenced = imageFiles
  .filter((img) => !referenced.has(norm(img.path)))
  .map((img) => img.path);

const brokenRefs: { owner: string; field: string; path: string }[] = [];
for (const v of venues) {
  if (!v.photo) continue;
  for (const field of ["src", "thumb"] as const) {
    const rel = v.photo[field].replace(/^\//, "");
    if (!existsSync(join(ROOT, "public", rel))) {
      brokenRefs.push({ owner: v.id, field, path: v.photo[field] });
    }
  }
}
for (const p of pois) {
  if (!p.photo) continue;
  for (const field of ["src", "thumb"] as const) {
    const rel = p.photo[field].replace(/^\//, "");
    if (!existsSync(join(ROOT, "public", rel))) {
      brokenRefs.push({ owner: `poi:${p.id}`, field, path: p.photo[field] });
    }
  }
}

const photosJson = existsSync(join(ROOT, "research/photos/PHOTOS.json"))
  ? (read("research/photos/PHOTOS.json") as { venueSlug: string }[])
  : [];

out.photos = {
  venuesWithPhoto: venues.filter((v) => v.photo !== null).length,
  venuesWithoutPhoto: venues.filter((v) => v.photo === null).length,
  withPhoto: venues.filter((v) => v.photo !== null).map((v) => v.id),
  withoutPhoto: venues.filter((v) => v.photo === null).map((v) => v.id),
  metaPhotoCount: (dataset.meta as unknown as { photoCount?: number }).photoCount,
  poiWithPhoto: pois.filter((p) => p.photo !== null).map((p) => p.id),
  poiWithoutPhoto: pois.filter((p) => p.photo === null).map((p) => p.id),
  imageFilesInPublic: imageFiles.filter((i) => i.dir === "public/photos").length,
  imageFilesInSrcAssets: imageFiles.filter((i) => i.dir === "src/assets").length,
  unreferenced,
  brokenRefs,
  ariosteaRawExists: existsSync(join(ROOT, "research/photos/raw/biblioteca-ariostea.jpg")),
  ariosteaInPublic: existsSync(join(ROOT, "public/photos/biblioteca-ariostea-1200.webp")),
  ariosteaInPhotosJson: photosJson.some((p) => p.venueSlug === "biblioteca-ariostea"),
  ariosteaReferencedInDataset:
    JSON.stringify(dataset).toLowerCase().includes("ariostea"),
};

/* -------------------------------------------------------------- 6. orari */
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

interface HoursIssue {
  venue: string;
  level: "errore" | "attenzione";
  message: string;
}

const hoursIssues: HoursIssue[] = [];
const hoursSummary: {
  id: string;
  validity: string;
  daysOpen: number;
  daysClosed: number;
  ranges: string;
  periods: number;
  closures: number;
  specialOpenings: number;
  holidayPolicy: string;
  missingKeys: string[];
  overnight: string[];
}[] = [];

for (const v of venues) {
  const h = v.hours as HoursData | undefined;
  if (!h) {
    hoursIssues.push({ venue: v.id, level: "errore", message: "blocco hours assente" });
    continue;
  }
  const missingKeys: string[] = [];
  const overnight: string[] = [];

  for (const key of WEEKDAY_KEYS as Weekday[]) {
    const day = h.weekly[key];
    if (!day) {
      missingKeys.push(key);
      continue;
    }
    if ("closed" in day) continue;
    const ranges = day.ranges ?? [];
    if (ranges.length === 0) {
      hoursIssues.push({ venue: v.id, level: "attenzione", message: `${key}: ranges vuoto (usare closed:true)` });
    }
    let prevEnd = -1;
    for (const [from, to] of ranges) {
      if (!HHMM.test(from) || !HHMM.test(to)) {
        hoursIssues.push({ venue: v.id, level: "errore", message: `${key}: formato orario non valido ${from}-${to}` });
        continue;
      }
      const start = parseMinutes(from);
      const end = parseMinutes(to);
      if (end === start) {
        hoursIssues.push({ venue: v.id, level: "errore", message: `${key}: apertura == chiusura (${from})` });
      } else if (end < start) {
        overnight.push(`${key} ${from}-${to}`);
      }
      if (end > start && start < prevEnd) {
        hoursIssues.push({ venue: v.id, level: "errore", message: `${key}: fasce sovrapposte o non ordinate (${from}-${to})` });
      }
      if (end > start) prevEnd = Math.max(prevEnd, end);
    }
    const sig = JSON.stringify(ranges);
    if (new Set(ranges.map((r) => r.join("-"))).size !== ranges.length) {
      hoursIssues.push({ venue: v.id, level: "errore", message: `${key}: fascia duplicata` });
    }
    void sig;
  }

  // periodi
  for (const p of h.periods ?? []) {
    if (!ISO.test(p.from) || !ISO.test(p.to)) {
      hoursIssues.push({ venue: v.id, level: "errore", message: `periodo "${p.label}": date non ISO` });
    } else if (p.from > p.to) {
      hoursIssues.push({ venue: v.id, level: "errore", message: `periodo "${p.label}": from > to` });
    }
    if (p.from < h.validity.from || p.to > h.validity.to) {
      hoursIssues.push({ venue: v.id, level: "attenzione", message: `periodo "${p.label}" esce dalla validità ${h.validity.from}–${h.validity.to}` });
    }
  }
  const periodsSorted = [...(h.periods ?? [])].sort((a, b) => a.from.localeCompare(b.from));
  for (let i = 1; i < periodsSorted.length; i += 1) {
    if (periodsSorted[i].from <= periodsSorted[i - 1].to) {
      hoursIssues.push({
        venue: v.id,
        level: "errore",
        message: `periodi sovrapposti: ${periodsSorted[i - 1].label} e ${periodsSorted[i].label}`,
      });
    }
  }

  for (const c of h.closures ?? []) {
    if (!ISO.test(c.from) || !ISO.test(c.to)) {
      hoursIssues.push({ venue: v.id, level: "errore", message: `chiusura "${c.label}": date non ISO` });
    } else if (c.from > c.to) {
      hoursIssues.push({ venue: v.id, level: "errore", message: `chiusura "${c.label}": from > to` });
    }
  }

  for (const s of h.specialOpenings ?? []) {
    if (!s.dates.length) hoursIssues.push({ venue: v.id, level: "attenzione", message: `apertura straordinaria "${s.label}" senza date` });
    for (const d of s.dates) {
      if (!ISO.test(d)) hoursIssues.push({ venue: v.id, level: "errore", message: `apertura straordinaria "${s.label}": data non ISO (${d})` });
    }
  }

  if (!h.sourceUrl) hoursIssues.push({ venue: v.id, level: "attenzione", message: "hours.sourceUrl assente" });
  if (!h.verifiedAt) hoursIssues.push({ venue: v.id, level: "attenzione", message: "hours.verifiedAt assente" });

  const open = (WEEKDAY_KEYS as Weekday[]).filter((k) => {
    const d = h.weekly[k];
    return d && !("closed" in d) && d.ranges.length > 0;
  }).length;

  hoursSummary.push({
    id: v.id,
    validity: `${h.validity.from} → ${h.validity.to}`,
    daysOpen: open,
    daysClosed: 7 - open,
    ranges: (WEEKDAY_KEYS as Weekday[])
      .map((k) => {
        const d = h.weekly[k];
        if (!d) return `${k}:?`;
        if ("closed" in d) return `${k}:chiuso`;
        return `${k}:${d.ranges.map((r) => r.join("-")).join(",")}`;
      })
      .join(" | "),
    periods: (h.periods ?? []).length,
    closures: (h.closures ?? []).length,
    specialOpenings: (h.specialOpenings ?? []).length,
    holidayPolicy: h.holidayPolicy,
    missingKeys,
    overnight,
  });
}

// copertura settimanale: quante sedi aperte 0 giorni
const neverOpen = hoursSummary.filter((s) => s.daysOpen === 0).map((s) => s.id);

out.hours = { issues: hoursIssues, summary: hoursSummary, neverOpen };

/* --------------------------------------------- 7. stato atteso 2026-12-15 */
/** Istante UTC corrispondente a un'ora locale Europe/Rome. */
function instantAtRome(isoDate: string, hhmm: string): Date {
  const [hh, mm] = hhmm.split(":").map(Number);
  // offset Europe/Rome a dicembre = +1 (CET); calcolo robusto via Intl
  const guess = Date.UTC(
    Number(isoDate.slice(0, 4)),
    Number(isoDate.slice(5, 7)) - 1,
    Number(isoDate.slice(8, 10)),
    hh,
    mm,
  );
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  for (const offsetMin of [0, -60, -120, 60, 120]) {
    const candidate = new Date(guess + offsetMin * 60_000);
    const parts = fmt.formatToParts(candidate);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    if (
      get("year") === isoDate.slice(0, 4) &&
      get("month") === isoDate.slice(5, 7) &&
      get("day") === isoDate.slice(8, 10) &&
      Number(get("hour")) === hh &&
      Number(get("minute")) === mm
    ) {
      return candidate;
    }
  }
  throw new Error(`impossibile risolvere ${isoDate} ${hhmm} Europe/Rome`);
}

const TARGET_DATE = "2026-12-15";
const TIMES = ["10:00", "15:00", "20:00"];
const statusTable = venues.map((v) => {
  const row: Record<string, unknown> = { id: v.id, shortName: v.shortName };
  for (const t of TIMES) {
    const s = getStatus(v.hours, instantAtRome(TARGET_DATE, t));
    row[t] = { kind: s.kind, label: s.label, detail: s.detail, note: s.note, source: s.source, ranges: s.ranges };
  }
  return row;
});

// sospetti: "unknown" pur avendo un orario valido nel giorno
const weekdayIdx = weekdayOf(TARGET_DATE);
const weekdayKey = WEEKDAY_KEYS[weekdayIdx];
const suspiciousUnknown: { id: string; time: string; detail: string | null; weekdayKey: string; daySchedule: unknown; holiday: boolean }[] = [];
for (const v of venues) {
  for (const t of TIMES) {
    const s = getStatus(v.hours, instantAtRome(TARGET_DATE, t));
    if (s.kind === "unknown") {
      const day = v.hours.weekly[weekdayKey];
      suspiciousUnknown.push({
        id: v.id,
        time: t,
        detail: s.detail,
        weekdayKey,
        daySchedule: day,
        holiday: isItalianHoliday(TARGET_DATE),
      });
    }
  }
}

const statusCounts: Record<string, Record<string, number>> = {};
for (const t of TIMES) {
  const acc: Record<string, number> = {};
  for (const v of venues) {
    const k = getStatus(v.hours, instantAtRome(TARGET_DATE, t)).kind;
    acc[k] = (acc[k] ?? 0) + 1;
  }
  statusCounts[t] = acc;
}

out.status = {
  date: TARGET_DATE,
  weekdayIndex: weekdayIdx,
  weekdayKey,
  isHoliday: isItalianHoliday(TARGET_DATE),
  times: TIMES,
  table: statusTable,
  counts: statusCounts,
  suspiciousUnknown,
  // sanity: 2026-12-15 deve essere martedì
  sanityNextDay: addDays(TARGET_DATE, 1),
};

/* ---------------------------------------------------------------- 8. POI */
const sourcesMd = existsSync(join(ROOT, "research/geo/SOURCES.md"))
  ? readFileSync(join(ROOT, "research/geo/SOURCES.md"), "utf8")
  : "";
const geoJson = existsSync(join(ROOT, "research/geo/GEO.json")) ? read("research/geo/GEO.json") : [];

const poiDeclaredInSources = (() => {
  const m = sourcesMd.match(/Punti di interesse \((\d+)\)/);
  return m ? Number(m[1]) : null;
})();
const geoPoiEntries = Array.isArray(geoJson)
  ? (geoJson as { slug: string; tipo?: string }[]).filter((g) => /poi|monumento|trasporti|servizi/i.test(g.tipo ?? ""))
  : [];

const poiFieldCoverage = pois.map((p) => ({
  id: p.id,
  fields: Object.keys(p),
  missing: ["id", "name", "subtype", "address", "geo", "note", "photo"].filter(
    (k) => (p as unknown as Record<string, unknown>)[k] === undefined || (p as unknown as Record<string, unknown>)[k] === null,
  ),
}));

out.pois = {
  datasetCount: pois.length,
  datasetIds: pois.map((p) => p.id),
  subtypes: pois.reduce<Record<string, number>>((acc, p) => {
    acc[p.subtype] = (acc[p.subtype] ?? 0) + 1;
    return acc;
  }, {}),
  sourcesMdDeclared: poiDeclaredInSources,
  sourcesMdMentions: {
    ariostea: sourcesMd.includes("ariostea"),
    duomo: /duomo/i.test(sourcesMd),
    castello: /castello/i.test(sourcesMd),
    stazione: /stazione/i.test(sourcesMd),
    lidl: /lidl/i.test(sourcesMd),
  },
  geoJsonTotal: Array.isArray(geoJson) ? (geoJson as unknown[]).length : 0,
  geoJsonPoiEntries: geoPoiEntries.map((g) => g.slug),
  ariosteaPresentInDataset: pois.some((p) => p.id.includes("ariostea")),
  fieldCoverage: poiFieldCoverage,
};

/* ------------------------------------------------------------- extra: meta */
out.meta = {
  generatedAt: dataset.meta.generatedAt,
  validity: dataset.meta.validity,
  venueCount: dataset.meta.venueCount,
  seatCount: dataset.meta.seatCount,
  photoCount: (dataset.meta as unknown as { photoCount?: number }).photoCount,
  timezone: dataset.meta.timezone,
  city: dataset.meta.city,
  generatedAtInValidity:
    dataset.meta.generatedAt >= dataset.meta.validity.from && dataset.meta.generatedAt <= dataset.meta.validity.to,
};

writeFileSync(join(HERE, "validation.json"), JSON.stringify(out, null, 2), "utf8");

/* ------------------------------------------------------------- console */
const line = "─".repeat(72);
console.log(line);
console.log("1. CONTEGGI");
console.table({
  sedi: { reale: countCheck.venues.actual, atteso: EXPECTED.venues, delta: countCheck.venues.delta },
  sale: { reale: countCheck.rooms.actual, atteso: EXPECTED.rooms, delta: countCheck.rooms.delta },
  posti: { reale: countCheck.seats.actual, atteso: EXPECTED.seats, delta: countCheck.seats.delta },
});
console.log("somma posti delle sale:", roomsSeatsSum, "| delta seatsTotal:", countCheck.seatsTotalVsRoomsDelta);
console.log("sedi senza sale:", countCheck.venuesWithZeroRooms);
console.log(line);
console.log("2. DUPLICATI");
console.log("id duplicati:", dupIds, "| nomi duplicati:", dupNames, "| shortName duplicati:", dupShortNames);
console.log("coordinate identiche:", dupCoords);
console.log("coppie < 1 m:", nearPairs);
console.log(line);
console.log("3. BBOX");
console.log("fuori bbox:", outside);
console.log("più lontane dal centro:", farFromCenter);
console.log(line);
console.log("4. CAMPI MANCANTI");
console.table(missingByVenue.filter((m) => m.missing.length > 0));
console.log("access=unknown:", accessUnknown.length, accessUnknown);
console.log("power=unknown:", powerUnknown.length, powerUnknown);
console.log("access+power entrambi unknown:", bothUnknown.length);
console.log("ac unknown:", acUnknown, "| accessible unknown:", accUnknown);
console.log("distribuzione tri:", out.fields ? (out.fields as { triStats: unknown }).triStats : "");
console.log(line);
console.log("5. FOTO");
console.log("sedi con foto:", out.photos ? (out.photos as { venuesWithPhoto: number }).venuesWithPhoto : "", "senza:", (out.photos as { venuesWithoutPhoto: number }).venuesWithoutPhoto);
console.log("meta.photoCount:", (out.photos as { metaPhotoCount?: number }).metaPhotoCount);
console.log("immagini in public/photos:", (out.photos as { imageFilesInPublic: number }).imageFilesInPublic);
console.log("immagini non referenziate:", unreferenced);
console.log("referenze rotte:", brokenRefs);
console.log("ariostea raw:", (out.photos as { ariosteaRawExists: boolean }).ariosteaRawExists, "| public:", (out.photos as { ariosteaInPublic: boolean }).ariosteaInPublic, "| PHOTOS.json:", (out.photos as { ariosteaInPhotosJson: boolean }).ariosteaInPhotosJson);
console.log(line);
console.log("6. ORARI — problemi:", hoursIssues.length);
for (const issue of hoursIssues) console.log(`  [${issue.level}] ${issue.venue}: ${issue.message}`);
console.log("sedi mai aperte:", neverOpen);
console.log(line);
console.log("7. STATO", TARGET_DATE, `(weekday ${weekdayIdx} = ${weekdayKey}, festivo: ${isItalianHoliday(TARGET_DATE)})`);
console.table(
  statusTable.map((r) => ({
    sede: r.id,
    "10:00": (r["10:00"] as { kind: string }).kind,
    "15:00": (r["15:00"] as { kind: string }).kind,
    "20:00": (r["20:00"] as { kind: string }).kind,
  })),
);
console.log("conteggi per ora:", statusCounts);
console.log("unknown sospetti:", suspiciousUnknown);
console.log(line);
console.log("8. POI");
console.log("dataset:", pois.length, pois.map((p) => p.id));
console.log("SOURCES.md dichiara:", poiDeclaredInSources, "| GEO.json totale:", (out.pois as { geoJsonTotal: number }).geoJsonTotal);
console.log(line);
console.log("Scritto research/data/validation.json");
