import { describe, it, expect } from 'vitest';
import { findSnapCandidate, DEFAULT_SNAP_SETTINGS } from '../src/utils/cadSnapEngine';
import { CadBeacon, CadLine } from '../src/types/cadSurveyTypes';

describe('CAD Snap Engine (OSNAP, Grid, Polar Angle)', () => {
  const beacons: CadBeacon[] = [
    { id: 'b1', name: 'BP 1', eastingFt: 1000, northingFt: 1000, beaconType: 'concrete_pillar' },
    { id: 'b2', name: 'BP 2', eastingFt: 2000, northingFt: 1000, beaconType: 'concrete_pillar' },
  ];

  const lines: CadLine[] = [
    {
      id: 'l1',
      startEasting: 1000,
      startNorthing: 1000,
      endEasting: 2000,
      endNorthing: 1000,
      distanceFt: 1000,
      lineType: 'boundary',
    },
    {
      id: 'l2',
      startEasting: 1500,
      startNorthing: 500,
      endEasting: 1500,
      endNorthing: 1500,
      distanceFt: 1000,
      lineType: 'boundary',
    },
  ];

  it('snaps to nearest beacon/endpoint within tolerance', () => {
    const snap = findSnapCandidate(1005, 1003, beacons, lines, 1.0, DEFAULT_SNAP_SETTINGS);
    expect(snap).not.toBeNull();
    expect(snap?.type).toBe('endpoint');
    expect(snap?.eastingFt).toBe(1000);
    expect(snap?.northingFt).toBe(1000);
  });

  it('snaps to line midpoint', () => {
    // Midpoint of l1 is (1500, 1000)
    const snap = findSnapCandidate(1504, 1002, [], [lines[0]], 1.0, DEFAULT_SNAP_SETTINGS);
    expect(snap).not.toBeNull();
    expect(snap?.type).toBe('midpoint');
    expect(snap?.eastingFt).toBe(1500);
    expect(snap?.northingFt).toBe(1000);
  });

  it('snaps to line-line intersection', () => {
    // l1 (horizontal at y=1000) and l2 (vertical at x=1500) intersect at (1500, 1000)
    const snap = findSnapCandidate(1502, 1001, [], lines, 1.0, DEFAULT_SNAP_SETTINGS);
    expect(snap).not.toBeNull();
    expect(snap?.eastingFt).toBe(1500);
    expect(snap?.northingFt).toBe(1000);
  });

  it('snaps to polar angles from anchor point', () => {
    const anchor = { eastingFt: 1000, northingFt: 1000 };
    // Point at 45 degrees: (1070, 1072)
    const snap = findSnapCandidate(1070, 1072, [], [], 1.0, DEFAULT_SNAP_SETTINGS, anchor);
    expect(snap).not.toBeNull();
    expect(snap?.type).toBe('polar_angle');
    expect(snap?.polarAngleDeg).toBe(45);
  });

  it('snaps to Ghana Grid interval when no object snap nearby', () => {
    const snap = findSnapCandidate(4995, 3010, [], [], 1.0, {
      ...DEFAULT_SNAP_SETTINGS,
      gridIntervalFt: 1000,
    });
    expect(snap).not.toBeNull();
    expect(snap?.type).toBe('grid');
    expect(snap?.eastingFt).toBe(5000);
    expect(snap?.northingFt).toBe(3000);
  });
});
