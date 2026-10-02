export interface GeoSearchResult {
  placeId: number | string;
  displayName: string;
  name: string;
  lat: number;
  lon: number;
  type: string;
  importance?: number;
  boundingBox?: [number, number, number, number]; // [south, north, west, east]
}

/**
 * Predefined Ghana towns and hubs for instant access and offline fallback
 */
export const GHANA_TOWNS = [
  { name: 'Accra', lat: 5.6037, lon: -0.1870, region: 'Greater Accra' },
  { name: 'Tema', lat: 5.6698, lon: -0.0166, region: 'Greater Accra' },
  { name: 'Dawhenya', lat: 5.7833, lon: 0.0500, region: 'Greater Accra' },
  { name: 'Dodowa', lat: 5.8833, lon: -0.0833, region: 'Greater Accra' },
  { name: 'Mankessim', lat: 5.2667, lon: -1.0167, region: 'Central Region' },
  { name: 'Mankesim', lat: 5.2667, lon: -1.0167, region: 'Central Region' },
  { name: 'Prampram', lat: 5.7117, lon: 0.1231, region: 'Greater Accra' },
  { name: 'Oyibi', lat: 5.7600, lon: -0.1300, region: 'Greater Accra' },
  { name: 'Adenta', lat: 5.7167, lon: -0.1667, region: 'Greater Accra' },
  { name: 'Madina', lat: 5.6667, lon: -0.1667, region: 'Greater Accra' },
  { name: 'Kasoa', lat: 5.5345, lon: -0.4244, region: 'Central Region' },
  { name: 'Aburi', lat: 5.8478, lon: -0.1744, region: 'Eastern Region' },
  { name: 'Nsawam', lat: 5.8089, lon: -0.3503, region: 'Eastern Region' },
  { name: 'Koforidua', lat: 6.0940, lon: -0.2541, region: 'Eastern Region' },
  { name: 'Kumasi', lat: 6.6885, lon: -1.6244, region: 'Ashanti Region' },
  { name: 'Obuasi', lat: 6.2022, lon: -1.6822, region: 'Ashanti Region' },
  { name: 'Takoradi', lat: 4.8984, lon: -1.7603, region: 'Western Region' },
  { name: 'Tarkwa', lat: 5.3023, lon: -1.9967, region: 'Western Region' },
  { name: 'Cape Coast', lat: 5.1053, lon: -1.2466, region: 'Central Region' },
  { name: 'Winneba', lat: 5.3511, lon: -0.6231, region: 'Central Region' },
  { name: 'Sunyani', lat: 7.3392, lon: -2.3265, region: 'Bono Region' },
  { name: 'Techiman', lat: 7.5833, lon: -1.9333, region: 'Bono East' },
  { name: 'Ho', lat: 6.6114, lon: 0.4708, region: 'Volta Region' },
  { name: 'Tamale', lat: 9.4008, lon: -0.8393, region: 'Northern Region' },
  { name: 'Bolgatanga', lat: 10.7856, lon: -0.8514, region: 'Upper East' },
  { name: 'Wa', lat: 10.0601, lon: -2.5099, region: 'Upper West' },
];

/**
 * Filter local Ghana towns for immediate matches
 */
export function getLocalGhanaTownMatches(query: string): GeoSearchResult[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  const matched = GHANA_TOWNS.filter((t) => t.name.toLowerCase().includes(q) || t.region.toLowerCase().includes(q));

  return matched.slice(0, 5).map((t, idx) => ({
    placeId: `local_${t.name.toLowerCase()}_${idx}`,
    displayName: `${t.name}, ${t.region}, Ghana`,
    name: t.name,
    lat: t.lat,
    lon: t.lon,
    type: 'town',
    importance: 0.9,
    boundingBox: [t.lat - 0.05, t.lat + 0.05, t.lon - 0.05, t.lon + 0.05],
  }));
}

/**
 * Search for a place using Nominatim (OpenStreetMap)
 * Free geocoding service - no API key required
 */
export async function searchPlace(query: string): Promise<GeoSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) {
    return [];
  }

  // Pre-fetch local matches
  const localMatches = getLocalGhanaTownMatches(trimmed);

  try {
    const params = new URLSearchParams({
      q: trimmed,
      format: 'json',
      addressdetails: '1',
      limit: '8',
      countrycodes: 'gh', // Bias strictly to Ghana
      'accept-language': 'en',
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200);

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?${params.toString()}`,
      {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'MapForge-Cadastral-Studio/3.1.9 (Ghana Survey GIS)',
        },
      }
    );
    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(`Nominatim search returned ${response.status}. Using local lookup.`);
      return localMatches;
    }

    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      return localMatches;
    }

    const remoteResults: GeoSearchResult[] = data.map((item: any) => ({
      placeId: item.place_id,
      displayName: item.display_name,
      name: item.name || (item.display_name ? item.display_name.split(',')[0] : trimmed),
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
      type: item.type || 'place',
      importance: parseFloat(item.importance) || 0.5,
      boundingBox: item.boundingbox
        ? [
            parseFloat(item.boundingbox[0]),
            parseFloat(item.boundingbox[1]),
            parseFloat(item.boundingbox[2]),
            parseFloat(item.boundingbox[3]),
          ]
        : undefined,
    }));

    // Combine remote results with any unique local matches
    const combined = [...remoteResults];
    for (const loc of localMatches) {
      const alreadyPresent = combined.some(
        (r) => r.name.toLowerCase() === loc.name.toLowerCase() ||
               Math.hypot(r.lat - loc.lat, r.lon - loc.lon) < 0.04
      );
      if (!alreadyPresent) {
        combined.push(loc);
      }
    }

    return combined.slice(0, 8);
  } catch (error) {
    console.warn('Geo search network fetch error, falling back to local town matches:', error);
    return localMatches;
  }
}

/**
 * Debounce helper to prevent excessive API calls
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}
