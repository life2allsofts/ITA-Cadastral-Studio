import { describe, it, expect } from 'vitest';
import {
  ghanaGridToWGS84,
  wgs84ToGhanaGrid,
  detectCoordinateType,
  GOLD_COAST_FOOT_TO_METER,
  RESEARCH_METADATA,
} from '../src/utils/ghanaGrid';

describe('Ghana National Grid EPSG:2136 Transformations', () => {
  it('converts Ghana Survey Foot ratio accurately according to Ghana Grid standards', () => {
    expect(GOLD_COAST_FOOT_TO_METER).toBeCloseTo(0.3047997101815088, 10);
    expect(RESEARCH_METADATA.epsgCode).toBe('EPSG:2136');
    expect(RESEARCH_METADATA.doi).toBe('10.5281/zenodo.18133088');
  });

  it('converts Ghana Grid Survey Feet to WGS84 Latitude and Longitude', () => {
    // 900,000 ft E, 114,250 ft N
    const wgs = ghanaGridToWGS84(900000, 114250);
    expect(wgs.lat).toBeGreaterThan(4.50);
    expect(wgs.lat).toBeLessThan(6.00);
    expect(wgs.lon).toBeGreaterThan(-1.50);
    expect(wgs.lon).toBeLessThan(-0.50);
  });

  it('performs accurate round-trip transformation WGS84 -> Ghana Grid -> WGS84', () => {
    const originalLat = 5.6037;
    const originalLon = -0.1870;

    const grid = wgs84ToGhanaGrid(originalLat, originalLon);
    expect(grid.eastingFt).toBeGreaterThan(800000);
    expect(grid.northingFt).toBeGreaterThan(100000);

    const backToWgs = ghanaGridToWGS84(grid.eastingFt, grid.northingFt);
    expect(backToWgs.lat).toBeCloseTo(originalLat, 3);
    expect(backToWgs.lon).toBeCloseTo(originalLon, 3);
  });

  it('detects coordinate types from values and magnitude ranges', () => {
    expect(detectCoordinateType(5.6037, -0.1870)).toBe('wgs84');
    expect(detectCoordinateType(901234, 115678)).toBe('ghana_grid_ft');
    expect(detectCoordinateType(274319, 120000)).toBe('ghana_grid_m');
  });
});
