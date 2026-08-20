import { describe, it, expect } from 'vitest';
import { exportProjectToDXF, parseDXFFile } from '../src/utils/dxfCad';
import { CadProject } from '../src/types/cadSurveyTypes';

describe('DXF CAD Interoperability Suite (v3.0.0)', () => {
  const sampleProject: CadProject = {
    id: 'proj_1',
    name: 'Survey Plan Accra',
    client: 'Kwame Mensah',
    locality: 'East Legon',
    district: 'Ayawaso West Municipal',
    region: 'GREATER ACCRA',
    crs: 'EPSG:2136 (Ghana Grid)',
    unit: 'feet',
    createdDate: new Date().toISOString(),
    updatedDate: new Date().toISOString(),
    autoBeaconPrefix: 'BP.',
    nextBeaconNumber: 4,
    sheets: [],
    activeSheetId: '',
    beacons: [
      { id: 'b1', name: 'BP.1', eastingFt: 902000, northingFt: 116000, elevationM: 45, beaconType: 'concrete_pillar' },
      { id: 'b2', name: 'BP.2', eastingFt: 902500, northingFt: 116000, elevationM: 46, beaconType: 'concrete_pillar' },
      { id: 'b3', name: 'BP.3', eastingFt: 902500, northingFt: 116500, elevationM: 48, beaconType: 'concrete_pillar' },
    ],
    lines: [],
    parcels: [
      {
        id: 'parc_1',
        name: 'Plot 1',
        beaconIds: ['b1', 'b2', 'b3'],
        areaSqFt: 125000,
        areaAcres: 2.87,
        areaHectares: 1.16,
        areaPerches: 459.2,
        areaSqM: 11612.9,
        color: '#ec4899',
      },
    ],
    annotations: [
      { id: 'ann_1', text: 'PROPOSED ACCESS ROAD', eastingFt: 902200, northingFt: 115900, fontSizePx: 14 },
    ],
    layers: [
      { id: 'l1', name: 'SURVEY_BOUNDARY', color: '#ef4444', visible: true, locked: false },
      { id: 'l2', name: 'BEACONS', color: '#10b981', visible: true, locked: false },
    ],
  };

  it('generates standard ASCII DXF R12 structure with HEADER, TABLES, and ENTITIES', () => {
    const dxfString = exportProjectToDXF(sampleProject);
    expect(dxfString).toContain('SECTION');
    expect(dxfString).toContain('HEADER');
    expect(dxfString).toContain('TABLES');
    expect(dxfString).toContain('ENTITIES');
    expect(dxfString).toContain('POINT');
    expect(dxfString).toContain('TEXT');
    expect(dxfString).toContain('LINE');
    expect(dxfString).toContain('EOF');
    expect(dxfString).toContain('BP.1');
    expect(dxfString).toContain('902000.000');
  });

  it('parses DXF strings back into survey beacons, lines, and annotations', () => {
    const dxfContent = exportProjectToDXF(sampleProject);
    const parsed = parseDXFFile(dxfContent);

    expect(parsed.beacons.length).toBeGreaterThanOrEqual(3);
    expect(parsed.lines.length).toBeGreaterThanOrEqual(3); // 3 parcel boundary lines
    expect(parsed.annotations.length).toBeGreaterThanOrEqual(1);
    expect(parsed.annotations.some((a) => a.text === 'PROPOSED ACCESS ROAD')).toBe(true);
  });
});

