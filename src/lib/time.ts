import type { Weekday } from "../types";

export const TIME_ZONE = "Europe/Rome";

export const WEEKDAY_KEYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export const WEEKDAY_NAMES_IT = [
  "lunedì",
  "martedì",
  "mercoledì",
  "giovedì",
  "venerdì",
  "sabato",
  "domenica",
];

const partsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});

const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

export interface LocalNow {
  /** Data locale nel formato YYYY-MM-DD. */
  date: string;
  /** Minuti trascorsi dalla mezzanotte locale. */
  minutes: number;
  /** 0 = lunedì ... 6 = domenica. */
  weekday: number;
}

/** Restituisce data, ora e giorno della settimana nella zona Europe/Rome. */
export function localNow(now: Date = new Date()): LocalNow {
  const parts = partsFormatter.formatToParts(now);
  const get = (type: string): string => {
    const found = parts.find((part) => part.type === type);
    return found ? found.value : "";
  };
  const weekday = WEEKDAY_INDEX[get("weekday")];
  if (weekday === undefined) {
    throw new Error("Impossibile determinare il giorno della settimana");
  }
  const hour = Number.parseInt(get("hour"), 10);
  const minute = Number.parseInt(get("minute"), 10);
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: hour * 60 + minute,
    weekday,
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** Converte YYYY-MM-DD in un oggetto Date a mezzanotte UTC (aritmetica senza fuso orario). */
export function parseISODate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Differenza in giorni tra due date ISO (a - b). */
export function diffDays(a: string, b: string): number {
  return Math.round((parseISODate(a).getTime() - parseISODate(b).getTime()) / 86_400_000);
}

/** 0 = lunedì ... 6 = domenica per una data ISO. */
export function weekdayOf(iso: string): number {
  return (parseISODate(iso).getUTCDay() + 6) % 7;
}

/** "09:30" -> 570 minuti. */
export function parseMinutes(hhmm: string): number {
  const [hours, minutes] = hhmm.split(":");
  return Number.parseInt(hours ?? "0", 10) * 60 + Number.parseInt(minutes ?? "0", 10);
}

export function formatMinutes(total: number): string {
  const normalized = ((total % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`;
}

const dateFormatterIt = new Intl.DateTimeFormat("it-IT", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** "2026-12-14" -> "lunedì 14 dicembre 2026". */
export function formatDateIt(iso: string): string {
  return dateFormatterIt.format(new Date(`${iso}T12:00:00Z`));
}

const shortDateFormatterIt = new Intl.DateTimeFormat("it-IT", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** "2026-12-14" -> "14/12/2026". */
export function formatShortDateIt(iso: string): string {
  return shortDateFormatterIt.format(new Date(`${iso}T12:00:00Z`));
}

function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Festività nazionali italiane per un anno (date ISO).
 * Include il Lunedì dell'Angelo, calcolato a partire dalla Pasqua.
 */
export function italianHolidays(year: number): string[] {
  const fixed = [
    `${year}-01-01`,
    `${year}-01-06`,
    `${year}-04-25`,
    `${year}-05-01`,
    `${year}-06-02`,
    `${year}-08-15`,
    `${year}-11-01`,
    `${year}-12-08`,
    `${year}-12-25`,
    `${year}-12-26`,
  ];
  return [...fixed, addDays(easterSunday(year), 1)].sort();
}

const holidayCache = new Map<number, Set<string>>();

export function isItalianHoliday(iso: string): boolean {
  const year = Number.parseInt(iso.slice(0, 4), 10);
  let set = holidayCache.get(year);
  if (!set) {
    set = new Set(italianHolidays(year));
    holidayCache.set(year, set);
  }
  return set.has(iso);
}