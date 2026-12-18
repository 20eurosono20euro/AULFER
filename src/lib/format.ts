const numberFormat = new Intl.NumberFormat("it-IT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function formatDecimal(value: number): string {
  return numberFormat.format(value);
}

/**
 * Intero con separatore delle migliaia all italiana ("1.635").
 * Non si usa Intl per il raggruppamento: in ambienti con dati ICU ridotti
 * (come il Chromium headless dei test) il separatore non viene applicato.
 */
export function formatInteger(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

export function formatSeats(seats: number): string {
  return formatInteger(seats) + " " + plural(seats, "posto", "posti");
}

export function formatRooms(count: number): string {
  return formatInteger(count) + " " + plural(count, "sala", "sale");
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters)) return "";
  if (meters < 1000) return Math.round(meters / 10) * 10 + " m";
  return (meters / 1000).toLocaleString("it-IT", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " km";
}

export function formatRating(value: number): string {
  return numberFormat.format(value);
}

const dateLong = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" });
const dateShort = new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "2-digit", timeZone: "Europe/Rome" });

function asDate(value: Date | string): Date {
  if (value instanceof Date) return value;
  const date = new Date(value.length === 10 ? value + "T12:00:00" : value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function formatDateLong(date: Date | string): string {
  return dateLong.format(asDate(date));
}

export function formatDateShort(date: Date | string): string {
  return dateShort.format(asDate(date));
}

export function relativeTime(timestamp: number, now: number = Date.now()): string {
  const diff = Math.round((now - timestamp) / 1000);
  if (diff < 60) return "adesso";
  if (diff < 3600) return Math.round(diff / 60) + " min fa";
  if (diff < 86400) return Math.round(diff / 3600) + " h fa";
  const days = Math.round(diff / 86400);
  return days + " " + plural(days, "giorno", "giorni") + " fa";
}
