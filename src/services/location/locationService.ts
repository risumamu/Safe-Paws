/**
 * SafePaws AI — High-Precision Location & Reverse Geocoding Service
 * Provides rock-solid GPS acquisition and multi-tier reverse geocoding to resolve
 * human-readable street addresses (Road, Area, City, State, PIN) rather than raw coordinates.
 */

import * as Location from 'expo-location';

export interface LiveLocationResult {
  latitude: number;
  longitude: number;
  address: string;          // Full human-readable street address
  shortAddress: string;     // Compact street/neighborhood + city
  area?: string;            // Locality / Suburb / Neighborhood
  city?: string;            // City or Town
  state?: string;           // State or Province
  pincode?: string;         // Postal / Zip code
  accuracy?: number | null; // Accuracy in meters
  source: 'osm' | 'native' | 'bigdatacloud' | 'fallback';
}

const DEFAULT_COORDS = {
  latitude: 13.0827,
  longitude: 80.2707,
};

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
    // Skip if it looks like raw coordinates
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
 * Resolves (lat, lon) into a clean, human-readable street address.
 */
export async function reverseGeocodeLocation(
  latitude: number,
  longitude: number
): Promise<LiveLocationResult> {
  // Validate coordinates
  if (isNaN(latitude) || isNaN(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return {
      latitude: DEFAULT_COORDS.latitude,
      longitude: DEFAULT_COORDS.longitude,
      address: 'Anna Nagar, Chennai, Tamil Nadu',
      shortAddress: 'Anna Nagar, Chennai',
      area: 'Anna Nagar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      source: 'fallback',
    };
  }

  // -------------------------------------------------------------
  // Tier 1: OpenStreetMap Nominatim API (Most accurate street detail)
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
        const pincode = (addr.postcode || '').trim();

        // Assemble clean street address parts without duplicates
        const parts = cleanAndDedupe([
          landmark !== road ? landmark : undefined,
          road,
          neighborhood,
          city,
          state ? `${state}${pincode ? ' ' + pincode : ''}` : pincode,
        ]);

        if (parts.length > 0) {
          const fullAddress = parts.join(', ');
          const shortAddress = cleanAndDedupe([road || landmark, neighborhood || city]).join(', ') || fullAddress;

          return {
            latitude,
            longitude,
            address: fullAddress,
            shortAddress,
            area: neighborhood || road,
            city,
            state,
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
      const postalCode = (item.postalCode || '').trim();

      const parts = cleanAndDedupe([
        name !== street ? name : undefined,
        street,
        district,
        city,
        region ? `${region}${postalCode ? ' ' + postalCode : ''}` : postalCode,
      ]);

      if (parts.length > 0) {
        const fullAddress = parts.join(', ');
        const shortAddress = cleanAndDedupe([street || name, district || city]).join(', ') || fullAddress;

        return {
          latitude,
          longitude,
          address: fullAddress,
          shortAddress,
          area: district || street,
          city,
          state: region,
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
          shortAddress: locality ? `${locality}, ${state}` : fullAddress,
          area: locality,
          city: locality,
          state,
          source: 'bigdatacloud',
        };
      }
    }
  } catch (bdcErr) {
    console.warn('SafePaws BigDataCloud reverse geocode attempt failed:', bdcErr);
  }

  // -------------------------------------------------------------
  // Tier 4: Graceful Human-Readable Fallback (Never raw numbers)
  // -------------------------------------------------------------
  const fallbackAddress = `Live GPS Incident Zone (${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E)`;
  return {
    latitude,
    longitude,
    address: fallbackAddress,
    shortAddress: `GPS Zone (${latitude.toFixed(3)}°, ${longitude.toFixed(3)}°)`,
    source: 'fallback',
  };
}

/**
 * Requests device GPS permissions and captures current live position,
 * automatically reverse-geocoding into a full street address.
 */
export async function getCurrentLiveLocation(): Promise<LiveLocationResult> {
  // Check permission
  const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Location.requestForegroundPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    throw new Error('LOCATION_PERMISSION_DENIED');
  }

  // Acquire live position with balanced accuracy and 8s timeout race
  let position: Location.LocationObject | null = null;
  try {
    const positionPromise = Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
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

  const lat = position?.coords?.latitude ?? DEFAULT_COORDS.latitude;
  const lon = position?.coords?.longitude ?? DEFAULT_COORDS.longitude;
  const accuracy = position?.coords?.accuracy ?? null;

  const geocoded = await reverseGeocodeLocation(lat, lon);
  return {
    ...geocoded,
    accuracy,
  };
}
