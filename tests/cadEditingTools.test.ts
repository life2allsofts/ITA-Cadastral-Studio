import { describe, it, expect } from 'vitest';
import {
  getLineIntersection,
  moveCadElements,
  copyCadElements,
  rotateCadElements,
  offsetCadLine,
  splitCadLineAtPoint,
  joinConnectedLines,
  trimLineWithBoundary,
  extendLineToBoundary,
} from '../src/utils/cadEditingTools';
import { CadBeacon, CadLine, CadParcel } from '../src/types/cadSurveyTypes';

describe('CAD Editing Tools Engine', () => {
  const sampleBeacons: CadBeacon[] = [
    { id: 'b1', name: 'BP 1', eastingFt: 1000, northingFt: 1000, beaconType: 'concrete_pillar' },
    { id: 'b2', name: 'BP 2', eastingFt: 2000, northingFt: 1000, beaconType: 'concrete_pillar' },
    { id: 'b3', name: 'BP 3', eastingFt: 2000, northingFt: 2000, beaconType: 'concrete_pillar' },
    { id: 'b4', name: 'BP 4', eastingFt: 1000, northingFt: 2000, beaconType: 'concrete_pillar' },
  ];

  const sampleLines: CadLine[] = [
    {
      id: 'l1',
      fromBeaconId: 'b1',
      toBeaconId: 'b2',
      startEasting: 1000,
      startNorthing: 1000,
      endEasting: 2000,
      endNorthing: 1000,
      distanceFt: 1000,
      lineType: 'boundary',
    },
    {
      id: 'l2',
      fromBeaconId: 'b2',
      toBeaconId: 'b3',
      startEasting: 2000,
      startNorthing: 1000,
      endEasting: 2000,
      endNorthing: 2000,
      distanceFt: 1000,
      lineType: 'boundary',
    },
  ];

  const sampleParcels: CadParcel[] = [
    {
      id: 'p1',
      name: 'PARCEL 1',
      beaconIds: ['b1', 'b2', 'b3', 'b4'],
      color: '#ec4899',
      areaSqFt: 1000000,
      areaAcres: 22.9568,
      areaHectares: 9.2903,
      areaPerches: 3673.1,
      areaSqM: 92903,
    },
  ];

  it('calculates 2D line-line intersection accurately', () => {
    // Line 1: (0, 0) to (100, 100)
    // Line 2: (0, 100) to (100, 0)
    const isect = getLineIntersection(0, 0, 100, 100, 0, 100, 100, 0);
    expect(isect).not.toBeNull();
    expect(isect?.x).toBeCloseTo(50, 1);
    expect(isect?.y).toBeCloseTo(50, 1);
    expect(isect?.onSegment1).toBe(true);
    expect(isect?.onSegment2).toBe(true);
  });

  it('moves selected CAD elements by delta Easting and Northing', () => {
    const res = moveCadElements(sampleBeacons, sampleLines, sampleParcels, ['b1'], ['l1'], [], 100, 200);
    const movedB1 = res.beacons.find((b) => b.id === 'b1');
    expect(movedB1?.eastingFt).toBe(1100);
    expect(movedB1?.northingFt).toBe(1200);

    const unmovedB2 = res.beacons.find((b) => b.id === 'b2');
    expect(unmovedB2?.eastingFt).toBe(2000);
    expect(unmovedB2?.northingFt).toBe(1000);
  });

  it('duplicates and copies CAD elements with offset', () => {
    // Copy only beacons b1 and b2
    const resBeacons = copyCadElements(sampleBeacons, sampleLines, sampleParcels, ['b1', 'b2'], ['l1'], [], 50, 50);
    expect(resBeacons.newBeacons.length).toBe(2);
    expect(resBeacons.newBeacons[0].eastingFt).toBe(1050);
    expect(resBeacons.newBeacons[0].northingFt).toBe(1050);
    expect(resBeacons.newLines.length).toBe(1);

    // Copy whole parcel
    const resParcel = copyCadElements(sampleBeacons, sampleLines, sampleParcels, [], [], ['p1'], 100, 100);
    expect(resParcel.newBeacons.length).toBe(4);
    expect(resParcel.newParcels.length).toBe(1);
    expect(resParcel.newParcels[0].name).toContain('COPY');
  });

  it('rotates CAD elements around base point', () => {
    // Rotate (1100, 1000) around (1000, 1000) by 90 degrees
    const b: CadBeacon[] = [{ id: 'b_rot', name: 'Rot', eastingFt: 1100, northingFt: 1000, beaconType: 'concrete_pillar' }];
    const res = rotateCadElements(b, [], [], ['b_rot'], [], [], 1000, 1000, 90);
    expect(res.beacons[0].eastingFt).toBeCloseTo(1000, 0);
    expect(res.beacons[0].northingFt).toBeCloseTo(1100, 0);
  });

  it('generates parallel offset lines for setbacks', () => {
    const line: CadLine = {
      id: 'l_base',
      startEasting: 1000,
      startNorthing: 1000,
      endEasting: 2000,
      endNorthing: 1000,
      distanceFt: 1000,
      lineType: 'boundary',
    };

    const offsetLeft = offsetCadLine(line, 50, 'left');
    expect(offsetLeft.distanceFt).toBeCloseTo(1000, 0);
    expect(offsetLeft.startNorthing).toBeCloseTo(1050, 0);
    expect(offsetLeft.endNorthing).toBeCloseTo(1050, 0);
  });

  it('splits line into 2 segments with an intermediate beacon', () => {
    const line: CadLine = {
      id: 'l_split',
      startEasting: 1000,
      startNorthing: 1000,
      endEasting: 2000,
      endNorthing: 1000,
      distanceFt: 1000,
      lineType: 'boundary',
    };

    const res = splitCadLineAtPoint(line, 1500, 1000, 'SP_1');
    expect(res.newBeacon.eastingFt).toBe(1500);
    expect(res.line1.distanceFt).toBeCloseTo(500, 0);
    expect(res.line2.distanceFt).toBeCloseTo(500, 0);
  });

  it('joins two connected lines into a single continuous segment', () => {
    const l1: CadLine = {
      id: 'l1',
      startEasting: 1000,
      startNorthing: 1000,
      endEasting: 1500,
      endNorthing: 1000,
      distanceFt: 500,
      lineType: 'boundary',
    };
    const l2: CadLine = {
      id: 'l2',
      startEasting: 1500,
      startNorthing: 1000,
      endEasting: 2000,
      endNorthing: 1000,
      distanceFt: 500,
      lineType: 'boundary',
    };

    const joined = joinConnectedLines(l1, l2);
    expect(joined).not.toBeNull();
    expect(joined?.distanceFt).toBeCloseTo(1000, 0);
    expect(joined?.startEasting).toBe(1000);
    expect(joined?.endEasting).toBe(2000);
  });

  it('trims line at intersection with boundary line', () => {
    const subject: CadLine = {
      id: 'l_subj',
      startEasting: 0,
      startNorthing: 50,
      endEasting: 100,
      endNorthing: 50,
      distanceFt: 100,
      lineType: 'boundary',
    };
    const boundary: CadLine = {
      id: 'l_bnd',
      startEasting: 50,
      startNorthing: 0,
      endEasting: 50,
      endNorthing: 100,
      distanceFt: 100,
      lineType: 'boundary',
    };

    const trimmed = trimLineWithBoundary(subject, boundary, 10, 50);
    expect(trimmed).not.toBeNull();
    expect(trimmed?.startEasting).toBeCloseTo(50, 0);
    expect(trimmed?.endEasting).toBeCloseTo(100, 0);
  });

  it('extends line to meet boundary line intersection', () => {
    const subject: CadLine = {
      id: 'l_subj',
      startEasting: 0,
      startNorthing: 50,
      endEasting: 40,
      endNorthing: 50,
      distanceFt: 40,
      lineType: 'boundary',
    };
    const boundary: CadLine = {
      id: 'l_bnd',
      startEasting: 100,
      startNorthing: 0,
      endEasting: 100,
      endNorthing: 100,
      distanceFt: 100,
      lineType: 'boundary',
    };

    const extended = extendLineToBoundary(subject, boundary);
    expect(extended).not.toBeNull();
    expect(extended?.endEasting).toBeCloseTo(100, 0);
    expect(extended?.distanceFt).toBeCloseTo(100, 0);
  });
});
