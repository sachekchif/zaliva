import { describe, expect, it } from 'vitest';
import { distanceKm, insideArea } from '../src/lib/area';

const ikeja = { center: [6.6018, 3.3515] as [number, number], radiusKm: 7 };

describe('delivery area check', () => {
  it('measures distance between two points in kilometres', () => {
    expect(distanceKm([6.6018, 3.3515], [6.6018, 3.3515])).toBe(0);
    expect(distanceKm([6.6018, 3.3515], [6.4698, 3.5852])).toBeGreaterThan(25);
    expect(distanceKm([6.6018, 3.3515], [6.4698, 3.5852])).toBeLessThan(35);
  });
  it('accepts a point inside the radius and refuses one outside', () => {
    expect(insideArea([6.6, 3.34], ikeja)).toBe(true);
    expect(insideArea([6.4698, 3.5852], ikeja)).toBe(false);
  });
  it('refuses a point that is not a number pair', () => {
    expect(insideArea([Number.NaN, 3.3], ikeja)).toBe(false);
  });
});
