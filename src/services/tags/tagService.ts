import { Platform } from 'react-native';
import QRCode from 'qrcode';
import { readBarcodes } from 'zxing-wasm';
import { Dog, TagLookupResult, UserProfile, UserRole, TagHistoryItem } from '../../types';
import { getAllDogs, getDogById, updateDog } from '../dogs/dogService';
import { logAuditAction } from '../audit/auditService';
import { uriToBase64 } from '../cloud/freeCloudStorage';

export interface ParseQRResult {
  isValid: boolean;
  cleanId: string;
  isUrl: boolean;
  error?: string;
}

/**
 * Validates and extracts a canonical SafePaws Dog ID or Tag ID from raw QR payload.
 * Strictly verifies domains to prevent arbitrary URL injection or navigation attacks.
 */
export function parseEarTagQRCode(raw: string): ParseQRResult {
  if (!raw || typeof raw !== 'string') {
    return { isValid: false, cleanId: '', isUrl: false, error: 'Empty or missing QR code content.' };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { isValid: false, cleanId: '', isUrl: false, error: 'Empty or missing QR code content.' };
  }

  // 1. Detect if payload is a URL
  const isUrl = trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('safepaws://');

  if (isUrl) {
    try {
      // Safe custom-scheme parser
      let hostname = '';
      let pathname = '';
      let searchParams: URLSearchParams | null = null;

      if (trimmed.startsWith('safepaws://')) {
        const withoutScheme = trimmed.replace('safepaws://', '');
        const parts = withoutScheme.split('?');
        const pathPart = parts[0];
        const searchPart = parts[1] || '';
        hostname = 'safepaws.app';
        pathname = '/' + pathPart;
        searchParams = new URLSearchParams(searchPart);
      } else {
        const parsedUrl = new URL(trimmed);
        hostname = parsedUrl.hostname.toLowerCase();
        pathname = parsedUrl.pathname;
        searchParams = parsedUrl.searchParams;
      }

      // Domain whitelist verification
      const isAllowedDomain =
        hostname === 'safepaws.app' ||
        hostname.endsWith('.safepaws.app') ||
        hostname === 'safepaws.org' ||
        hostname.endsWith('.safepaws.org') ||
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname === '10.0.2.2' ||
        hostname.startsWith('192.168.');

      if (!isAllowedDomain) {
        return {
          isValid: false,
          cleanId: '',
          isUrl: true,
          error: `Untrusted QR domain "${hostname}". Only approved SafePaws ear tags are recognized.`,
        };
      }

      // Check query parameter ?tagId=... or ?dogId=...
      const paramId = searchParams?.get('tagId') || searchParams?.get('dogId') || searchParams?.get('id');
      if (paramId) {
        const sub = parseEarTagQRCode(paramId);
        return { ...sub, isUrl: true };
      }

      // Check path /dog/:id or /tag/:id
      const pathSegments = pathname.split('/').filter(Boolean);
      if (pathSegments.length >= 2 && (pathSegments[0] === 'dog' || pathSegments[0] === 'tag')) {
        const sub = parseEarTagQRCode(pathSegments[1]);
        return { ...sub, isUrl: true };
      } else if (pathSegments.length === 1 && pathSegments[0].startsWith('SP')) {
        const sub = parseEarTagQRCode(pathSegments[0]);
        return { ...sub, isUrl: true };
      }

      return {
        isValid: false,
        cleanId: '',
        isUrl: true,
        error: 'Malformed SafePaws URL structure. Missing valid dog or tag identifier.',
      };
    } catch {
      return {
        isValid: false,
        cleanId: '',
        isUrl: true,
        error: 'Unable to parse QR URL format.',
      };
    }
  }

  // 2. Direct Tag ID / Dog ID Validation
  // Check for suspicious script/injection attempts or invalid characters
  if (/[^a-zA-Z0-9\-_]/.test(trimmed)) {
    const isScript = trimmed.includes('<') || trimmed.includes('>') || trimmed.includes(';') || trimmed.includes('"');
    return {
      isValid: false,
      cleanId: '',
      isUrl: false,
      error: isScript ? 'Unsafe characters detected in QR code content.' : 'Invalid characters in Dog ID. Only letters, numbers, hyphens, and underscores are allowed.',
    };
  }

  // Safe alphanumeric identifiers e.g. SP1025, SP-DOG-0001, SP-TAG-1025
  const sanitized = trimmed;

  if (sanitized.length < 2 || sanitized.length > 36) {
    return {
      isValid: false,
      cleanId: '',
      isUrl: false,
      error: 'Invalid Dog ID length (must be between 2 and 36 characters).',
    };
  }

  return {
    isValid: true,
    cleanId: sanitized,
    isUrl: false,
  };
}

