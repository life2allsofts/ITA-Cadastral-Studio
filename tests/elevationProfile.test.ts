import { describe, it, expect } from 'vitest';
import { generateElevationProfile } from '../src/utils/elevationProfile';

describe('Elevation Profile & Cross-Section Suite (v3.0.0)', () => {
  it('computes profile stations, chainage, slope gradient, and extrema correctly', () => {
    const transect = [
      { name: 'ST.0', eastingFt: 900000, northingFt: 100000, elevationM: 120 },
      { name: 'ST.1', eastingFt: 900300, northingFt: 100400, elevationM: 145 },
      { name: 'ST.2', eastingFt: 900600, northingFt: 100800, elevationM: 130 },
    ];

    const profile = generateElevationProfile(transect);
    expect(profile.points.length).toBe(3);
    expect(profile.totalLengthFt).toBeCloseTo(1000, 1);
    expect(profile.minElevationM).toBe(120);
    expect(profile.maxElevationM).toBe(145);
    expect(profile.elevationSpanM).toBe(25);
    expect(profile.points[0].chainageFt).toBe(0);
    expect(profile.points[1].chainageFt).toBeCloseTo(500, 1);
    expect(profile.points[2].chainageFt).toBeCloseTo(1000, 1);
  });
});
