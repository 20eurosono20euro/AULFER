import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { getStatus, resolveDay, weekOverview, weeklyGroups } from "../../src/lib/hours.ts";
import { italianHolidays, localNow } from "../../src/lib/time.ts";
import type { Dataset, HoursData } from "../../src/types.ts";

const dataset = JSON.parse(
  readFileSync(new URL("../../data/venues.json", import.meta.url), "utf8"),
) as Dataset;

function hoursOf(id: string): HoursData {
  const venue = dataset.venues.find((item) => item.id === id);
  assert.ok(venue, `sede mancante: ${id}`);
  return venue.hours;
}

const ROME = (iso: string): Date => new Date(iso);

test("localNow usa il fuso Europe/Rome", () => {
  const local = localNow(ROME("2026-12-14T23:30:00Z"));
  assert.equal(local.date, "2026-12-15");
  assert.equal(local.minutes, 30);
  assert.equal(local.weekday, 1);
});

test("localNow gestisce il cambio di ora legale", () => {
  const before = localNow(ROME("2026-10-25T00:30:00Z"));
  const after = localNow(ROME("2026-10-25T01:30:00Z"));
  assert.equal(before.minutes, 2 * 60 + 30);
  assert.equal(after.minutes, 2 * 60 + 30);
});

test("le festività italiane 2026 includono il Lunedì dell\u0027Angelo", () => {
  const holidays = italianHolidays(2026);
  assert.ok(holidays.includes("2026-04-06"));
  assert.equal(holidays.length, 11);
});

test("Architettura è aperta il lunedì mattina", () => {
  const status = getStatus(hoursOf("biblioteca-architettura"), ROME("2026-12-14T10:00:00+01:00"));
  assert.equal(status.kind, "open");
  assert.equal(status.closesAt, "19:00");
  assert.deepEqual(status.ranges, [["09:00", "19:00"]]);
});

test("Architettura segnala la chiusura imminente", () => {
  const status = getStatus(hoursOf("biblioteca-architettura"), ROME("2026-12-14T18:40:00+01:00"));
  assert.equal(status.kind, "closing-soon");
  assert.match(status.detail ?? "", /20 min/);
});

test("Architettura è chiusa la domenica e indica la prossima apertura", () => {
  const status = getStatus(hoursOf("biblioteca-architettura"), ROME("2026-12-13T12:00:00+01:00"));
  assert.equal(status.kind, "closed");
  assert.equal(status.detail, "Apre domani alle 09:00");
});

test("la chiusura natalizia ha precedenza sull\u0027orario settimanale", () => {
  const status = getStatus(hoursOf("biblioteca-architettura"), ROME("2026-12-25T10:00:00+01:00"));
  assert.equal(status.kind, "closed");
  assert.equal(status.note, "Chiusura natalizia");
  assert.equal(status.source, "closure");
  assert.equal(status.detail, "Nessuna apertura nei prossimi 21 giorni");
});

test("le aperture straordinarie hanno precedenza sulla chiusura", () => {
  const hours = hoursOf("biblioteca-chimico-biologica");
  const open = getStatus(hours, ROME("2026-12-29T10:00:00+01:00"));
  assert.equal(open.kind, "open");
  assert.equal(open.closesAt, "22:00");
  assert.equal(open.source, "special");
  const short = getStatus(hours, ROME("2026-12-24T13:00:00+01:00"));
  assert.equal(short.kind, "open");
  assert.equal(short.closesAt, "14:00");
  const closed = getStatus(hours, ROME("2026-12-24T15:00:00+01:00"));
  assert.equal(closed.kind, "closed");
});

test("un periodo ridotto sostituisce l\u0027orario settimanale", () => {
  const resolution = resolveDay(hoursOf("biblioteca-architettura"), "2026-08-18");
  assert.deepEqual(resolution.ranges, [["09:00", "13:30"]]);
  assert.equal(resolution.source, "period");
  assert.equal(resolution.note, "Orario ridotto estivo");
});

test("i giorni festivi non documentati risultano non indicati", () => {
  const status = getStatus(hoursOf("biblioteca-architettura"), ROME("2026-04-06T10:00:00+01:00"));
  assert.equal(status.kind, "unknown");
  assert.match(status.detail ?? "", /festivo/i);
});

test("gli orari scaduti vengono segnalati", () => {
  const status = getStatus(hoursOf("biblioteca-architettura"), ROME("2027-03-01T10:00:00+01:00"));
  assert.equal(status.kind, "expired");
});

test("una data precedente alla validità non produce uno stato inventato", () => {
  const status = getStatus(hoursOf("biblioteca-economia"), ROME("2026-01-05T10:00:00+01:00"));
  assert.equal(status.kind, "unknown");
  assert.match(status.detail ?? "", /07\/01\/2026/);
});

test("Matematica segue l\u0027orario della sala studio anche il venerdì", () => {
  const status = getStatus(hoursOf("biblioteca-matematica"), ROME("2026-12-18T17:00:00+01:00"));
  assert.equal(status.kind, "open");
  assert.equal(status.closesAt, "18:30");
});

test("weeklyGroups riassume i blocchi settimanali", () => {
  const groups = weeklyGroups(hoursOf("biblioteca-architettura"));
  assert.equal(groups.length, 2);
  assert.equal(groups[0]?.days, "Lun–Ven");
  assert.equal(groups[1]?.days, "Sab–Dom");
});

test("weekOverview parte da oggi e copre sette giorni", () => {
  const rows = weekOverview(hoursOf("complessi-santa-maria"), ROME("2026-12-14T09:00:00+01:00"));
  assert.equal(rows.length, 7);
  assert.equal(rows[0]?.relativeLabel, "Oggi");
  assert.equal(rows[1]?.relativeLabel, "Domani");
  assert.equal(rows[0]?.weekdayLabel, "Lunedì");
  assert.equal(rows[5]?.weekdayLabel, "Sabato");
});