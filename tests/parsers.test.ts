import { describe, it, expect } from 'vitest';
import {
  parsePythonCode,
  parseCSV,
  parseGeoJSON,
  parseKML,
  inspectRawCsvRows,
} from '../src/utils/parsers';

describe('Geospatial Data Parsers Engine', () => {
  it('parses Python clusters arrays and extracts coordinate points and title', () => {
    const pythonCode = `
import matplotlib.pyplot as plt
fig, ax = plt.subplots()
clusters = [
    {"name": "Accra (1-9)", "lat": 5.590, "lon": -0.182, "color": "red"},
    {"name": "Dodowa (10-13)", "lat": 5.882, "lon": -0.093, "color": "blue"}
]
ax.set_title("Greater Accra Mining Zones")
plt.show()
    `;

    const dataset = parsePythonCode(pythonCode);
    expect(dataset.points.length).toBe(2);
    expect(dataset.title).toBe('Greater Accra Mining Zones');
    expect(dataset.points[0].name).toBe('Accra (1-9)');
    expect(dataset.points[0].lat).toBeCloseTo(5.590, 3);
    expect(dataset.points[0].lon).toBeCloseTo(-0.182, 3);
  });

  it('inspects raw CSV rows with Northing, Easting, Beacon format', () => {
    const csvContent = `Northing,Easting,Beacon
116000,902000,BP.1
116000,902500,BP.2
116500,902500,BP.3
`;
    const rows = inspectRawCsvRows(csvContent);
    expect(rows.length).toBe(3);
    expect(rows[0].northing).toBe(116000);
    expect(rows[0].easting).toBe(902000);
    expect(rows[0].beaconName).toBe('BP.1');
  });

  it('parses CSV into a MapDataset with points and polygon boundary', () => {
    const csvContent = `Northing,Easting,Beacon
116000,902000,BP.1
116000,902500,BP.2
116500,902500,BP.3
`;
    const dataset = parseCSV(csvContent, 'Survey Table');
    expect(dataset.points.length).toBe(3);
    expect(dataset.points[0].northingFt).toBe(116000);
    expect(dataset.points[0].eastingFt).toBe(902000);
    expect(dataset.points[0].name).toBe('BP.1');
  });

  it('parses GeoJSON FeatureCollection correctly', () => {
    const geojson = JSON.stringify({
      type: 'FeatureCollection',
      name: 'Sample Boundaries',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-0.182, 5.590] },
          properties: { name: 'Pillar A', description: 'Primary Control' },
        },
      ],
    });

    const dataset = parseGeoJSON(geojson);
    expect(dataset.points.length).toBe(1);
    expect(dataset.points[0].name).toBe('Pillar A');
    expect(dataset.points[0].lat).toBeCloseTo(5.590, 3);
    expect(dataset.points[0].lon).toBeCloseTo(-0.182, 3);
  });

  it('parses KML Placemark structures', () => {
    const kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Survey Area</name>
    <Placemark>
      <name>Station 1</name>
      <Point>
        <coordinates>-0.182000,5.590000,0</coordinates>
      </Point>
    </Placemark>
  </Document>
</kml>`;

    const dataset = parseKML(kml);
    expect(dataset.points.length).toBe(1);
    expect(dataset.points[0].name).toBe('Station 1');
    expect(dataset.points[0].lat).toBeCloseTo(5.590, 3);
    expect(dataset.points[0].lon).toBeCloseTo(-0.182, 3);
  });
});
