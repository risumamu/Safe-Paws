import { calculateDistanceKm, formatDistance } from '../src/utils/distance';

describe('SafePaws AI — Distance & Proximity Calculations', () => {
  test('calculateDistanceKm calculates approximate distance between known coordinates', () => {
    // Anna Nagar (13.0850, 80.2100) to Chennai Central (13.0827, 80.2707) is approx 6.6 km
    const distance = calculateDistanceKm(13.0850, 80.2100, 13.0827, 80.2707);
    expect(distance).toBeGreaterThan(5.5);
    expect(distance).toBeLessThan(7.5);
  });

  test('calculateDistanceKm returns 0 for identical coordinates', () => {
    const distance = calculateDistanceKm(13.0827, 80.2707, 13.0827, 80.2707);
    expect(distance).toBe(0);
  });

  test('formatDistance formats sub-kilometer distances in meters', () => {
    expect(formatDistance(0.45)).toBe('450 m away');
    expect(formatDistance(0.1)).toBe('100 m away');
  });

  test('formatDistance formats kilometer distances with 1 decimal place', () => {
    expect(formatDistance(3.72)).toBe('3.7 km away');
    expect(formatDistance(12.0)).toBe('12.0 km away');
  });

  test('formatDistance handles undefined or null gracefully', () => {
    expect(formatDistance(undefined)).toBe('Nearby');
    expect(formatDistance(NaN)).toBe('Nearby');
  });
});
