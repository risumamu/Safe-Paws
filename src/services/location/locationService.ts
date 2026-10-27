/**
 * SafePaws AI — High-Precision Worldwide Location & Geocoding Service
 * Provides rock-solid GPS acquisition, worldwide address search, and multi-tier
 * reverse geocoding to resolve global locations without hardcoded regional boundaries.
 */

import * as Location from 'expo-location';
import { Platform } from 'react-native';

export interface LiveLocationResult {
  latitude: number;
  longitude: number;
  address: string;          // Full human-readable street address
  shortAddress: string;     // Compact street/neighborhood + city
  area?: string;            // Locality / Suburb / Neighborhood
  city?: string;            // City or Town
  state?: string;           // State or Province
  country?: string;         // Country
  pincode?: string;         // Postal / Zip code
  accuracy?: number | null; // Accuracy in meters
  source: 'osm' | 'native' | 'bigdatacloud' | 'fallback';
}

export interface WorldwideLocationSearchResult {
  displayName: string;
  shortName: string;
  latitude: number;
  longitude: number;
  city?: string;
  country?: string;
}

/**
 * Built-in Worldwide Major Metros Catalog for offline & instant fallback search
 */
const WORLDWIDE_CITIES_CATALOG = [
  { name: 'New York', country: 'United States', displayName: 'New York, NY, United States', latitude: 40.7128, longitude: -74.0060 },
  { name: 'London', country: 'United Kingdom', displayName: 'London, Greater London, United Kingdom', latitude: 51.5074, longitude: -0.1278 },
  { name: 'Tokyo', country: 'Japan', displayName: 'Tokyo, Kanto, Japan', latitude: 35.6762, longitude: 139.6503 },
  { name: 'Paris', country: 'France', displayName: 'Paris, Île-de-France, France', latitude: 48.8566, longitude: 2.3522 },
  { name: 'Berlin', country: 'Germany', displayName: 'Berlin, Germany', latitude: 52.5200, longitude: 13.4050 },
  { name: 'Toronto', country: 'Canada', displayName: 'Toronto, Ontario, Canada', latitude: 43.6532, longitude: -79.3832 },
  { name: 'Sydney', country: 'Australia', displayName: 'Sydney, New South Wales, Australia', latitude: -33.8688, longitude: 151.2093 },
  { name: 'Melbourne', country: 'Australia', displayName: 'Melbourne, Victoria, Australia', latitude: -37.8136, longitude: 144.9631 },
  { name: 'Singapore', country: 'Singapore', displayName: 'Singapore, Central Region, Singapore', latitude: 1.3521, longitude: 103.8198 },
  { name: 'Dubai', country: 'United Arab Emirates', displayName: 'Dubai, United Arab Emirates', latitude: 25.2048, longitude: 55.2708 },
  { name: 'Cape Town', country: 'South Africa', displayName: 'Cape Town, Western Cape, South Africa', latitude: -33.9249, longitude: 18.4241 },
  { name: 'Nairobi', country: 'Kenya', displayName: 'Nairobi, Kenya', latitude: -1.2921, longitude: 36.8219 },
  { name: 'Cairo', country: 'Egypt', displayName: 'Cairo, Cairo Governorate, Egypt', latitude: 30.0444, longitude: 31.2357 },
  { name: 'São Paulo', country: 'Brazil', displayName: 'São Paulo, State of São Paulo, Brazil', latitude: -23.5505, longitude: -46.6333 },
  { name: 'Buenos Aires', country: 'Argentina', displayName: 'Buenos Aires, Argentina', latitude: -34.6037, longitude: -58.3816 },
  { name: 'Mexico City', country: 'Mexico', displayName: 'Mexico City, Mexico', latitude: 19.4326, longitude: -99.1332 },
  { name: 'Madrid', country: 'Spain', displayName: 'Madrid, Community of Madrid, Spain', latitude: 40.4168, longitude: -3.7038 },
  { name: 'Rome', country: 'Italy', displayName: 'Rome, Lazio, Italy', latitude: 41.9028, longitude: 12.4964 },
  { name: 'Amsterdam', country: 'Netherlands', displayName: 'Amsterdam, North Holland, Netherlands', latitude: 52.3676, longitude: 4.9041 },
  { name: 'Seoul', country: 'South Korea', displayName: 'Seoul, South Korea', latitude: 37.5665, longitude: 126.9780 },
  { name: 'Mumbai', country: 'India', displayName: 'Mumbai, Maharashtra, India', latitude: 19.0760, longitude: 72.8777 },
  { name: 'Delhi', country: 'India', displayName: 'New Delhi, Delhi, India', latitude: 28.6139, longitude: 77.2090 },
  { name: 'Bengaluru', country: 'India', displayName: 'Bengaluru, Karnataka, India', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Chennai', country: 'India', displayName: 'Chennai, Tamil Nadu, India', latitude: 13.0827, longitude: 80.2707 },
  { name: 'Kolkata', country: 'India', displayName: 'Kolkata, West Bengal, India', latitude: 22.5726, longitude: 88.3639 },
  { name: 'Bangkok', country: 'Thailand', displayName: 'Bangkok, Thailand', latitude: 13.7563, longitude: 100.5018 },
  { name: 'Istanbul', country: 'Turkey', displayName: 'Istanbul, Turkey', latitude: 41.0082, longitude: 28.9784 },
  { name: 'San Francisco', country: 'United States', displayName: 'San Francisco, CA, United States', latitude: 37.7749, longitude: -122.4194 },
];

/**
 * Checks if a string looks like raw numerical coordinates (e.g. "13.0827, 80.2707")
 */
export function isRawCoordinates(str?: string): boolean {
  if (!str) return false;
  const trimmed = str.trim();
  return /^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(trimmed);
}

/**
 * Helper to deduplicate array of address strings while preserving order
 */
function cleanAndDedupe(parts: (string | undefined | null)[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  for (const part of parts) {
    if (!part) continue;
    const clean = part.trim();
    if (!clean) continue;
    if (isRawCoordinates(clean)) continue;

    const lower = clean.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(clean);
    }
  }

  return result;
}

/**
 * Multi-Tier Reverse Geocoding Engine
 * Resolves (lat, lon) into a clean, human-readable street address anywhere worldwide.
 */
export async function reverseGeocodeLocation(
  latitude: number,
  longitude: number
): Promise<LiveLocationResult> {
  // Validate coordinates
  if (isNaN(latitude) || isNaN(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return {
      latitude: 0,
      longitude: 0,
      address: 'Unknown Worldwide Location',
      shortAddress: 'Worldwide',
      source: 'fallback',
    };
  }

  // -------------------------------------------------------------
  // Tier 0: SafePaws AI Backend Geocoding Microservice (Bypasses browser CORS & Rate limits)
  // -------------------------------------------------------------
  try {
    const aiBase = process.env.EXPO_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${aiBase}/api/v1/location/reverse?lat=${latitude}&lon=${longitude}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.address && !data.address.startsWith('Sighting Location (')) {
        const fullAddress = data.address;
        const parts = fullAddress.split(',').map((s: string) => s.trim());
        const shortAddress = parts.slice(0, 3).join(', ');
        return {
          latitude,
          longitude,
          address: fullAddress,
          shortAddress,
          source: 'osm',
        };
      }
    }
  } catch (backendErr) {
    // Continue to next tier
  }

  // -------------------------------------------------------------
  // Tier 1: OpenStreetMap Nominatim API (Worldwide street detail)
  // -------------------------------------------------------------
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const osmUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`;
    const res = await fetch(osmUrl, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'SafePaws-App/1.0 (contact@safepaws.org)',
      },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.address) {
        const addr = data.address;
        const landmark = (addr.amenity || addr.building || addr.shop || addr.office || data.name || '').trim();
        const road = (addr.road || addr.pedestrian || addr.street || addr.residential || '').trim();
        const neighborhood = (addr.neighbourhood || addr.suburb || addr.quarter || addr.subdistrict || '').trim();
        const city = (addr.city || addr.town || addr.municipality || addr.village || addr.county || '').trim();
        const state = (addr.state || '').trim();
        const country = (addr.country || '').trim();
        const pincode = (addr.postcode || '').trim();

        const parts = cleanAndDedupe([
          landmark !== road ? landmark : undefined,
          road,
          neighborhood,
          city,
          state ? `${state}${pincode ? ' ' + pincode : ''}` : pincode,
          country,
        ]);

        if (parts.length > 0) {
          const fullAddress = parts.join(', ');
          const shortAddress = cleanAndDedupe([road || landmark, neighborhood || city, country]).join(', ') || fullAddress;

          return {
            latitude,
            longitude,
            address: fullAddress,
            shortAddress,
            area: neighborhood || road,
            city,
            state,
            country,
            pincode,
            source: 'osm',
          };
        }
      }
    }
  } catch (osmErr) {
    console.warn('SafePaws OSM reverse geocode attempt failed, trying Tier 2:', osmErr);
  }

  // -------------------------------------------------------------
  // Tier 2: Expo Native Device Geocoder (Location.reverseGeocodeAsync)
  // -------------------------------------------------------------
  try {
    const nativeResults = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (nativeResults && nativeResults.length > 0) {
      const item = nativeResults[0];
      const name = (item.name || '').trim();
      const street = (item.street || '').trim();
      const district = (item.district || item.subregion || '').trim();
      const city = (item.city || '').trim();
      const region = (item.region || '').trim();
      const country = (item.country || '').trim();
      const postalCode = (item.postalCode || '').trim();

      const parts = cleanAndDedupe([
        name !== street ? name : undefined,
        street,
        district,
        city,
        region ? `${region}${postalCode ? ' ' + postalCode : ''}` : postalCode,
        country,
      ]);

      if (parts.length > 0) {
        const fullAddress = parts.join(', ');
        const shortAddress = cleanAndDedupe([street || name, district || city, country]).join(', ') || fullAddress;

        return {
          latitude,
          longitude,
          address: fullAddress,
          shortAddress,
          area: district || street,
          city,
          state: region,
          country,
          pincode: postalCode,
          source: 'native',
        };
      }
    }
  } catch (nativeErr) {
    console.warn('SafePaws native reverse geocode attempt failed, trying Tier 3:', nativeErr);
  }

  // -------------------------------------------------------------
  // Tier 3: BigDataCloud Reverse Geocode Client API
  // -------------------------------------------------------------
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
    const res = await fetch(bdcUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const locality = (data.locality || data.city || '').trim();
      const state = (data.principalSubdivision || '').trim();
      const country = (data.countryName || '').trim();

      const parts = cleanAndDedupe([locality, state, country]);
      if (parts.length > 0) {
        const fullAddress = parts.join(', ');
        return {
          latitude,
          longitude,
          address: fullAddress,
          shortAddress: locality ? `${locality}, ${country || state}` : fullAddress,
          area: locality,
          city: locality,
          state,
          country,
          source: 'bigdatacloud',
        };
      }
    }
  } catch (bdcErr) {
    console.warn('SafePaws BigDataCloud reverse geocode attempt failed:', bdcErr);
  }

  // -------------------------------------------------------------
  // Tier 4: Graceful Human-Readable Fallback (Worldwide coordinates)
  // -------------------------------------------------------------
  const latDir = latitude >= 0 ? 'N' : 'S';
  const lonDir = longitude >= 0 ? 'E' : 'W';
  const fallbackAddress = `Sighting Location (${Math.abs(latitude).toFixed(4)}° ${latDir}, ${Math.abs(longitude).toFixed(4)}° ${lonDir})`;
  return {
    latitude,
    longitude,
    address: fallbackAddress,
    shortAddress: `GPS (${Math.abs(latitude).toFixed(3)}° ${latDir}, ${Math.abs(longitude).toFixed(3)}° ${lonDir})`,
    source: 'fallback',
  };
}

/**
 * Searches addresses, cities, towns, landmarks worldwide.
 * Does NOT restrict search bounds to one country or city.
 */
export async function searchWorldwideLocations(query: string): Promise<WorldwideLocationSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) return [];

  // Check if query is raw numeric coordinates
  if (isRawCoordinates(trimmed)) {
    const [latStr, lonStr] = trimmed.split(',').map((s) => s.trim());
    const lat = parseFloat(latStr);
    const lon = parseFloat(lonStr);
    if (!isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return [{
        displayName: `Coordinates (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
        shortName: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
        latitude: lat,
        longitude: lon,
      }];
    }
  }

  // Tier 1: SafePaws AI Backend Geocoding Microservice (Bypasses browser CORS & Rate limits with smart query expansion)
  try {
    const aiBase = process.env.EXPO_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${aiBase}/api/v1/location/search?q=${encodeURIComponent(trimmed)}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.map((item: any) => ({
          displayName: item.displayName || item.display_name,
          shortName: item.shortName || item.name || (item.displayName || '').split(',')[0],
          latitude: parseFloat(item.latitude || item.lat),
          longitude: parseFloat(item.longitude || item.lon),
          city: item.city || '',
          country: item.country || '',
        }));
      }
    }
  } catch (backendErr) {
    // Continue to next tier
  }

  // Tier 2: OpenStreetMap Nominatim Worldwide Forward Search
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const osmUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=jsonv2&addressdetails=1&limit=6`;
    const res = await fetch(osmUrl, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'SafePaws-App/1.0 (contact@safepaws.org)',
      },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.map((item: any) => {
          const addr = item.address || {};
          const city = addr.city || addr.town || addr.municipality || addr.village || addr.county || '';
          const country = addr.country || '';
          return {
            displayName: item.display_name,
            shortName: item.name || city || item.display_name.split(',')[0],
            latitude: parseFloat(item.lat),
            longitude: parseFloat(item.lon),
            city,
            country,
          };
        });
      }
    }
  } catch (err) {
    console.warn('SafePaws OSM worldwide search failed, checking built-in catalog:', err);
  }

  // Tier 2: Built-in global catalog for offline/fallback search
  const queryLower = trimmed.toLowerCase();
  const matched = WORLDWIDE_CITIES_CATALOG.filter(
    (c) =>
      c.name.toLowerCase().includes(queryLower) ||
      c.country.toLowerCase().includes(queryLower) ||
      c.displayName.toLowerCase().includes(queryLower)
  );

  return matched.slice(0, 6).map((c) => ({
    displayName: c.displayName,
    shortName: c.name,
    latitude: c.latitude,
    longitude: c.longitude,
    city: c.name,
    country: c.country,
  }));
}

/**
 * Requests device GPS permissions and captures current live position,
 * automatically reverse-geocoding into a full street address.
 */
export async function getCurrentLiveLocation(): Promise<LiveLocationResult> {
  const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Location.requestForegroundPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    throw new Error('LOCATION_PERMISSION_DENIED');
  }

  let position: Location.LocationObject | null = null;

  // On Web, prefer high-accuracy HTML5 navigator.geolocation to lock onto user's house
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.geolocation) {
    try {
      const webPos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 9000,
          maximumAge: 5000,
        });
      });
      position = {
        coords: {
          latitude: webPos.coords.latitude,
          longitude: webPos.coords.longitude,
          altitude: webPos.coords.altitude,
          accuracy: webPos.coords.accuracy,
          altitudeAccuracy: webPos.coords.altitudeAccuracy,
          heading: webPos.coords.heading,
          speed: webPos.coords.speed,
        },
        timestamp: webPos.timestamp,
      };
    } catch (webGeoErr) {
      console.warn('Web HTML5 high-accuracy geolocation error, falling back to expo-location:', webGeoErr);
    }
  }

  if (!position) {
    try {
      const positionPromise = Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const timeoutPromise = new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error('GPS_TIMEOUT')), 8500)
      );

      position = (await Promise.race([positionPromise, timeoutPromise])) as Location.LocationObject;
    } catch (posErr) {
      console.warn('SafePaws live position timeout or error, checking last known position:', posErr);
      try {
        position = await Location.getLastKnownPositionAsync();
      } catch (lastErr) {
        console.warn('Failed to retrieve last known position:', lastErr);
      }
    }
  }

  if (!position?.coords) {
    throw new Error('GPS_UNAVAILABLE');
  }

  const lat = position.coords.latitude;
  const lon = position.coords.longitude;
  const accuracy = position.coords.accuracy ?? null;

  const geocoded = await reverseGeocodeLocation(lat, lon);
  return {
    ...geocoded,
    accuracy,
  };
}