/**
 * Searches the database for a dog matching the scanned tag or ID.
 * Returns structured result handling registered, unregistered, and server error scenarios.
 */
export async function lookupDogByTag(
  rawCodeOrId: string,
  currentUserRole: UserRole = 'citizen'
): Promise<TagLookupResult> {
  const parsed = parseEarTagQRCode(rawCodeOrId);

  if (!parsed.isValid) {
    return {
      found: false,
      dog: null,
      tagId: rawCodeOrId,
      status: 'error',
      message: parsed.error || 'Invalid QR code format.',
    };
  }

  const lookupId = parsed.cleanId.toLowerCase();

  try {
    const allDogs = await getAllDogs();

    const normLookup = lookupId.replace(/[^a-z0-9]/g, '');

    const matched = allDogs.find((d) => {
      const matchDogId = d.dogId.toLowerCase() === lookupId;
      const matchTagId = d.tagId && d.tagId.toLowerCase() === lookupId;
      const matchQr = d.qrCode && d.qrCode.toLowerCase() === lookupId;
      if (matchDogId || matchTagId || matchQr) return true;
      if (normLookup.length >= 3) {
        const normDog = d.dogId.toLowerCase().replace(/[^a-z0-9]/g, '');
        const normTag = d.tagId ? d.tagId.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
        const normQ = d.qrCode ? d.qrCode.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
        return normLookup === normDog || normLookup === normTag || normLookup === normQ;
      }
      return false;
    });

    if (!matched) {
      return {
        found: false,
        dog: null,
        tagId: parsed.cleanId,
        status: 'unregistered',
        message: 'This tag is not registered in SafePaws.',
      };
    }

    if (matched.tagStatus === 'deactivated' || matched.tagStatus === 'lost') {
      return {
        found: true,
        dog: matched,
        tagId: parsed.cleanId,
        status: 'deactivated',
        message: `Notice: This ear tag was marked as ${matched.tagStatus.toUpperCase()}. Please check with authorities.`,
      };
    }

    return {
      found: true,
      dog: matched,
      tagId: parsed.cleanId,
      status: 'registered',
      message: 'Dog identified successfully.',
    };
  } catch (err: any) {
    return {
      found: false,
      dog: null,
      tagId: parsed.cleanId,
      status: 'error',
      message: 'Network or database error while querying tag registry. Please tap Retry.',
    };
  }
}

/**
 * Assigns or replaces an approved Ear Tag for a registered dog.
 * Enforces strict Role-Based Access Control and prevents duplicate active tag assignments.
 */
