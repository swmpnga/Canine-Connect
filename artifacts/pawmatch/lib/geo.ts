import type { DogProfile } from "@/context/AppContext";

export interface LatLng {
  latitude: number;
  longitude: number;
}

export const FALLBACK_CENTER: LatLng = {
  latitude: 37.7749,
  longitude: -122.4194,
};

export function haversineMiles(a: LatLng, b: LatLng): number {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function getDogCoords(center: LatLng, dog: DogProfile): LatLng {
  const bearing =
    ((parseInt(dog.id, 10) * 137.508) % 360) * (Math.PI / 180);
  const latitude = center.latitude + (dog.distance / 69) * Math.cos(bearing);
  const longitude =
    center.longitude +
    (dog.distance / (69 * Math.cos(center.latitude * (Math.PI / 180)))) *
      Math.sin(bearing);
  return { latitude, longitude };
}

export function getDogDistance(
  dog: DogProfile,
  userLocation: LatLng | null
): number {
  const center = userLocation ?? FALLBACK_CENTER;
  const coords = getDogCoords(center, dog);
  return haversineMiles(center, coords);
}

export function formatMiles(miles: number): string {
  if (miles < 10) return miles.toFixed(1);
  return Math.round(miles).toString();
}
