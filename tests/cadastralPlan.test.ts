import { describe, it, expect } from 'vitest';
import {
  calculateBearingAndDistance,
  calculateParcelArea,
  computeAutoGridIntersection,
  generateBoundarySchedule,
  BeaconEntry,
  GHANA_REGIONS,
} from '../src/utils/cadastralPlan';

describe('Cadastral Plan Geometry & Surveyor Calculations', () => {
  const sampleBeacons: BeaconEntry[] = [
    { id: '1', name: 'BP.1', lat: 5.600, lon: -0.180, eastingFt: 902000, northingFt: 116000 },
    { id: '2', name: 'BP.2', lat: 5.600, lon: -0.179, eastingFt: 902300, northingFt: 116000 },
    { id: '3', name: 'BP.3', lat: 5.602, lon: -0.179, eastingFt: 902300, northingFt: 116400 },
    { id: '4', name: 'BP.4', lat: 5.602, lon: -0.180, eastingFt: 902000, northingFt: 116400 },
  ];

  it('calculates accurate Whole Circle Bearing and Euclidean distance between two grid points', () => {
    // 300 ft East, 400 ft North -> 3-4-5 right triangle -> 500 ft distance
    const leg = calculateBearingAndDistance(902000, 116000, 902300, 116400);
    expect(leg.distanceFt).toBeCloseTo(500, 1);
    expect(leg.bearingDeg).toBeGreaterThan(0);
    expect(leg.bearingDeg).toBeLessThan(90);
    expect(leg.bearingFormatted).toContain('°');
    expect(leg.bearingFormatted).toContain("'");
  });

  it('calculates polygon parcel area in sq ft, acres, and hectares', () => {
    // 300 ft by 400 ft rectangle = 120,000 sq ft
    const area = calculateParcelArea(sampleBeacons);
    expect(area.sqFt).toBeCloseTo(120000, 0);
    expect(area.acres).toBeCloseTo(120000 / 43560, 2); // 1 acre = 43,560 sq ft
    expect(area.hectares).toBeGreaterThan(0);
  });

  it('generates standard 4-grid line intersection bounding coordinates', () => {
    const grid = computeAutoGridIntersection(sampleBeacons, 1000);
    expect(grid.eastingMin).toBeLessThanOrEqual(902000);
    expect(grid.eastingMax).toBeGreaterThanOrEqual(902300);
    expect(grid.northingMin).toBeLessThanOrEqual(116000);
    expect(grid.northingMax).toBeGreaterThanOrEqual(116400);
    expect(grid.interval).toBe(1000);
  });

  it('generates boundary schedule rows with closed traverse bearings and distances', () => {
    const schedule = generateBoundarySchedule(sampleBeacons);
    expect(schedule.length).toBe(4);
    expect(schedule[0].beaconFrom).toBe('BP.1');
    expect(schedule[0].beaconTo).toBe('BP.2');
    expect(schedule[3].beaconTo).toBe('BP.1');
  });

  it('provides all 16 official administrative regions of Ghana with survey codes', () => {
    expect(GHANA_REGIONS.length).toBe(16);
    expect(GHANA_REGIONS.some((r) => r.code === 'GAR' && r.name === 'GREATER ACCRA')).toBe(true);
    expect(GHANA_REGIONS.some((r) => r.code === 'AR' && r.name === 'ASHANTI')).toBe(true);
  });
});
