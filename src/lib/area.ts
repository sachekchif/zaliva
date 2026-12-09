export type Point = [number, number];
export interface Zone { center: Point; radiusKm: number }

// Great-circle distance between two latitude and longitude pairs, in kilometres.
export function distanceKm(a: Point, b: Point): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export const insideArea = (point: Point, zone: Zone): boolean =>
  Number.isFinite(point[0]) && Number.isFinite(point[1]) && distanceKm(point, zone.center) <= zone.radiusKm;
