import * as AcadTsModule from '@node-projects/acad-ts';
import {
  CadDocument,
  DxfWriter,
  DxfWriterConfiguration,
  DxfClassMap,
  DxfMap,
  ACadVersion,
  CadDictionary,
  CadDictionaryWithDefault,
  AcdbPlaceHolder,
  Layout,
  XYZ,
  XY,
} from '@node-projects/acad-ts';

let acadClassesNormalized = false;

/**
 * Restores canonical constructor `.name` values on `@node-projects/acad-ts` classes
 * and wraps `DxfClassMap.createFromType` / `DxfMap.create` so bundler or cache
 * prefixes (e.g. `_Layout`) never trigger "`_Layout` is not a DXF subclass".
 */
export function ensureAcadClassNamesNormalized(): void {
  if (acadClassesNormalized) return;
  acadClassesNormalized = true;

  for (const [exportName, exportedVal] of Object.entries(AcadTsModule)) {
    if (
      typeof exportedVal === 'function' &&
      exportedVal.prototype &&
      /^[A-Z]/.test(exportName) &&
      exportedVal.name !== exportName
    ) {
      try {
        Object.defineProperty(exportedVal, 'name', {
          value: exportName,
          configurable: true,
        });
      } catch {
        // Ignore non-configurable built-ins
      }
    }
  }

  const origClassMapCreateFromType = DxfClassMap.createFromType.bind(DxfClassMap);
  DxfClassMap.createFromType = function (typeName: string, name?: string) {
    try {
      return origClassMapCreateFromType(typeName, name);
    } catch (err) {
      if (typeof typeName === 'string' && typeName.startsWith('_')) {
        const stripped = typeName.replace(/^_+/, '');
        if (stripped) {
          return origClassMapCreateFromType(stripped, name);
        }
      }
      throw err;
    }
  };

  const origDxfMapCreate = DxfMap.create.bind(DxfMap);
  DxfMap.create = function (type: any, name?: string) {
    if (typeof type === 'string' && type.startsWith('_')) {
      return origDxfMapCreate(type.replace(/^_+/, ''), name);
    }
    if (typeof type === 'function' && typeof type.name === 'string' && type.name.startsWith('_')) {
      const stripped = type.name.replace(/^_+/, '');
      try {
        Object.defineProperty(type, 'name', { value: stripped, configurable: true });
      } catch {
        // Fallback to string lookup
        return origDxfMapCreate(stripped, name);
      }
    }
    return origDxfMapCreate(type, name);
  };
}