export async function assignEarTag(
  dogId: string,
  newTagId: string,
  actor: UserProfile,
  reason = 'Routine field tag registration'
): Promise<{ success: boolean; dog: Dog; message: string }> {
  // 1. Role-Based Access Control
  const authorizedRoles: UserRole[] = ['admin', 'veterinary', 'ngo'];
  if (!authorizedRoles.includes(actor.role)) {
    throw new Error('Unauthorized. Only Veterinarians, NGOs, and System Administrators can assign or replace ear tags.');
  }

  // 2. Validate Tag ID Format
  const parseResult = parseEarTagQRCode(newTagId);
  if (!parseResult.isValid) {
    throw new Error(`Invalid Tag ID format: ${parseResult.error}`);
  }
  const cleanTagId = parseResult.cleanId;

  const allDogs = await getAllDogs();

  // 3. Duplicate Tag Assignment Prevention
  const existingWithTag = allDogs.find(
    (d) => d.dogId !== dogId && d.tagId?.toLowerCase() === cleanTagId.toLowerCase() && d.tagStatus === 'active'
  );

  if (existingWithTag) {
    throw new Error(
      `Duplicate tag assignment rejected. Tag ID "${cleanTagId}" is already actively assigned to ${existingWithTag.name} (${existingWithTag.dogId}).`
    );
  }

  // 4. Find target dog
  const targetDog = allDogs.find((d) => d.dogId === dogId);
  if (!targetDog) {
    throw new Error(`Target dog with ID "${dogId}" was not found.`);
  }

  const now = new Date().toISOString();
  const currentTag = targetDog.tagId;
  const isReplacement = Boolean(currentTag && currentTag.toLowerCase() !== cleanTagId.toLowerCase());

  // 5. Construct Tag History
  const historyItem: TagHistoryItem = {
    historyId: `hist-${Date.now()}`,
    tagId: isReplacement ? currentTag! : cleanTagId,
    action: isReplacement ? 'replaced' : 'assigned',
    timestamp: now,
    actorId: actor.uid,
    actorName: actor.name,
    actorRole: actor.role,
    reason: isReplacement ? `Replaced with tag ${cleanTagId}. Reason: ${reason}` : reason,
  };

  const updatedHistory = [historyItem, ...(targetDog.tagHistory || [])];

  const updates: Partial<Dog> = {
    tagId: cleanTagId,
    tagStatus: 'active',
    tagAssignedAt: now,
    tagAssignedBy: actor.uid,
    qrCode: cleanTagId,
    tagHistory: updatedHistory,
    updatedAt: now,
  };

  // 6. Update Dog Record
  await updateDog(dogId, updates);

  // 7. Log to Audit Trail
  await logAuditAction(
    actor.uid,
    actor.name,
    actor.role,
    isReplacement ? 'TAG_REPLACED' : 'TAG_ASSIGNED',
    dogId,
    'dog',
    isReplacement
      ? `Replaced ear tag "${currentTag}" with new tag "${cleanTagId}". Reason: ${reason}`
      : `Assigned new official ear tag "${cleanTagId}". Reason: ${reason}`
  );

  return {
    success: true,
    dog: { ...targetDog, ...updates },
    message: isReplacement
      ? `Tag replaced successfully with "${cleanTagId}". Previous tag logged in audit trail.`
      : `Tag "${cleanTagId}" assigned successfully to ${targetDog.name}.`,
  };
}

/**
 * Updates a dog's location observation record without overwriting historical provenance.
 */
export async function updateDogLocationFromScan(
  dogId: string,
  latitude: number,
  longitude: number,
  address: string,
  actor: UserProfile
): Promise<void> {
  const now = new Date().toISOString();

  await updateDog(dogId, {
    latitude,
    longitude,
    address,
    lastLocationUpdatedAt: now,
    updatedAt: now,
  });

  await logAuditAction(
    actor.uid,
    actor.name,
    actor.role,
    'DOG_LOCATION_UPDATED',
    dogId,
    'dog',
    `Location updated to: "${address}" (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`
  );
}

/**
 * Decodes a QR code from a user-uploaded image using ZXing.
 */
export async function decodeQRCodeFromImage(imageUri: string): Promise<string> {
  if (!imageUri) {
    throw new Error('No image provided.');
  }

  try {
    let arrayBuffer: ArrayBuffer;

    if (imageUri.startsWith('data:image')) {
      const base64Clean = await uriToBase64(imageUri);
      const binaryString = atob(base64Clean);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      arrayBuffer = bytes.buffer;
    } else {
      const res = await fetch(imageUri);
      const blob = await res.blob();
      arrayBuffer = await blob.arrayBuffer();
    }

    const results = await readBarcodes(arrayBuffer, {
      formats: ['QRCode'],
      tryHarder: true,
    });

    if (results && results.length > 0 && results[0].text) {
      return results[0].text;
    }

    throw new Error('No readable QR code found in the uploaded image.');
  } catch (err: any) {
    if (err.message?.includes('No readable QR code')) {
      throw err;
    }
    throw new Error(`Unable to read QR code: ${err.message || 'Image processing error'}`);
  }
}

/**
 * Generates a high-contrast printable QR code Data URL (PNG base64).
 */
export async function generateEarTagQRDataUrl(tagOrDogId: string): Promise<string> {
  try {
    // Encodes the canonical SafePaws identification link
    const payload = tagOrDogId.startsWith('http') ? tagOrDogId : tagOrDogId;
    return await QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'H',
      margin: 1,
      scale: 10,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });
  } catch (e: any) {
    throw new Error(`Failed to generate QR Code: ${e.message}`);
  }
}
