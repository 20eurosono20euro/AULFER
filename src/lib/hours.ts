import type { DaySchedule, HourRange, HoursData, Weekly } from "../types";
import {
  WEEKDAY_KEYS,
  WEEKDAY_NAMES_IT,
  addDays,
  formatMinutes,
  formatShortDateIt,
  isItalianHoliday,
  localNow,
  parseMinutes,
  weekdayOf,
} from "./time";

export type StatusKind = "open" | "closing-soon" | "closed" | "unknown" | "expired";
export type DaySource = "special" | "closure" | "period" | "weekly" | "holiday";
export type DayState = "open-day" | "closed-day" | "unknown-day";

export interface DayResolution {
  ranges: HourRange[];
  note: string | null;
  source: DaySource;
  state: DayState;
}

export interface Status {
  kind: StatusKind;
  /** Etichetta breve da mostrare sul badge di stato. */
  label: string;
  /** Frase di contesto, ad esempio "Chiude alle 22:00". */
  detail: string | null;
  closesAt: string | null;
  opensAt: string | null;
  /** Nota sulla provenienza del dato (chiusura, apertura straordinaria...). */
  note: string | null;
  source: DaySource | "validity";
  ranges: HourRange[];
}

function dayOf(weekly: Weekly, iso: string): DaySchedule {
  const key = WEEKDAY_KEYS[weekdayOf(iso)];
  if (!key) return { closed: true };
  return weekly[key];
}

function sortedRanges(ranges: HourRange[]): HourRange[] {
  return [...ranges].sort((a, b) => parseMinutes(a[0]) - parseMinutes(b[0]));
}

export function rangesToText(ranges: HourRange[]): string {
  if (ranges.length === 0) return "Chiuso";
  return ranges.map(([from, to]) => `${from}–${to}`).join(", ");
}

/**
 * Risolve l\u0027orario effettivo di una data applicando le precedenze:
 * aperture straordinarie > chiusure > periodi > orario settimanale.
 */
export function resolveDay(hours: HoursData, iso: string): DayResolution {
  const special = hours.specialOpenings.find((item) => item.dates.includes(iso));
  if (special) {
    const ranges = sortedRanges(special.ranges);
    return {
      ranges,
      note: special.label,
      source: "special",
      state: ranges.length > 0 ? "open-day" : "closed-day",
    };
  }

  const closure = hours.closures.find((item) => iso >= item.from && iso <= item.to);
  if (closure) {
    return { ranges: [], note: closure.label, source: "closure", state: "closed-day" };
  }

  const period = hours.periods.find((item) => iso >= item.from && iso <= item.to);
  const schedule = period ? period.weekly : hours.weekly;
  const day = dayOf(schedule, iso);
  const closed = "closed" in day;
  const ranges = closed ? [] : sortedRanges(day.ranges);

  if (!closed && isItalianHoliday(iso) && hours.holidayPolicy === "unknown") {
    return {
      ranges: [],
      note: "Giorno festivo: orario non indicato dalla fonte ufficiale",
      source: "holiday",
      state: "unknown-day",
    };
  }

  return {
    ranges,
    note: period ? period.label : null,
    source: period ? "period" : "weekly",
    state: ranges.length > 0 ? "open-day" : "closed-day",
  };
}

interface OpeningPoint {
  date: string;
  time: string;
  offsetDays: number;
}

function documentedDay(hours: HoursData, iso: string): boolean {
  if (hours.specialOpenings.some((item) => item.dates.includes(iso))) return true;
  return hours.closures.some((item) => iso >= item.from && iso <= item.to);
}

function nextOpening(hours: HoursData, date: string, minutes: number): OpeningPoint | null {
  for (let offset = 0; offset <= 21; offset += 1) {
    const iso = addDays(date, offset);
    if (iso > hours.validity.to && !documentedDay(hours, iso)) return null;
    const resolution = resolveDay(hours, iso);
    if (resolution.state !== "open-day") continue;
    for (const [from] of resolution.ranges) {
      if (offset === 0 && parseMinutes(from) <= minutes) continue;
      return { date: iso, time: from, offsetDays: offset };
    }
  }
  return null;
}

