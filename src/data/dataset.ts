import raw from "../../data/venues.json";
import type { Dataset, Poi, Venue, VenueCategory } from "../types";

export const dataset = raw as unknown as Dataset;
export const venues: Venue[] = dataset.venues;
export const pois: Poi[] = dataset.pois;

export const venueById = new Map<string, Venue>(venues.map((v) => [v.id, v]));

export const CATEGORY_LABELS: Record<VenueCategory, string> = {
  biblioteca: "Biblioteca",
  dipartimento: "Dipartimento",
  "sede-esterna": "Sede esterna",
  altro: "Altro",
};

export const CATEGORY_COLORS: Record<VenueCategory, string> = {
  biblioteca: "#9a3b26",
  dipartimento: "#3f6b8f",
  "sede-esterna": "#6b8f3f",
  altro: "#7a6b8f",
};

export function venueAddress(v: Venue): string {
  return v.address.full;
}
