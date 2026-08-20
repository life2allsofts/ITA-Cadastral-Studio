import { describe, it, expect } from 'vitest';
import {
  formatDMS,
  parseDMSInput,
  dmsToRadians,
  calculateTraverseRadiation,
  calculateBowditchAdjustment,
  calculateInverseWithBackBearing,
  getAreaMultiUnits,
  calculateBoundarySetbackPolygon,
  calculateParcelSubdivision,
} from '../src/utils/cogoTraverse';

describe('COGO & Traverse Survey Engine (v3.0.0)', () => {
  it('formats and parses DMS angular notations in multiple formats', () => {
    expect(formatDMS(124, 30, 15)).toBe('124° 30\' 15"');

    const p1 = parseDMSInput('124° 30\' 15"');
    expect(p1?.deg).toBe(124);
    expect(p1?.min).toBe(30);
    expect(p1?.sec).toBe(15);

    const p2 = parseDMSInput('124-30-15');
    expect(p2?.deg).toBe(124);
    expect(p2?.min).toBe(30);

    const rad = dmsToRadians(90, 0, 0);
    expect(rad).toBeCloseTo(Math.PI / 2, 5);
  });

  it('computes forward traverse radiation point given base (E, N), bearing (DMS), and distance', () => {
    // Radiate Due North (0 deg) 500 ft from 900,000 / 100,000
    const northPt = calculateTraverseRadiation(900000, 100000, 0, 0, 0, 500);
    expect(northPt.easting).toBeCloseTo(900000, 1);
    expect(northPt.northing).toBeCloseTo(100500, 1);

    // Radiate Due East (90 deg) 400 ft
    const eastPt = calculateTraverseRadiation(900000, 100000, 90, 0, 0, 400);
    expect(eastPt.easting).toBeCloseTo(900400, 1);
    expect(eastPt.northing).toBeCloseTo(100000, 1);
  });

  it('calculates inverse bearing, back bearing, and distances between two stations', () => {
    const inv = calculateInverseWithBackBearing(900000, 100000, 900300, 100400);
    expect(inv.distanceFt).toBeCloseTo(500, 1);
    expect(inv.dE).toBeCloseTo(300, 1);
    expect(inv.dN).toBeCloseTo(400, 1);
    expect(inv.backBearing).toBeDefined();
  });

  it('adjusts closed loop traverse using the Bowditch (Compass) Rule with precision calculation', () => {
    const stations = [
      { name: 'ST1-ST2', deg: 90, min: 0, sec: 0, distanceFt: 500 },
      { name: 'ST2-ST3', deg: 0, min: 0, sec: 0, distanceFt: 400 },
      { name: 'ST3-ST4', deg: 270, min: 0, sec: 0, distanceFt: 500 },
      { name: 'ST4-ST1', deg: 180, min: 0, sec: 0, distanceFt: 400.1 }, // slight misclosure
    ];

    const result = calculateBowditchAdjustment(stations, 900000, 100000);
    expect(result.stations.length).toBe(4);
    expect(result.totalPerimeterFt).toBeCloseTo(1800.1, 1);
    expect(result.linearMisclosureFt).toBeDefined();
    expect(result.precisionRatio).toBeGreaterThan(1000);
    expect(result.precisionFormatted).toContain('1 :');
  });

  it('converts square feet into multi-unit area breakdown', () => {
    const area = getAreaMultiUnits(43560); // exactly 1 acre
    expect(area.acres).toBeCloseTo(1.0, 2);
    expect(area.hectares).toBeCloseTo(0.405, 2);
    expect(area.perches).toBeCloseTo(160, 1);
  });

  it('calculates boundary setback polygon offsets', () => {
    const beacons = [
      { eastingFt: 900000, northingFt: 100000 },
      { eastingFt: 900500, northingFt: 100000 },
      { eastingFt: 900500, northingFt: 100500 },
      { eastingFt: 900000, northingFt: 100500 },
    ];

    const insideSetback = calculateBoundarySetbackPolygon(beacons, 20, 'inside');
    expect(insideSetback.length).toBe(4);
  });

  it('subdivides rectangular parcels into proportional lots', () => {
    const beacons = [
      { id: '1', name: 'A', eastingFt: 900000, northingFt: 100000 },
      { id: '2', name: 'B', eastingFt: 900400, northingFt: 100000 },
      { id: '3', name: 'C', eastingFt: 900400, northingFt: 100200 },
      { id: '4', name: 'D', eastingFt: 900000, northingFt: 100200 },
    ];

    const lots = calculateParcelSubdivision(beacons, 2);
    expect(lots.length).toBe(2);
    expect(lots[0].areaSqFt).toBeCloseTo(40000, 0); // 80,000 / 2 = 40,000
    expect(lots[1].areaSqFt).toBeCloseTo(40000, 0);
  });
});
