/**
 * SafePaws AI — Cloud Firestore Data Sanitizer
 * Recursively scrubs all `undefined` values from objects, converting them to `null`
 * or removing them, ensuring Firebase setDoc / updateDoc operations never fail.
 */

export function sanitizeForFirestore<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return null as unknown as T;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }

  if (typeof obj === 'object') {
    // Retain Date or special objects if needed
    if (obj instanceof Date) {
      return obj.toISOString() as unknown as T;
    }

    const cleaned: Record<string, any> = {};
    for (const [key, val] of Object.entries(obj)) {
      if (val === undefined) {
        cleaned[key] = null;
      } else if (typeof val === 'object' && val !== null) {
        cleaned[key] = sanitizeForFirestore(val);
      } else {
        cleaned[key] = val;
      }
    }
    return cleaned as T;
  }

  return obj;
}
