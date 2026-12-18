const EARTH_RADIUS_M = 6371008.8;

export interface LatLng {
  lat: number;
  lng: number;
}

export function distanceMeters(a: LatLng, b: LatLng): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod|Macintosh/.test(ua);
}

export interface Place {
  name: string;
  geo: LatLng;
}

export function directionsUrl(venue: Place & { address: { full: string } }): string {
  const { lat, lng } = venue.geo;
  const label = encodeURIComponent(venue.name + " — " + venue.address.full);
  if (isApplePlatform()) {
    return "https://maps.apple.com/?daddr=" + lat + "," + lng + "&dirflg=w&q=" + label;
  }
  return "https://www.google.com/maps/dir/?api=1&destination=" + lat + "," + lng + "&travelmode=walking";
}

export function mapLink(venue: Place): string {
  const { lat, lng } = venue.geo;
  return isApplePlatform()
    ? "https://maps.apple.com/?ll=" + lat + "," + lng + "&q=" + encodeURIComponent(venue.name)
    : "https://www.google.com/maps/search/?api=1&query=" + lat + "," + lng;
}

export function boundsFor(points: LatLng[]): [[number, number], [number, number]] | null {
  if (points.length === 0) return null;
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const point of points) {
    minLng = Math.min(minLng, point.lng);
    maxLng = Math.max(maxLng, point.lng);
    minLat = Math.min(minLat, point.lat);
    maxLat = Math.max(maxLat, point.lat);
  }
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}
