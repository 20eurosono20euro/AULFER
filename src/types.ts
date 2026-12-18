export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type HourRange = [string, string];

export type DaySchedule = { closed: true } | { ranges: HourRange[] };

export type Weekly = Record<Weekday, DaySchedule>;

export interface VenuePeriod {
  label: string;
  from: string;
  to: string;
  weekly: Weekly;
}

export interface VenueClosure {
  label: string;
  from: string;
  to: string;
}

export interface SpecialOpening {
  label: string;
  dates: string[];
  ranges: HourRange[];
}

export interface HoursData {
  validity: { from: string; to: string };
  publishedValidity: string;
  weekly: Weekly;
  periods: VenuePeriod[];
  closures: VenueClosure[];
  specialOpenings: SpecialOpening[];
  holidayPolicy: "unknown" | "closed";
  sourceLabel: string;
  sourceUrl: string;
  verifiedAt: string;
}

export type Tri = "yes" | "no" | "partial" | "unknown";

export interface Room {
  name: string;
  seats: number;
  floor: string;
  ac: boolean;
}

export interface GeoPoint {
  lat: number;
  lng: number;
  precision: "edificio" | "civico" | "complesso" | "piazza";
  source: string;
}

export interface SourceRef {
  label: string;
  url: string;
  accessed: string;
}

export interface VenuePhoto {
  src: string;
  thumb: string;
  width: number;
  height: number;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  title: string;
  caption: string;
  credit: string;
  changes: string | null;
}

export type VenueCategory = "biblioteca" | "dipartimento" | "sede-esterna" | "altro";

export interface Venue {
  id: string;
  name: string;
  shortName: string;
  category: VenueCategory;
  operator: string;
  address: { street: string; cap: string; city: string; full: string };
  geo: GeoPoint;
  rooms: Room[];
  seatsTotal: number;
  ac: Tri;
  acNote: string | null;
  wifi: boolean;
  wifiNote: string;
  accessible: Tri;
  accessibleNote: string | null;
  power: Tri;
  access: Tri;
  hours: HoursData;
  contacts: { phone: string | null; email: string | null; website: string };
  photo: VenuePhoto | null;
  notes: string[];
  sources: SourceRef[];
}

export interface Poi {
  id: string;
  name: string;
  subtype: "monumento" | "trasporti" | "servizi";
  address: string;
  geo: GeoPoint;
  note: string;
  photo: VenuePhoto | null;
}

export interface Dataset {
  meta: {
    name: string;
    version: string;
    generatedAt: string;
    timezone: string;
    city: string;
    validity: { from: string; to: string };
    venueCount: number;
    seatCount: number;
    primarySources: { label: string; url: string }[];
    disclaimer: string;
  };
  venues: Venue[];
  pois: Poi[];
}