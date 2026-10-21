jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getForegroundPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getCurrentPositionAsync: jest.fn().mockResolvedValue({ coords: { latitude: 13.0827, longitude: 80.2707, accuracy: 5 } }),
  getLastKnownPositionAsync: jest.fn().mockResolvedValue({ coords: { latitude: 13.0827, longitude: 80.2707, accuracy: 10 } }),
  reverseGeocodeAsync: jest.fn().mockResolvedValue([{ name: 'Apollo Pharmacy', street: '4th Main Road', city: 'Chennai', region: 'Tamil Nadu', postalCode: '600040' }]),
  Accuracy: { Balanced: 3, Highest: 5 },
}));

import { isRawCoordinates } from '../src/services/location/locationService';

describe('SafePaws AI — Location & Reverse Geocoding Utilities', () => {
  test('isRawCoordinates accurately identifies naked lat/lng strings', () => {
    expect(isRawCoordinates('13.0827, 80.2707')).toBe(true);
    expect(isRawCoordinates('12.9716,77.5946')).toBe(true);
    expect(isRawCoordinates('-33.8688, 151.2093')).toBe(true);
  });

  test('isRawCoordinates rejects human-readable addresses', () => {
    expect(isRawCoordinates('Anna Nagar, Chennai, Tamil Nadu')).toBe(false);
    expect(isRawCoordinates('4th Main Road, Near Bus Shelter')).toBe(false);
    expect(isRawCoordinates('Live GPS Incident Zone (13.0827° N, 80.2707° E)')).toBe(false);
  });

  test('isRawCoordinates handles empty or invalid inputs', () => {
    expect(isRawCoordinates(undefined)).toBe(false);
    expect(isRawCoordinates('')).toBe(false);
    expect(isRawCoordinates('   ')).toBe(false);
  });
});