export interface CadDrawingExtents {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Ensures the CadDocument has valid AC1015 AutoCAD-required collections, layouts,
 * default PlotStyleName placeholder dictionary, header extents, and DXF CLASSES entries
 * so there are zero null (0) object handles in LAYER/BLOCK_RECORD tables.
 */
export function prepareCadDocumentForAutoCad(
  doc: CadDocument,
  extents?: CadDrawingExtents
): string {
  ensureAcadClassNamesNormalized();
  doc.header.version = ACadVersion.AC1015;
  doc.updateCollections(true, false);

  const extMinX = extents && Number.isFinite(extents.minX) ? extents.minX : 0;
  const extMinY = extents && Number.isFinite(extents.minY) ? extents.minY : 0;
  const extMaxX = extents && Number.isFinite(extents.maxX) ? extents.maxX : 1000;
  const extMaxY = extents && Number.isFinite(extents.maxY) ? extents.maxY : 1000;

  doc.header.modelSpaceExtMin = new XYZ(extMinX, extMinY, 0);
  doc.header.modelSpaceExtMax = new XYZ(extMaxX, extMaxY, 0);
  doc.header.modelSpaceLimitsMin = new XY(extMinX, extMinY);
  doc.header.modelSpaceLimitsMax = new XY(extMaxX, extMaxY);

  // Attach real Model & Paper Space Layout objects inside ACAD_LAYOUT
  // so BLOCK_RECORD 340 pointers never point to null handle 0.
  const layoutDict = doc.rootDictionary?.getEntry(CadDictionary.acadLayout) as CadDictionary | null;
  if (layoutDict) {
    if (doc.modelSpace) {
      const modelLayout =
        doc.modelSpace.layout ??
        (layoutDict.getEntry(Layout.modelLayoutName) as Layout | null) ??
        new Layout(Layout.modelLayoutName);
      modelLayout.tabOrder = 0;
      modelLayout.minExtents = new XYZ(extMinX, extMinY, 0);
      modelLayout.maxExtents = new XYZ(extMaxX, extMaxY, 0);
      modelLayout.minLimits = new XY(extMinX, extMinY);
      modelLayout.maxLimits = new XY(extMaxX, extMaxY);
      modelLayout.associatedBlock = doc.modelSpace;
      layoutDict.tryAdd(modelLayout);
    }

    if (doc.paperSpace) {
      const paperLayout =
        doc.paperSpace.layout ??
        (layoutDict.getEntry(Layout.paperLayoutName) as Layout | null) ??
        new Layout(Layout.paperLayoutName);
      paperLayout.tabOrder = 1;
      paperLayout.associatedBlock = doc.paperSpace;
      layoutDict.tryAdd(paperLayout);
    }
  }

  // Ensure ACAD_PLOTSTYLENAME dictionary with Normal ACDBPLACEHOLDER exists
  // so LAYER 390 handles reference a real object instead of 0.
  let normalPlaceholder: AcdbPlaceHolder | null = null;
  if (doc.rootDictionary) {
    let plotStyleDict = doc.rootDictionary.getEntry(
      CadDictionary.acadPlotStyleName
    ) as CadDictionaryWithDefault | null;
    if (!plotStyleDict) {
      plotStyleDict = new CadDictionaryWithDefault(CadDictionary.acadPlotStyleName);
      doc.rootDictionary.tryAdd(plotStyleDict);
    }
    normalPlaceholder = plotStyleDict.getEntry('Normal') as AcdbPlaceHolder | null;
    if (!normalPlaceholder) {
      normalPlaceholder = new AcdbPlaceHolder('Normal');
      plotStyleDict.add(normalPlaceholder);
    }
    plotStyleDict.defaultEntry = normalPlaceholder;
  }

  // Ensure TextStyles have sensible lastHeight > 0
  if (doc.textStyles) {
    for (const style of doc.textStyles) {
      if (!style.lastHeight || style.lastHeight <= 0) {
        style.lastHeight = 2.5;
      }
    }
  }

  // Register CLASSES for LAYOUT, ACDBDICTIONARYWDFLT, ACDBPLACEHOLDER
  doc.updateDxfClasses(true);

  return normalPlaceholder && normalPlaceholder.handle > 0
    ? normalPlaceholder.handle.toString(16).toUpperCase()
    : '0';
}

/**
 * Normalizes DxfWriter's ASCII output for strict AutoCAD AC1015 compatibility:
 *  1. Places `$ACADVER` (`AC1015`) as the very first variable in `HEADER`.
 *  2. Removes `330` (`0`) from symbol `TABLE` heads (`AcDbSymbolTable` container),
 *     preventing AutoCAD's "Incorrect group 330 in table head" error while preserving
 *     all record/entity/object `330` owner handles.
 *  3. Replaces null `LAYER` plotstyle handles (`390 / 0`) with the real `ACDBPLACEHOLDER` handle.
 *  4. Strips any remaining null `340 / 0` layout pointers in `BLOCK_RECORD`.
 */
export function normalizeDxfForAutoCad(
  rawDxf: string,
  placeholderHandleHex: string
): string {
  const rawLines = rawDxf.split(/\r?\n/);
  // Remove trailing empty line created by final newline before processing pairs
  while (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') {
    rawLines.pop();
  }

  const pairs: Array<[string, string]> = [];
  for (let i = 0; i + 1 < rawLines.length; i += 2) {
    pairs.push([rawLines[i], rawLines[i + 1]]);
  }

  const outPairs: Array<[string, string]> = [];
  let currentSection = '';
  let inHeader = false;
  let headerPairs: Array<[string, string]> = [];
  let inTableHead = false;
  let inLayerRecord = false;
  let inBlockRecord = false;

  const flushHeader = () => {
    const acadVerPairs: Array<[string, string]> = [];
    const otherHeaderPairs: Array<[string, string]> = [];
    let i = 0;
    while (i < headerPairs.length) {
      const [codeStr, valStr] = headerPairs[i];
      if (codeStr.trim() === '9' && valStr.trim() === '$ACADVER') {
        acadVerPairs.push(headerPairs[i]);
        i++;
        while (i < headerPairs.length && headerPairs[i][0].trim() !== '9') {
          acadVerPairs.push(headerPairs[i]);
          i++;
        }
      } else {
        otherHeaderPairs.push(headerPairs[i]);
        i++;
      }
    }

    if (acadVerPairs.length === 0) {
      acadVerPairs.push(['  9', '$ACADVER'], ['  1', 'AC1015']);
    }

    outPairs.push(...acadVerPairs, ...otherHeaderPairs);
    headerPairs = [];
  };

  for (let idx = 0; idx < pairs.length; idx++) {
    const [rawCode, rawVal] = pairs[idx];
    const code = rawCode.trim();
    const val = rawVal.trim();

    if (code === '0' && val === 'SECTION') {
      const next = pairs[idx + 1];
      currentSection = next && next[0].trim() === '2' ? next[1].trim() : '';
      inHeader = currentSection === 'HEADER';
      inTableHead = false;
      inLayerRecord = false;
      inBlockRecord = false;
      outPairs.push([rawCode, rawVal]);
      if (next) {
        outPairs.push(next);
        idx++;
      }
      continue;
    }

    if (code === '0' && val === 'ENDSEC') {
      if (inHeader) {
        flushHeader();
        inHeader = false;
      }
      inTableHead = false;
      inLayerRecord = false;
      inBlockRecord = false;
      currentSection = '';
      outPairs.push([rawCode, rawVal]);
      continue;
    }

    if (inHeader) {
      headerPairs.push([rawCode, rawVal]);
      continue;
    }

    if (currentSection === 'TABLES') {
      if (code === '0') {
        if (val === 'TABLE') {
          inTableHead = true;
          inLayerRecord = false;
          inBlockRecord = false;
        } else {
          inTableHead = false;
          inLayerRecord = val === 'LAYER';
          inBlockRecord = val === 'BLOCK_RECORD';
        }
        outPairs.push([rawCode, rawVal]);
        continue;
      }

      if (inTableHead && code === '330') {
        // Strip group 330 from TABLE head to avoid AutoCAD "Incorrect group 330 in table head"
        continue;
      }

      if (inLayerRecord && code === '390' && val === '0') {
        if (placeholderHandleHex && placeholderHandleHex !== '0') {
          outPairs.push([rawCode, placeholderHandleHex]);
        }
        // If no placeholder handle exists, omit null 390 / 0 completely
        continue;
      }

      if (inBlockRecord && code === '340' && val === '0') {
        // Omit null layout pointer if ever present
        continue;
      }
    }

    outPairs.push([rawCode, rawVal]);
  }

  const lines: string[] = [];
  for (const [c, v] of outPairs) {
    lines.push(c, v);
  }
  return lines.join('\n') + '\n';
}

/**
 * Serializes a CadDocument into an AutoCAD-verified AC1015 ASCII DXF string.
 */
export function serializeCadDocumentToAutoCadDxf(
  doc: CadDocument,
  extents?: CadDrawingExtents
): string {
  const placeholderHandleHex = prepareCadDocumentForAutoCad(doc, extents);

  const config = new DxfWriterConfiguration();
  for (const varName of ['$EXTMIN', '$EXTMAX', '$LIMMIN', '$LIMMAX']) {
    try {
      config.addHeaderVariable(varName);
    } catch {
      // Ignore if unsupported by header map
    }
  }

  let rawDxf = '';
  DxfWriter.writeToStream(
    {
      write: (chunk: string) => {
        rawDxf += chunk;
      },
    },
    doc,
    false,
    config
  );

  return normalizeDxfForAutoCad(rawDxf, placeholderHandleHex);
}
