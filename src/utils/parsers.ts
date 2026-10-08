import { MapDataset, MapPoint, MapLine, DatasetMetadata } from '../types';
import { ghanaGridToWGS84, wgs84ToGhanaGrid, detectCoordinateType } from './ghanaGrid';

export interface CSVParseOptions {
  connectionMode?: 'polygon' | 'line' | 'none';
  controlPointIndex?: number | null; // e.g. 0 for first point
  closurePointIndex?: number | null; // e.g. last index for closure control point
  selectedCornerIndices?: number[]; // list of indices to include as plot corners
}

/**
 * Parse Python code (matplotlib, folium, etc.) into structured MapDataset
 */
export function parsePythonCode(code: string): MapDataset {
  const points: MapPoint[] = [];
  const lines: MapLine[] = [];
  const metadata: DatasetMetadata = {
    sourceCode: code,
    dpi: 300,
    crsUsed: 'WGS84 (EPSG:4326)',
  };

  // 1. Extract figure title from ax.set_title("...") or plt.title("...")
  const titleMatch = code.match(/(?:ax\.set_title|plt\.title)\s*\(\s*["']([^"']+)["']/i);
  if (titleMatch) {
    metadata.figureTitle = titleMatch[1].replace(/\\n/g, ' ');
  } else {
    metadata.figureTitle = '';
  }

  // 2. Extract savefig filename from plt.savefig("...")
  const saveMatch = code.match(/plt\.savefig\s*\(\s*["']([^"']+)["']/i);
  if (saveMatch) {
    metadata.saveFilename = saveMatch[1];
  } else {
    metadata.saveFilename = 'Ghana_Validation_Map.png';
  }

  // 3. Extract xlabel & ylabel
  const xlabelMatch = code.match(/(?:ax\.set_xlabel|plt\.xlabel)\s*\(\s*["']([^"']+)["']/i);
  if (xlabelMatch) metadata.xlabel = xlabelMatch[1];
  const ylabelMatch = code.match(/(?:ax\.set_ylabel|plt\.ylabel)\s*\(\s*["']([^"']+)["']/i);
  if (ylabelMatch) metadata.ylabel = ylabelMatch[1];

  // 4. Try parsing array of dictionaries
  const dictArrayMatch = code.match(/(?:clusters|points|locations|data|nodes|control_points|sites)\s*=\s*\[([\s\S]*?)\]/i);

  let extractedItems: any[] = [];

  if (dictArrayMatch && dictArrayMatch[1]) {
    const rawArrayContent = dictArrayMatch[1];
    const dictRegex = /\{[^{}]+\}/g;
    const matches = rawArrayContent.match(dictRegex);

    if (matches) {
      matches.forEach((dictStr, idx) => {
        try {
          const jsonStr = dictStr
            .replace(/'/g, '"')
            .replace(/([a-zA-Z0-9_]+)\s*:/g, '"$1":')
            .replace(/,\s*\}/g, '}');

          const obj = JSON.parse(jsonStr);
          extractedItems.push(obj);
        } catch (e) {
          const nameM = dictStr.match(/["'](?:name|label|id|title|site)["']\s*:\s*["']([^"']+)["']/i);
          const latM = dictStr.match(/["'](?:lat|latitude|y)["']\s*:\s*([-+]?\d*\.?\d+)/i);
          const lonM = dictStr.match(/["'](?:lon|lng|longitude|x)["']\s*:\s*([-+]?\d*\.?\d+)/i);
          const eastM = dictStr.match(/["'](?:easting|e|x_gc)["']\s*:\s*([-+]?\d*\.?\d+)/i);
          const northM = dictStr.match(/["'](?:northing|n|y_gc)["']\s*:\s*([-+]?\d*\.?\d+)/i);

          if (latM && lonM) {
            extractedItems.push({
              name: nameM ? nameM[1] : `Point ${idx + 1}`,
              lat: parseFloat(latM[1]),
              lon: parseFloat(lonM[1]),
            });
          } else if (eastM && northM) {
            extractedItems.push({
              name: nameM ? nameM[1] : `Point ${idx + 1}`,
              easting: parseFloat(eastM[1]),
              northing: parseFloat(northM[1]),
            });
          }
        }
      });
    }
  }

  // Fallback scan across whole text if dict array didn't return items
  if (extractedItems.length === 0) {
    const looseDictRegex = /\{[^}]*?(?:lat|easting|northing|lon)[^}]*?\}/gi;
    const matches = code.match(looseDictRegex);
    if (matches) {
      matches.forEach((dictStr, idx) => {
        const nameM = dictStr.match(/["'](?:name|label|id|title)["']\s*:\s*["']([^"']+)["']/i);
        const latM = dictStr.match(/["'](?:lat|latitude)["']\s*:\s*([-+]?\d*\.?\d+)/i);
        const lonM = dictStr.match(/["'](?:lon|lng|longitude)["']\s*:\s*([-+]?\d*\.?\d+)/i);
        const eastM = dictStr.match(/["'](?:easting|e)["']\s*:\s*([-+]?\d*\.?\d+)/i);
        const northM = dictStr.match(/["'](?:northing|n)["']\s*:\s*([-+]?\d*\.?\d+)/i);

        if (latM && lonM) {
          extractedItems.push({
            name: nameM ? nameM[1] : `Point ${idx + 1}`,
            lat: parseFloat(latM[1]),
            lon: parseFloat(lonM[1]),
          });
        } else if (eastM && northM) {
          extractedItems.push({
            name: nameM ? nameM[1] : `Point ${idx + 1}`,
            easting: parseFloat(eastM[1]),
            northing: parseFloat(northM[1]),
          });
        }
      });
    }
  }

  // Process extracted objects
  extractedItems.forEach((item, idx) => {
    let lat = item.lat;
    let lon = item.lon || item.lng;
    let eastingFt = item.easting;
    let northingFt = item.northing;

    if ((lat === undefined || lon === undefined) && eastingFt !== undefined && northingFt !== undefined) {
      const wgsRes = ghanaGridToWGS84(eastingFt, northingFt);
      lat = wgsRes.lat;
      lon = wgsRes.lon;
    } else if (lat !== undefined && lon !== undefined && (eastingFt === undefined || northingFt === undefined)) {
      const ghanaRes = wgs84ToGhanaGrid(lat, lon);
      eastingFt = ghanaRes.eastingFt;
      northingFt = ghanaRes.northingFt;
    }

    if (lat !== undefined && lon !== undefined) {
      points.push({
        id: `point_${idx + 1}_${Date.now()}`,
        name: item.name || `Station ${idx + 1}`,
        lat: typeof lat === 'number' ? lat : parseFloat(lat),
        lon: typeof lon === 'number' ? lon : parseFloat(lon),
        eastingFt,
        northingFt,
        group: item.cluster || item.group || 'Validation Points',
        color: '#f59e0b',
        markerStyle: 'circle',
      });
    }
  });

  // If points were extracted, construct transect line
  if (points.length >= 2) {
    const transectCoords: [number, number][] = points.map((p) => [p.lat, p.lon]);
    lines.push({
      id: 'transect_line_1',
      name: 'South to North Transect Pathway',
      coordinates: transectCoords,
      strokeColor: '#3b82f6',
      strokeWidth: 3,
      dashed: true,
    });
  }

  return {
    id: `dataset_${Date.now()}`,
    title: metadata.figureTitle || 'Python Matplotlib Rendered Map',
    description: `Generated from Python code snippet (${points.length} features detected)`,
    sourceFormat: 'code',
    points,
    lines,
    metadata,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Robust cell splitter supporting comma, tab, semicolon, and multiple whitespace delimiters
 */
export function splitCsvRow(rowStr: string): string[] {
  const trimmed = rowStr.trim();
  if (!trimmed) return [];

  // Check delimiter preference: Tab > Comma > Semicolon > Multi-space
  if (trimmed.includes('\t')) {
    return trimmed.split('\t').map((c) => c.trim().replace(/^['"]|['"]$/g, '')).filter((c) => c !== '');
  }
  if (trimmed.includes(',')) {
    return trimmed.split(',').map((c) => c.trim().replace(/^['"]|['"]$/g, '')).filter((c) => c !== '');
  }
  if (trimmed.includes(';')) {
    return trimmed.split(';').map((c) => c.trim().replace(/^['"]|['"]$/g, '')).filter((c) => c !== '');
  }
  // Whitespace delimiter (space-separated)
  return trimmed.split(/\s{2,}|\t/).map((c) => c.trim().replace(/^['"]|['"]$/g, '')).filter((c) => c !== '');
}

export interface RawParsedCsvRow {
  index: number;
  originalLine: string;
  northing: number;
  easting: number;
  beaconName: string;
  lat: number;
  lon: number;
  isLikelyControl?: boolean;
}

/**
 * Inspects and extracts raw survey points from CSV text (supporting format: northing, easting, beacon)
 */
export function inspectRawCsvRows(csvText: string): RawParsedCsvRow[] {
  const linesRaw = csvText.trim().split(/\r?\n/).filter((line) => line.trim() !== '');
  if (linesRaw.length === 0) return [];

  const firstRowCells = splitCsvRow(linesRaw[0]);
  let eastingCol = -1;
  let northingCol = -1;
  let beaconCol = -1;
  let latCol = -1;
  let lonCol = -1;

  const hasHeaderKeywords = firstRowCells.some((cell) => {
    const lower = cell.toLowerCase().trim();
    return ['lat', 'latitude', 'lon', 'lng', 'longitude', 'easting', 'northing', 'label', 'name', 'site', 'station', 'point', 'x_gc', 'y_gc', 'x', 'y', 'n', 'e', 'beacon'].includes(lower);
  });

  const numericCellsCount = firstRowCells.filter((cell) => cell !== '' && !isNaN(Number(cell))).length;
  const hasHeader = hasHeaderKeywords || (numericCellsCount < 2 && isNaN(Number(firstRowCells[0])));

  if (hasHeader) {
    firstRowCells.forEach((c, idx) => {
      const lower = c.toLowerCase().trim();
      if (['beacon', 'name', 'id', 'point', 'label', 'station', 'site'].includes(lower) && beaconCol === -1) {
        beaconCol = idx;
      } else if (['easting', 'east', 'e', 'x_gc', 'x'].includes(lower) && eastingCol === -1) {
        eastingCol = idx;
      } else if (['northing', 'north', 'n', 'y_gc', 'y'].includes(lower) && northingCol === -1) {
        northingCol = idx;
      } else if (['lat', 'latitude'].includes(lower) && latCol === -1) {
        latCol = idx;
      } else if (['lon', 'lng', 'long', 'longitude'].includes(lower) && lonCol === -1) {
        lonCol = idx;
      }
    });
  }

  const startIndex = hasHeader ? 1 : 0;
  const results: RawParsedCsvRow[] = [];

  for (let i = startIndex; i < linesRaw.length; i++) {
    const rawLine = linesRaw[i];
    const cells = splitCsvRow(rawLine);
    if (cells.length < 2) continue;

    let northingFt: number | undefined;
    let eastingFt: number | undefined;
    let beaconName: string = '';
    let parsedLat: number | undefined;
    let parsedLon: number | undefined;

    // 1. Column header mapped parsing
    if (hasHeader && eastingCol !== -1 && northingCol !== -1) {
      eastingFt = parseFloat(cells[eastingCol]);
      northingFt = parseFloat(cells[northingCol]);
      if (beaconCol !== -1 && cells[beaconCol]) {
        beaconName = cells[beaconCol];
      }
    } else if (hasHeader && latCol !== -1 && lonCol !== -1) {
      parsedLat = parseFloat(cells[latCol]);
      parsedLon = parseFloat(cells[lonCol]);
      if (beaconCol !== -1 && cells[beaconCol]) {
        beaconName = cells[beaconCol];
      }
    }

    // 2. Positional / heuristic parsing if not resolved by headers
    if ((eastingFt === undefined || isNaN(eastingFt) || northingFt === undefined || isNaN(northingFt)) && (parsedLat === undefined || isNaN(parsedLat))) {
      const numEntries: { val: number; colIdx: number }[] = [];
      const nonNumEntries: { text: string; colIdx: number }[] = [];

      cells.forEach((c, cIdx) => {
        const n = parseFloat(c);
        if (!isNaN(n)) {
          numEntries.push({ val: n, colIdx: cIdx });
        } else if (c.trim() !== '') {
          nonNumEntries.push({ text: c.trim(), colIdx: cIdx });
        }
      });

      if (numEntries.length >= 2) {
        const v1 = numEntries[0].val;
        const v2 = numEntries[1].val;

        // Check if coordinates are in WGS84 Geographic within Ghana boundaries
        // Ghana Latitude: ~4.5° to 11.5° N, Longitude: ~ -3.5° to +1.5°
        if ((v1 >= 4.0 && v1 <= 12.0 && v2 >= -4.0 && v2 <= 2.0) || (v2 >= 4.0 && v2 <= 12.0 && v1 >= -4.0 && v1 <= 2.0)) {
          parsedLat = (v1 >= 4.0 && v1 <= 12.0) ? v1 : v2;
          parsedLon = (v1 >= 4.0 && v1 <= 12.0) ? v2 : v1;
        } else {
          // Check standard Lands Commission order: [Northing, Easting] vs [Easting, Northing]
          // If first number is Northing (~50,000 - 800,000) and second is Easting (~900,000 - 1,800,000)
          if (v1 < 800000 && v2 >= 800000) {
            northingFt = v1;
            eastingFt = v2;
          } else if (v1 >= 800000 && v2 < 800000) {
            eastingFt = v1;
            northingFt = v2;
          } else {
            // Default Lands Commission survey format [Northing, Easting]
            northingFt = v1;
            eastingFt = v2;
          }
        }

        if (nonNumEntries.length > 0) {
          beaconName = nonNumEntries.map((n) => n.text).join(' ');
        } else if (cells.length > 2 && isNaN(parseFloat(cells[2]))) {
          beaconName = cells.slice(2).join(' ');
        } else {
          beaconName = `P${results.length + 1}`;
        }
      }
    }

    // Convert WGS84 to Ghana Grid if parsed as Lat/Lon
    if (parsedLat !== undefined && parsedLon !== undefined && !isNaN(parsedLat) && !isNaN(parsedLon)) {
      const grid = wgs84ToGhanaGrid(parsedLat, parsedLon);
      eastingFt = grid.eastingFt;
      northingFt = grid.northingFt;
    }

    if (northingFt !== undefined && eastingFt !== undefined && !isNaN(northingFt) && !isNaN(eastingFt)) {
      const wgs = (parsedLat !== undefined && parsedLon !== undefined)
        ? { lat: parsedLat, lon: parsedLon }
        : ghanaGridToWGS84(eastingFt, northingFt);

      results.push({
        index: results.length,
        originalLine: rawLine,
        northing: northingFt,
        easting: eastingFt,
        beaconName: (beaconName || `P${results.length + 1}`).trim(),
        lat: wgs.lat,
        lon: wgs.lon,
        isLikelyControl: results.length === 0, // default first point as control point
      });
    }
  }

  return results;
}

/**
 * Parse CSV file or raw string into MapDataset with custom connection & control point options
 */
export function parseCSV(
  csvText: string,
  titleName: string = 'Imported CSV Map Data',
  options?: CSVParseOptions
): MapDataset {
  const rawRows = inspectRawCsvRows(csvText);
  if (rawRows.length === 0) {
    throw new Error('CSV file is empty or no valid coordinates could be identified.');
  }

  const controlIdx = options?.controlPointIndex !== undefined ? options.controlPointIndex : 0;
  const closureIdx = options?.closurePointIndex !== undefined ? options.closurePointIndex : (rawRows.length > 2 ? rawRows.length - 1 : null);
  const selectedCornerIndices = options?.selectedCornerIndices || rawRows.map((r) => r.index).filter((idx) => idx !== controlIdx && idx !== closureIdx);

  const points: MapPoint[] = [];

  rawRows.forEach((row) => {
    const isControl = row.index === controlIdx;
    const isClosure = row.index === closureIdx;
    const isCorner = selectedCornerIndices.includes(row.index);

    let group = 'Survey Point';
    let color = '#10b981'; // Emerald
    let markerStyle: 'circle' | 'square' | 'triangle' | 'star' | 'pin' = 'circle';

    if (isControl) {
      group = 'Control Point (Base)';
      color = '#ef4444'; // Red
      markerStyle = 'triangle';
    } else if (isClosure) {
      group = 'Closure Control Point';
      color = '#8b5cf6'; // Purple
      markerStyle = 'square';
    } else if (isCorner) {
      group = 'Plot Corner';
      color = '#ec4899'; // Pink
      markerStyle = 'circle';
    }

    points.push({
      id: `csv_pt_${row.index + 1}_${Date.now()}`,
      name: row.beaconName,
      lat: row.lat,
      lon: row.lon,
      eastingFt: row.easting,
      northingFt: row.northing,
      group,
      color,
      markerStyle,
      details: {
        'Northing (X)': `${row.northing.toFixed(2)} ft`,
        'Easting (Y)': `${row.easting.toFixed(2)} ft`,
        'Role': isControl ? 'Control Station' : isClosure ? 'Closure Check Station' : 'Boundary Corner',
      },
    });
  });

  const lines: MapLine[] = [];
  const connectionMode = options?.connectionMode || (selectedCornerIndices.length >= 3 ? 'polygon' : 'line');

  // Filter corners for polygon boundary
  const cornerPoints = rawRows
    .filter((r) => selectedCornerIndices.includes(r.index))
    .map((r) => [r.lat, r.lon] as [number, number]);

  if (connectionMode === 'polygon' && cornerPoints.length >= 3) {
    // Close polygon loop
    const closedCoords = [...cornerPoints, cornerPoints[0]];
    lines.push({
      id: `parcel_boundary_${Date.now()}`,
      name: `${titleName} - Parcel Boundary`,
      coordinates: closedCoords,
      strokeColor: '#ec4899',
      strokeWidth: 3,
      fillColor: '#ec489922',
      isPolygon: true,
      dashed: false,
    });
  } else if (connectionMode === 'line' && cornerPoints.length >= 2) {
    lines.push({
      id: `transect_line_${Date.now()}`,
      name: `${titleName} - Boundary Transect`,
      coordinates: cornerPoints,
      strokeColor: '#3b82f6',
      strokeWidth: 2.5,
      dashed: true,
    });
  }

  // Connect Control Point to First Corner via a Tie Line
  if (controlIdx !== null && controlIdx !== undefined && rawRows[controlIdx] && cornerPoints.length > 0) {
    const ctrl = rawRows[controlIdx];
    const firstCorner = rawRows.find((r) => selectedCornerIndices.includes(r.index));
    if (firstCorner) {
      lines.push({
        id: `tie_line_${Date.now()}`,
        name: `Tie Line: ${ctrl.beaconName} -> ${firstCorner.beaconName}`,
        coordinates: [
          [ctrl.lat, ctrl.lon],
          [firstCorner.lat, firstCorner.lon],
        ],
        strokeColor: '#ef4444',
        strokeWidth: 2,
        dashed: true,
      });
    }
  }

  return {
    id: `csv_dataset_${Date.now()}`,
    title: titleName,
    description: `Imported survey points: ${points.length} stations (${selectedCornerIndices.length} plot corners)`,
    sourceFormat: 'csv',
    points,
    lines,
    metadata: {
      figureTitle: titleName,
      crsUsed: 'Ghana National Grid (EPSG:2136)',
      notes: `Control Point: ${controlIdx !== null && rawRows[controlIdx] ? rawRows[controlIdx].beaconName : 'None'}, Closure Point: ${closureIdx !== null && rawRows[closureIdx] ? rawRows[closureIdx].beaconName : 'None'}`,
    },
    createdAt: new Date().toISOString(),
  };
}

/**
 * Parse KML / KMZ file into MapDataset
 */
export function parseKML(kmlText: string, titleName: string = 'Imported KML Layer'): MapDataset {
  const points: MapPoint[] = [];
  const lines: MapLine[] = [];

  const placemarkRegex = /<Placemark[\s\S]*?<\/Placemark>/gi;
  const placemarks: string[] = kmlText.match(placemarkRegex) || [];

  placemarks.forEach((pm, idx) => {
    const nameMatch = pm.match(/<name>([\s\S]*?)<\/name>/i);
    const name = nameMatch ? nameMatch[1].trim() : `Placemark ${idx + 1}`;

    const pointMatch = pm.match(/<Point>[\s\S]*?<coordinates>([\s\S]*?)<\/coordinates>[\s\S]*?<\/Point>/i);
    if (pointMatch) {
      const coordStr = pointMatch[1].trim();
      const parts = coordStr.split(',').map((c) => parseFloat(c.trim()));
      if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        const lon = parts[0];
        const lat = parts[1];
        const ghana = wgs84ToGhanaGrid(lat, lon);

        points.push({
          id: `kml_pt_${idx + 1}_${Date.now()}`,
          name,
          lat,
          lon,
          eastingFt: ghana.eastingFt,
          northingFt: ghana.northingFt,
          color: '#a855f7',
          markerStyle: 'pin',
        });
      }
    }

    const lineMatch = pm.match(/<LineString>[\s\S]*?<coordinates>([\s\S]*?)<\/coordinates>[\s\S]*?<\/LineString>/i);
    if (lineMatch) {
      const rawCoords = lineMatch[1].trim().split(/\s+/);
      const coords: [number, number][] = [];
      rawCoords.forEach((pair) => {
        const parts = pair.split(',').map((c) => parseFloat(c.trim()));
        if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
          coords.push([parts[1], parts[0]]);
        }
      });
      if (coords.length >= 2) {
        lines.push({
          id: `kml_line_${idx + 1}_${Date.now()}`,
          name,
          coordinates: coords,
          strokeColor: '#8b5cf6',
          strokeWidth: 3,
        });
      }
    }

    const polyMatch = pm.match(/<Polygon>[\s\S]*?<coordinates>([\s\S]*?)<\/coordinates>[\s\S]*?<\/Polygon>/i);
    if (polyMatch) {
      const rawCoords = polyMatch[1].trim().split(/\s+/);
      const coords: [number, number][] = [];
      rawCoords.forEach((pair) => {
        const parts = pair.split(',').map((c) => parseFloat(c.trim()));
        if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
          coords.push([parts[1], parts[0]]);
        }
      });
      if (coords.length >= 3) {
        lines.push({
          id: `kml_poly_${idx + 1}_${Date.now()}`,
          name,
          coordinates: coords,
          strokeColor: '#ec4899',
          strokeWidth: 3,
          isPolygon: true,
          fillColor: '#ec489933',
        });
      }
    }
  });

  return {
    id: `kml_dataset_${Date.now()}`,
    title: titleName,
    description: `Parsed from KML geospatial data (${points.length} points, ${lines.length} lines/polygons)`,
    sourceFormat: 'kml',
    points,
    lines,
    metadata: {
      figureTitle: titleName,
      crsUsed: 'WGS84 (EPSG:4326)',
    },
    createdAt: new Date().toISOString(),
  };
}

/**
 * Parse GeoJSON into MapDataset
 */
export function parseGeoJSON(geoJsonText: string, titleName: string = 'Imported GeoJSON Layer'): MapDataset {
  const points: MapPoint[] = [];
  const lines: MapLine[] = [];

  const parsed = JSON.parse(geoJsonText);
  const features = parsed.type === 'FeatureCollection' ? parsed.features : parsed.type === 'Feature' ? [parsed] : [];

  features.forEach((feat: any, idx: number) => {
    const props = feat.properties || {};
    const name = props.name || props.title || props.id || `Feature ${idx + 1}`;
    const geom = feat.geometry;
    if (!geom) return;

    if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
      const lon = geom.coordinates[0];
      const lat = geom.coordinates[1];
      const ghana = wgs84ToGhanaGrid(lat, lon);
      points.push({
        id: `geojson_pt_${idx + 1}_${Date.now()}`,
        name,
        lat,
        lon,
        eastingFt: ghana.eastingFt,
        northingFt: ghana.northingFt,
        color: '#06b6d4',
        markerStyle: 'circle',
        details: props,
      });
    } else if (geom.type === 'LineString' && Array.isArray(geom.coordinates)) {
      const coords = geom.coordinates.map((c: number[]) => [c[1], c[0]] as [number, number]);
      lines.push({
        id: `geojson_line_${idx + 1}_${Date.now()}`,
        name,
        coordinates: coords,
        strokeColor: props.stroke || '#0284c7',
        strokeWidth: props['stroke-width'] || 3,
      });
    } else if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
      const ring = geom.coordinates[0];
      if (Array.isArray(ring)) {
        const coords = ring.map((c: number[]) => [c[1], c[0]] as [number, number]);
        lines.push({
          id: `geojson_poly_${idx + 1}_${Date.now()}`,
          name,
          coordinates: coords,
          strokeColor: props.stroke || '#ec4899',
          strokeWidth: props['stroke-width'] || 3,
          isPolygon: true,
          fillColor: props.fill || '#ec489933',
        });
      }
    }
  });

  return {
    id: `geojson_dataset_${Date.now()}`,
    title: titleName,
    description: `Parsed from GeoJSON FeatureCollection (${points.length} points, ${lines.length} lines/polygons)`,
    sourceFormat: 'geojson',
    points,
    lines,
    metadata: {
      figureTitle: titleName,
      crsUsed: 'WGS84 (EPSG:4326)',
    },
    createdAt: new Date().toISOString(),
  };
}