export function describeOpening(point: OpeningPoint): string {
  if (point.offsetDays === 0) return `Apre oggi alle ${point.time}`;
  if (point.offsetDays === 1) return `Apre domani alle ${point.time}`;
  if (point.offsetDays < 7) {
    const name = WEEKDAY_NAMES_IT[weekdayOf(point.date)] ?? "";
    return `Apre ${name} alle ${point.time}`;
  }
  return `Apre ${formatShortDateIt(point.date)} alle ${point.time}`;
}

/**
 * Chiave ordinabile (data ISO + ora, nel fuso di Ferrara) della prossima
 * apertura, oppure null se non ne e prevista una nei prossimi 21 giorni o se
 * gli orari non sono validi. Serve a ordinare le sedi chiuse in «Aperto adesso»
 * per riapertura imminente (confronto lessicografico di date ISO + ora).
 */
export function nextOpeningKey(hours: HoursData, now: Date = new Date()): string | null {
  const local = localNow(now);
  const opening = nextOpening(hours, local.date, local.minutes);
  return opening ? `${opening.date}T${opening.time}` : null;
}

const CLOSING_SOON_MINUTES = 30;

/** Calcola lo stato di apertura di una sede in un dato istante (default: adesso). */
export function getStatus(hours: HoursData, now: Date = new Date()): Status {
  const local = localNow(now);
  const { ranges } = { ranges: [] as HourRange[] };
  // Le aperture straordinarie e le chiusure sono documentate con date esplicite:
  // restano valide anche oltre il periodo di validità dell'orario settimanale.
  const documented = documentedDay(hours, local.date);

  if (!documented && local.date > hours.validity.to) {
    return {
      kind: "expired",
      label: "Orari da verificare",
      detail: `Gli orari pubblicati coprono fino al ${formatShortDateIt(hours.validity.to)}`,
      closesAt: null,
      opensAt: null,
      note: null,
      source: "validity",
      ranges,
    };
  }

  if (!documented && local.date < hours.validity.from) {
    return {
      kind: "unknown",
      label: "Orario non indicato",
      detail: `Orario pubblicato a partire dal ${formatShortDateIt(hours.validity.from)}`,
      closesAt: null,
      opensAt: null,
      note: null,
      source: "validity",
      ranges,
    };
  }

  const today = resolveDay(hours, local.date);

  if (today.state === "unknown-day") {
    return {
      kind: "unknown",
      label: "Orario non indicato",
      detail: today.note,
      closesAt: null,
      opensAt: null,
      note: today.note,
      source: today.source,
      ranges: today.ranges,
    };
  }

  if (today.state === "closed-day") {
    const opening = nextOpening(hours, local.date, local.minutes);
    return {
      kind: "closed",
      label: "Chiuso",
      detail: opening ? describeOpening(opening) : "Nessuna apertura nei prossimi 21 giorni",
      closesAt: null,
      opensAt: opening ? opening.time : null,
      note: today.note,
      source: today.source,
      ranges: today.ranges,
    };
  }

  for (const [from, to] of today.ranges) {
    const start = parseMinutes(from);
    let end = parseMinutes(to);
    const overnight = end <= start;
    if (overnight) end += 1440;
    const current = local.minutes;
    const inRange = overnight ? current >= start || current < end - 1440 : current >= start && current < end;
    if (!inRange) continue;
    const remaining = end - current;
    if (remaining <= CLOSING_SOON_MINUTES) {
      return {
        kind: "closing-soon",
        label: "Chiude a breve",
        detail: `Chiude alle ${to} (tra ${remaining} min)`,
        closesAt: to,
        opensAt: null,
        note: today.note,
        source: today.source,
        ranges: today.ranges,
      };
    }
    return {
      kind: "open",
      label: "Aperto",
      detail: `Chiude alle ${to}`,
      closesAt: to,
      opensAt: null,
      note: today.note,
      source: today.source,
      ranges: today.ranges,
    };
  }

  const opening = nextOpening(hours, local.date, local.minutes);
  const lastEnd = today.ranges[today.ranges.length - 1]?.[1] ?? null;
  let detail: string;
  if (opening) {
    detail = describeOpening(opening);
  } else if (lastEnd) {
    detail = `Ha chiuso alle ${lastEnd}`;
  } else {
    detail = "Nessuna apertura nei prossimi 21 giorni";
  }
  return {
    kind: "closed",
    label: "Chiuso",
    detail,
    closesAt: null,
    opensAt: opening ? opening.time : null,
    note: today.note,
    source: today.source,
    ranges: today.ranges,
  };
}

