import { BreedClassificationType, BreedPredictionItem } from '../types';
import { formatConfidencePct } from './formatters';

export const MAX_IMAGE_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];
export const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

export interface ImageFileValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates file format (JPG, JPEG, PNG, WEBP) and size (<= 10 MB) for drag & drop and file picker uploads.
 */
export function validateDogImageFile(file: {
  name?: string;
  type?: string;
  size?: number;
}): ImageFileValidationResult {
  if (!file) {
    return { valid: false, error: 'No image file selected. Please choose a JPG, JPEG, PNG, or WEBP photo.' };
  }

  const mime = (file.type || '').toLowerCase().trim();
  const name = (file.name || '').toLowerCase().trim();
  const hasValidMime = mime ? ALLOWED_IMAGE_MIME_TYPES.includes(mime) : false;
  const hasValidExt = name ? ALLOWED_IMAGE_EXTENSIONS.some((ext) => name.endsWith(ext)) : false;

  if (!hasValidMime && !hasValidExt) {
    return {
      valid: false,
      error: `Unsupported file format${name ? ` (${name})` : ''}. Please upload a JPG, JPEG, PNG, or WEBP image.`,
    };
  }

  if (typeof file.size === 'number' && file.size <= 0) {
    return {
      valid: false,
      error: 'The selected image file appears to be empty or corrupted.',
    };
  }

  if (typeof file.size === 'number' && file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `Image file is too large (${sizeMb} MB). Maximum allowed size is 10 MB.`,
    };
  }

  return { valid: true };
}

/**
 * Filters raw model breed predictions dynamically to 1–3 meaningful entries (or [] when uncertain).
 * - Never forces 3 predictions.
 * - Never generates random scores or artificially normalizes scores to total 100%.
 * - High confidence dominant breed (>= 80% and dominant over runner-up) -> 1 prediction.
 * - Moderate confidence / plausible runner-up(s) >= 10% -> 2 or 3 predictions.
 * - Insufficient confidence (< 15% top score or breedType === 'unknown') -> [].
 */
export function filterDynamicBreedPredictions(
  rawPredictions?: Array<{ breed?: string; confidence?: number }>,
  breedType?: BreedClassificationType
): BreedPredictionItem[] {
  if (breedType === 'unknown' || !Array.isArray(rawPredictions) || rawPredictions.length === 0) {
    return [];
  }

  // Detect whether the model returned percentages (0–100) vs unit probabilities (0–1)
  // Prevents a legitimate "1%" entry alongside "96%" from being misinterpreted as "100%"!
  const isPercentageScale = rawPredictions.some(
    (item) => item && typeof item.confidence === 'number' && !isNaN(item.confidence) && item.confidence > 1
  );

  const deduped = new Map<string, BreedPredictionItem>();
  for (const item of rawPredictions) {
    if (!item || typeof item.breed !== 'string') continue;
    const cleanBreed = item.breed.trim();
    if (!cleanBreed || typeof item.confidence !== 'number' || isNaN(item.confidence) || item.confidence <= 0) {
      continue;
    }
    const pct = isPercentageScale
      ? Math.min(99, Math.max(1, Math.round(item.confidence)))
      : formatConfidencePct(item.confidence, 0);
    if (pct <= 0) continue;
    const key = cleanBreed.toLowerCase();
    const existing = deduped.get(key);
    if (!existing || pct > existing.confidence) {
      deduped.set(key, { breed: cleanBreed, confidence: pct });
    }
  }

  const sorted = Array.from(deduped.values()).sort((a, b) => b.confidence - a.confidence);
  if (sorted.length === 0) {
    return [];
  }

  const top1 = sorted[0];
  const top2 = sorted[1];

  // Insufficient confidence to display reliable breed predictions
  if (top1.confidence < 15) {
    return [];
  }

  // Clearly dominant high-confidence purebred -> show only 1 prediction
  if (top1.confidence >= 80 && (!top2 || top2.confidence < 12 || top1.confidence >= top2.confidence * 2.5)) {
    return [top1];
  }

  // Otherwise show only plausible breeds with meaningful score (>= 10%), minimum 1, maximum 3
  const meaningful = sorted.filter((bp, idx) => idx === 0 || bp.confidence >= 10).slice(0, 3);
  return meaningful;
}

/**
 * Returns a clean dynamic heading matching the actual number of displayed predictions.
 */
export function getBreedPredictionsHeading(count: number): string {
  if (count <= 1) return 'Breed Prediction';
  return `Breed Predictions (Top ${Math.min(3, count)})`;
}
