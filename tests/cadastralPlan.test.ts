import { describe, it, expect } from 'vitest';
import {
  calculateBearingAndDistance,
  calculateParcelArea,
  computeAutoGridIntersection,
  computeGridBoundsForPaperAndScale,
  getGridIntervalForScale,
  generateBoundarySchedule,
  formatBearingCustom,
  formatDistanceCustom,
  computeDiagramOfSurveyLayout,
  detectControlAndPlotPoints,
  extractRegionalNumber,
  formatBeaconWithRegionalNumber,
  computeInwardOffsetPolygon,
  BeaconEntry,
  SurveyControlPoint,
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

  it('computes scale-based grid intervals and paper grid bounds (v3.2.7)', () => {
    // 1,000 ft is the statutory Ghanaian default interval for cadastral plans across scales
    expect(getGridIntervalForScale(1250)).toBe(1000);
    expect(getGridIntervalForScale(2500)).toBe(1000);
    expect(getGridIntervalForScale(5000)).toBe(1000);
    expect(getGridIntervalForScale(10000)).toBe(1000);
    expect(getGridIntervalForScale(25000)).toBe(1000);

    // Compute grid bounds on A4 (2x2 grid lines = 1x1 cell) vs A3 (3x3 grid lines = 2x2 cells)
    const boundsA4 = computeGridBoundsForPaperAndScale(sampleBeacons, 'A4', 2500, 1000);
    expect(boundsA4.eastingMax - boundsA4.eastingMin).toBe(1000); // 1 cell
    expect(boundsA4.northingMax - boundsA4.northingMin).toBe(1000); // 1 cell

    const boundsA3 = computeGridBoundsForPaperAndScale(sampleBeacons, 'A3', 2500, 1000);
    expect(boundsA3.eastingMax - boundsA3.eastingMin).toBe(2000); // 2 cells
    expect(boundsA3.northingMax - boundsA3.northingMin).toBe(2000); // 2 cells
  });

  it('computes Diagram of Survey (Not to Scale) with control radiation and closure rays (v3.2.7)', () => {
    const controlPoint: SurveyControlPoint = {
      name: 'SGGA C2600 17 6',
      northingFt: 364495.95,
      eastingFt: 1199762.43,
      role: 'control',
    };
    const closurePoint: SurveyControlPoint = {
      name: 'SGGA C2600 17 4',
      northingFt: 363758.63,
      eastingFt: 1199747.88,
      role: 'closure',
    };

    const layout = computeDiagramOfSurveyLayout({
      controlPoint,
      closurePoint,
      beacons: sampleBeacons,
      width: 800,
      height: 600,
    });

    expect(layout.controlPoint).toBeDefined();
    expect(layout.closurePoint).toBeDefined();
    expect(layout.plotCorners.length).toBe(sampleBeacons.length);
    expect(layout.closureRay).toBeDefined();
    expect(layout.closureRay?.bearingFormatted).toBeDefined();
    expect(layout.closureRay?.distanceFormatted).toBeDefined();
    expect(layout.groundDistToClosureFt).toBeGreaterThan(0);
    expect(layout.rays.length).toBe(sampleBeacons.length);
  });

  it('formats custom distance precision and bearing DMS vs DM formats (v3.1.6)', () => {
    // Distance decimal precision
    expect(formatDistanceCustom(60113.4567, 0)).toBe('60113');
    expect(formatDistanceCustom(60113.4567, 1)).toBe('60113.5');
    expect(formatDistanceCustom(60113.4567, 2)).toBe('60113.46');
    expect(formatDistanceCustom(60113.4567, 4)).toBe('60113.4567');

    // Bearing format: DMS vs DM_DEC vs DM
    expect(formatBearingCustom(57, 36, 15, 'dms')).toBe("057°36'15\"");
    expect(formatBearingCustom(57, 36, 0, 'dms')).toBe("057°36'00\"");
    expect(formatBearingCustom(57, 36, 30, 'dm_dec')).toBe("057°36.5'");
    expect(formatBearingCustom(57, 36, 30, 'dm')).toBe("057°36'");
    expect(formatBearingCustom(57, 36, 0, 'dm')).toBe("057°36'");
  });

  it('extracts and formats regional numbers (v3.2.9)', () => {
    expect(extractRegionalNumber('SGGA B1258/26/1')).toBe('SGGA B1258/26');
    expect(extractRegionalNumber('SGGA.C3335/26/4')).toBe('SGGA.C3335/26');
    expect(extractRegionalNumber('SGGA G4250/24/3')).toBe('SGGA G4250/24');
    expect(extractRegionalNumber('SGA 105/26/2')).toBe('SGA 105/26');

    expect(formatBeaconWithRegionalNumber('SGGA B1258/26', 0)).toBe('SGGA B1258/26/1');
    expect(formatBeaconWithRegionalNumber('SGGA B1258/26', 3)).toBe('SGGA B1258/26/4');
    expect(formatBeaconWithRegionalNumber('SGGA.C3335/26', 1)).toBe('SGGA.C3335/26/2');
  });

  it('computes statutory inward offset polygon for pink/red edge ribbon (v3.2.9)', () => {
    const square = [
      { x: 100, y: 100 },
      { x: 300, y: 100 },
      { x: 300, y: 300 },
      { x: 100, y: 300 },
    ];
    const offset = computeInwardOffsetPolygon(square, 5);
    expect(offset.length).toBe(4);
    // All offset points should be inside the original 100-300 box
    for (const pt of offset) {
      expect(pt.x).toBeGreaterThan(100);
      expect(pt.x).toBeLessThan(300);
      expect(pt.y).toBeGreaterThan(100);
      expect(pt.y).toBeLessThan(300);
    }
  });

  it('supports independently movable control point and parcel in Diagram of Survey (v3.2.9)', () => {
    const controlPoint: SurveyControlPoint = {
      name: 'SGGA C2600 17 6',
      northingFt: 364495.95,
      eastingFt: 1199762.43,
      role: 'control',
    };

    const initialLayout = computeDiagramOfSurveyLayout({
      controlPoint,
      beacons: sampleBeacons,
      width: 800,
      height: 600,
    });

    const shiftedControlLayout = computeDiagramOfSurveyLayout({
      controlPoint,
      beacons: sampleBeacons,
      width: 800,
      height: 600,
      controlOffsetX: 50,
      controlOffsetY: -30,
    });

    // Control point moves by the exact offset
    expect(shiftedControlLayout.controlPoint!.x).toBeCloseTo(initialLayout.controlPoint!.x + 50, 1);
    expect(shiftedControlLayout.controlPoint!.y).toBeCloseTo(initialLayout.controlPoint!.y - 30, 1);

    // Plot corners remain in their original positions (plot does not move when control moves)
    expect(shiftedControlLayout.plotCorners[0].x).toBeCloseTo(initialLayout.plotCorners[0].x, 1);
    expect(shiftedControlLayout.plotCorners[0].y).toBeCloseTo(initialLayout.plotCorners[0].y, 1);

    // Rays emanate from the new shifted control base to the plot corners
    expect(shiftedControlLayout.rays[0].from.x).toBeCloseTo(shiftedControlLayout.controlPoint!.x, 1);
    expect(shiftedControlLayout.rays[0].from.y).toBeCloseTo(shiftedControlLayout.controlPoint!.y, 1);
    expect(shiftedControlLayout.rays[0].to.x).toBeCloseTo(shiftedControlLayout.plotCorners[0].x, 1);
    expect(shiftedControlLayout.rays[0].to.y).toBeCloseTo(shiftedControlLayout.plotCorners[0].y, 1);
  });
});
