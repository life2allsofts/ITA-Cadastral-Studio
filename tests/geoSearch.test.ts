import { describe, it, expect } from 'vitest';
import { GHANA_TOWNS, searchPlace } from '../src/utils/geoSearch';

describe('Ghana Geo Search Utility (v3.1.8)', () => {
  it('contains essential Ghanaian surveying hubs with valid coordinates', () => {
    expect(GHANA_TOWNS.length).toBeGreaterThanOrEqual(10);

    const requiredTowns = ['Tema', 'Mankessim', 'Dawhenya', 'Dodowa', 'Accra', 'Kumasi'];
    for (const name of requiredTowns) {
      const town = GHANA_TOWNS.find((t) => t.name.toLowerCase() === name.toLowerCase());
      expect(town).toBeDefined();
      expect(town!.lat).toBeGreaterThan(4.5);
      expect(town!.lat).toBeLessThan(11.5);
      expect(town!.lon).toBeGreaterThan(-3.5);
      expect(town!.lon).toBeLessThan(1.5);
    }
  });

  it('correctly returns offline pre-indexed town results', async () => {
    const results = await searchPlace('Tema');
    expect(results.length).toBeGreaterThan(0);
    const match = results.find((r) => r.name.toLowerCase().includes('tema'));
    expect(match).toBeDefined();
    expect(match?.lat).toBeGreaterThan(5.5);
    expect(match?.lat).toBeLessThan(5.8);
  });

  it('handles query trimming and case-insensitive matching', async () => {
    const results = await searchPlace('  manKESSim  ');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name.toLowerCase()).toContain('mankessim');
  });
});