export function isOpenNow(hours: HoursData, now: Date = new Date()): boolean {
  const status = getStatus(hours, now);
  return status.kind === "open" || status.kind === "closing-soon";
}

/** Apre o è aperta oggi (usata dal filtro "Aperto oggi"). */
export function hasServiceToday(hours: HoursData, now: Date = new Date()): boolean {
  const local = localNow(now);
  if (local.date > hours.validity.to || local.date < hours.validity.from) return false;
  const today = resolveDay(hours, local.date);
  return today.state === "open-day" && today.ranges.length > 0;
}

export interface WeekRow {
  date: string;
  relativeLabel: string;
  weekdayLabel: string;
  ranges: HourRange[];
  state: DayState;
  note: string | null;
  isToday: boolean;
}

/** Riepilogo dei prossimi sette giorni a partire da oggi. */
export function weekOverview(hours: HoursData, now: Date = new Date()): WeekRow[] {
  const local = localNow(now);
  const rows: WeekRow[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const iso = addDays(local.date, offset);
    const resolution = resolveDay(hours, iso);
    const weekdayName = WEEKDAY_NAMES_IT[weekdayOf(iso)] ?? "";
    const relativeLabel = offset === 0 ? "Oggi" : offset === 1 ? "Domani" : "";
    rows.push({
      date: iso,
      relativeLabel,
      weekdayLabel: weekdayName.charAt(0).toUpperCase() + weekdayName.slice(1),
      ranges: resolution.ranges,
      state: resolution.state,
      note: resolution.note,
      isToday: offset === 0,
    });
  }
  return rows;
}

export interface WeekdayGroup {
  days: string;
  ranges: HourRange[];
  note: string | null;
}

const SHORT_DAY_NAMES = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

/** Raggruppa l\u0027orario settimanale di base in blocchi omogenei (Lun–Ven, Sab, Dom). */
export function weeklyGroups(hours: HoursData): WeekdayGroup[] {
  const groups: WeekdayGroup[] = [];
  let index = 0;
  while (index < 7) {
    const key = WEEKDAY_KEYS[index];
    if (!key) break;
    const day = hours.weekly[key];
    const ranges = "closed" in day ? [] : sortedRanges(day.ranges);
    const signature = rangesToText(ranges);
    let end = index;
    while (end + 1 < 7) {
      const nextKey = WEEKDAY_KEYS[end + 1];
      if (!nextKey) break;
      const nextDay = hours.weekly[nextKey];
      const nextRanges = "closed" in nextDay ? [] : sortedRanges(nextDay.ranges);
      if (rangesToText(nextRanges) !== signature) break;
      end += 1;
    }
    const label =
      end === index
        ? (SHORT_DAY_NAMES[index] ?? "")
        : `${SHORT_DAY_NAMES[index] ?? ""}–${SHORT_DAY_NAMES[end] ?? ""}`;
    groups.push({ days: label, ranges, note: null });
    index = end + 1;
  }
  return groups;
}

/** Avvisi attivi (periodo o chiusura) per la data indicata. */
export function activeNotices(hours: HoursData, iso: string): string[] {
  const notices: string[] = [];
  for (const period of hours.periods) {
    if (iso >= period.from && iso <= period.to) {
      notices.push(`${period.label} (${formatShortDateIt(period.from)} – ${formatShortDateIt(period.to)})`);
    }
  }
  for (const closure of hours.closures) {
    if (iso >= closure.from && iso <= closure.to) {
      notices.push(`${closure.label} (${formatShortDateIt(closure.from)} – ${formatShortDateIt(closure.to)})`);
    }
  }
  for (const special of hours.specialOpenings) {
    if (special.dates.includes(iso)) {
      notices.push(`${special.label}: ${rangesToText(special.ranges)}`);
    }
  }
  return notices;
}

export function formatStatusTime(minutes: number): string {
  return formatMinutes(minutes);
}