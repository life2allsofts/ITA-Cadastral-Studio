import { describe, it, expect } from 'vitest';
import {
  computePolygonCentroid,
  isPointInPolygon,
  computeRoadGeometry,
  computeAllRoadGeometries,
  computeRoadAreaBreakdown,
  BeaconEntry,
  RoadReservation,
  ROAD_PRESETS,
} from '../src/utils/cadastralPlan';

describe('Road Reservation Tool & Vector Mathematics', () => {
  // A 300 ft (East-West) by 400 ft (North-South) rectangular parcel
  // Area = 120,000 sq ft
  // Centroid = (902150, 116200)
  const sampleBeacons: BeaconEntry[] = [
    { id: 'b1', name: 'BP.1', lat: 5.600, lon: -0.180, eastingFt: 902000, northingFt: 116000 },
    { id: 'b2', name: 'BP.2', lat: 5.600, lon: -0.179, eastingFt: 902300, northingFt: 116000 },
    { id: 'b3', name: 'BP.3', lat: 5.602, lon: -0.179, eastingFt: 902300, northingFt: 116400 },
    { id: 'b4', name: 'BP.4', lat: 5.602, lon: -0.180, eastingFt: 902000, northingFt: 116400 },
  ];

  it('calculates accurate polygon centroid using vector shoelace integration', () => {
    const centroid = computePolygonCentroid(sampleBeacons);
    expect(centroid.eastingFt).toBeCloseTo(902150, 1);
    expect(centroid.northingFt).toBeCloseTo(116200, 1);
  });

  it('accurately tests if points are inside or outside the parcel using ray-casting', () => {
    // Inside point (center of parcel)
    expect(isPointInPolygon({ eastingFt: 902150, northingFt: 116200 }, sampleBeacons)).toBe(true);

    // Outside point to the South
    expect(isPointInPolygon({ eastingFt: 902150, northingFt: 115900 }, sampleBeacons)).toBe(false);

    // Outside point to the North
    expect(isPointInPolygon({ eastingFt: 902150, northingFt: 116500 }, sampleBeacons)).toBe(false);
  });

  it('computes inner road reservation vector offset into the parcel (Right-of-Way)', () => {
    const innerRoad: RoadReservation = {
      id: 'road_1',
      name: 'Access Road',
      type: 'access',
      fromBeaconId: 'b1',
      toBeaconId: 'b2',
      widthFt: 50,
      side: 'inner',
    };

    const geom = computeRoadGeometry(innerRoad, sampleBeacons);
    expect(geom).not.toBeNull();
    if (!geom) return;

    // Edge length: from 902000 to 902300 = 300 ft
    expect(geom.lengthFt).toBeCloseTo(300, 1);
    expect(geom.widthFt).toBe(50);
    expect(geom.sqFt).toBe(15000); // 300 * 50 = 15,000 sq ft

    // South edge runs East (090° bearing). Inner normal must point North (+Y / +northing)
    expect(geom.offsetLine.start.northingFt).toBeCloseTo(116050, 1);
    expect(geom.offsetLine.end.northingFt).toBeCloseTo(116050, 1);
    expect(geom.offsetLine.start.eastingFt).toBeCloseTo(902000, 1);
    expect(geom.offsetLine.end.eastingFt).toBeCloseTo(902300, 1);

    // Verify offset line length matches parcel edge length (300 ft)
    const offsetLen = Math.hypot(
      geom.offsetLine.end.eastingFt - geom.offsetLine.start.eastingFt,
      geom.offsetLine.end.northingFt - geom.offsetLine.start.northingFt
    );
    expect(offsetLen).toBeCloseTo(300, 1);

    // Centerline should be halfway (25 ft offset)
    expect(geom.centerline.start.northingFt).toBeCloseTo(116025, 1);
    expect(geom.centerline.end.northingFt).toBeCloseTo(116025, 1);

    // Closed 4-vertex polygon
    expect(geom.polygonCoords.length).toBe(4);
    expect(geom.polygonCoords[0]).toEqual({ eastingFt: 902000, northingFt: 116000 });
    expect(geom.polygonCoords[1]).toEqual({ eastingFt: 902300, northingFt: 116000 });
    expect(geom.polygonCoords[2]).toEqual({ eastingFt: 902300, northingFt: 116050 });
    expect(geom.polygonCoords[3]).toEqual({ eastingFt: 902000, northingFt: 116050 });
  });

  it('computes outer road reservation vector offset outside the parcel (Adjacent Road)', () => {
    const outerRoad: RoadReservation = {
      id: 'road_2',
      name: 'Main Road Frontage',
      type: 'main',
      fromBeaconId: 'b1',
      toBeaconId: 'b2',
      widthFt: 100,
      side: 'outer',
    };

    const geom = computeRoadGeometry(outerRoad, sampleBeacons);
    expect(geom).not.toBeNull();
    if (!geom) return;

    // Outer normal must point South (-Y / -northing) away from centroid
    expect(geom.offsetLine.start.northingFt).toBeCloseTo(115900, 1);
    expect(geom.offsetLine.end.northingFt).toBeCloseTo(115900, 1);
    expect(geom.sqFt).toBe(30000); // 300 * 100 = 30,000 sq ft
  });

  it('supports multi-road configuration along different parcel boundaries', () => {
    const roads: RoadReservation[] = [
      // Side 1: South boundary (300 ft) - 50 ft inner Access Road
      {
        id: 'r1',
        name: 'Access Road',
        type: 'access',
        fromBeaconId: 'b1',
        toBeaconId: 'b2',
        widthFt: 50,
        side: 'inner',
      },
      // Side 2: East boundary (400 ft) - 100 ft outer Main Road
      {
        id: 'r2',
        name: 'Kumasi Highway',
        type: 'main',
        fromBeaconId: 'b2',
        toBeaconId: 'b3',
        widthFt: 100,
        side: 'outer',
      },
      // Side 3: North boundary (300 ft) - 15 ft inner Drainage
      {
        id: 'r3',
        name: 'Drainage Reservation',
        type: 'drainage',
        fromBeaconId: 'b3',
        toBeaconId: 'b4',
        widthFt: 15,
        side: 'inner',
      },
    ];

    const computed = computeAllRoadGeometries(roads, sampleBeacons);
    expect(computed.length).toBe(3);

    // Verify lengths
    expect(computed[0].lengthFt).toBeCloseTo(300, 1);
    expect(computed[1].lengthFt).toBeCloseTo(400, 1);
    expect(computed[2].lengthFt).toBeCloseTo(300, 1);

    // Verify areas
    expect(computed[0].sqFt).toBe(15000); // 300 * 50
    expect(computed[1].sqFt).toBe(40000); // 400 * 100
    expect(computed[2].sqFt).toBe(4500);  // 300 * 15
  });

  it('computes accurate Gross, Road, and Net Area breakdown according to SMD standards', () => {
    const roads: RoadReservation[] = [
      // 50 ft inner road on 300 ft edge = 15,000 sq ft inner (deducted)
      {
        id: 'r1',
        name: 'Access Road',
        type: 'access',
        fromBeaconId: 'b1',
        toBeaconId: 'b2',
        widthFt: 50,
        side: 'inner',
      },
      // 100 ft outer road on 400 ft edge = 40,000 sq ft outer (not deducted)
      {
        id: 'r2',
        name: 'Outer Frontage',
        type: 'main',
        fromBeaconId: 'b2',
        toBeaconId: 'b3',
        widthFt: 100,
        side: 'outer',
      },
    ];

    const breakdown = computeRoadAreaBreakdown(sampleBeacons, roads);

    // Gross: 120,000 sq ft (2.75 ac from calculateParcelArea rounding to 2 decimal places)
    expect(breakdown.grossSqFt).toBe(120000);
    expect(breakdown.grossAcres).toBeCloseTo(120000 / 43560, 2);

    // Road totals
    expect(breakdown.innerRoadSqFt).toBe(15000);
    expect(breakdown.outerRoadSqFt).toBe(40000);
    expect(breakdown.roadSqFt).toBe(55000);

    // Net Area = Gross (120,000) - Inner (15,000) = 105,000 sq ft
    expect(breakdown.netSqFt).toBe(105000);
    expect(breakdown.netAcres).toBeCloseTo(105000 / 43560, 2);
    expect(breakdown.netHectares).toBeGreaterThan(0);
  });

  it('provides standard road presets with verified statutory widths and colors', () => {
    expect(ROAD_PRESETS.access.defaultWidthFt).toBe(50);
    expect(ROAD_PRESETS.main.defaultWidthFt).toBe(100);
    expect(ROAD_PRESETS.service.defaultWidthFt).toBe(30);
    expect(ROAD_PRESETS.drainage.defaultWidthFt).toBe(15);
    expect(ROAD_PRESETS.footpath.defaultWidthFt).toBe(10);
    // Lands Commission requirement: Roads should not be filled with any color (transparent)
    expect(ROAD_PRESETS.access.fillColor).toBe('transparent');
    expect(ROAD_PRESETS.main.fillColor).toBe('transparent');
  });

  it('calculates extended road coordinates when continuous road extension is specified', () => {
    // Edge b1 -> b2 is from (902000, 116000) to (902300, 116000) [300 ft heading East]
    // Outer offset is 50 ft South (Northing = 115950)
    const continuousRoad: RoadReservation = {
      id: 'road_cont',
      name: '',
      type: 'access',
      fromBeaconId: 'b1',
      toBeaconId: 'b2',
      widthFt: 50,
      side: 'outer',
      extensionFt: 50, // 50 ft continuous extension past each end
    };

    const geom = computeRoadGeometry(continuousRoad, sampleBeacons);
    expect(geom).not.toBeNull();
    if (!geom) return;

    expect(geom.isExtended).toBe(true);
    expect(geom.extendStartFt).toBe(50);
    expect(geom.extendEndFt).toBe(50);

    // Original offset line ends at plot boundaries: Easting 902000 to 902300
    expect(geom.offsetLine.start.eastingFt).toBeCloseTo(902000, 1);
    expect(geom.offsetLine.end.eastingFt).toBeCloseTo(902300, 1);

    // Extended offset line extends 50 ft West of b1 and 50 ft East of b2
    expect(geom.offsetLine.extendedStart.eastingFt).toBeCloseTo(901950, 1);
    expect(geom.offsetLine.extendedEnd.eastingFt).toBeCloseTo(902350, 1);
    expect(geom.offsetLine.extendedStart.northingFt).toBeCloseTo(115950, 1);
    expect(geom.offsetLine.extendedEnd.northingFt).toBeCloseTo(115950, 1);

    // Extended centerline also extends 50 ft on each side
    expect(geom.centerline.extendedStart.eastingFt).toBeCloseTo(901950, 1);
    expect(geom.centerline.extendedEnd.eastingFt).toBeCloseTo(902350, 1);
  });

  it('terminates road line flush at parcel boundary corners when extension is 0 ft', () => {
    const flushRoad: RoadReservation = {
      id: 'road_flush',
      name: '',
      type: 'access',
      fromBeaconId: 'b1',
      toBeaconId: 'b2',
      widthFt: 50,
      side: 'outer',
      extensionFt: 0,
    };

    const geom = computeRoadGeometry(flushRoad, sampleBeacons);
    expect(geom).not.toBeNull();
    if (!geom) return;

    expect(geom.isExtended).toBe(false);
    expect(geom.offsetLine.extendedStart.eastingFt).toBeCloseTo(geom.offsetLine.start.eastingFt, 1);
    expect(geom.offsetLine.extendedEnd.eastingFt).toBeCloseTo(geom.offsetLine.end.eastingFt, 1);
  });

  it('implements Lands Commission labeling: no label for proposed road, custom label for urban road', () => {
    // Proposed road should have NO label, even if a generic preset name was present
    const proposedRoad: RoadReservation = {
      id: 'p1',
      name: '50 ft Access Road',
      type: 'access',
      fromBeaconId: 'b1',
      toBeaconId: 'b2',
      widthFt: 50,
      side: 'outer',
      roadCategory: 'proposed',
    };
    const geomProposed = computeRoadGeometry(proposedRoad, sampleBeacons);
    expect(geomProposed?.effectiveLabel).toBe('');

    // Urban road displays the user-entered road name without unsolicited suffix
    const urbanRoad: RoadReservation = {
      id: 'u1',
      name: 'Ring Road Central',
      label: 'Ring Road Central',
      type: 'main',
      fromBeaconId: 'b1',
      toBeaconId: 'b2',
      widthFt: 100,
      side: 'outer',
      roadCategory: 'urban',
    };
    const geomUrban = computeRoadGeometry(urbanRoad, sampleBeacons);
    expect(geomUrban?.effectiveLabel).toBe('Ring Road Central');

    // Deleting/clearing label results in empty label
    const deletedLabelRoad: RoadReservation = {
      ...urbanRoad,
      label: '',
      name: '',
    };
    const geomDeleted = computeRoadGeometry(deletedLabelRoad, sampleBeacons);
    expect(geomDeleted?.effectiveLabel).toBe('');
  });
});
