import {
  AIAnalysisResult,
  BreedPredictionItem,
  BreedClassificationType,
  ParentBreedPrediction,
  AlternativeBreedCombination,
  EarTagDetectionResult,
  DogGenderDetection,
} from '../../types';
import { AI_DISCLAIMER_TEXT } from './aiTypes';
import { normalizeConfidenceToUnit, formatConfidencePct } from '../../utils/formatters';
import { filterDynamicBreedPredictions } from '../../utils/breedPredictions';
import { getCloudConfig } from '../cloud/cloudConfig';
import { uriToBase64 } from '../cloud/freeCloudStorage';

interface GeminiDogAnalysisResponse {
  dog_detected: boolean;
  breed_type?: 'purebred' | 'mixed_breed' | 'unknown';
  parent_breeds?: Array<{
    breed: string;
    confidence?: number | null;
  }>;
  parent_breeds_unknown?: boolean;
  alternative_combinations?: Array<{
    label: string;
    parent_breeds?: string[];
    confidence?: number | null;
  }>;
  breed_predictions?: Array<{
    breed: string;
    confidence: number;
  }>;
  selected_breed?: string;
  ear_tag?: {
    status: 'found' | 'not_found' | 'unable_to_determine';
    id?: string | null;
    notes?: string;
  };
  gender?: 'male' | 'female' | 'unknown';
  breed?: {
    label: string;
    confidence: number;
    alternative_breeds?: string[];
    notes?: string;
  };
  age_group?: {
    label: 'Puppy' | 'Adolescent' | 'Adult' | 'Senior' | 'Uncertain';
    confidence: number;
  };
  coat_colour?: {
    label: string;
    confidence: number;
  };
  visible_injury?: {
    label: string;
    confidence: number;
    notes?: string;
  };
  image_quality?: {
    lighting?: string;
    clarity?: string;
    score?: number;
  };
  uncertainty_warning?: string | null;
}

const SYSTEM_PROMPT = `You are an expert veterinary AI, canine visual taxonomist, and animal welfare diagnostic engine for SafePaws.
Analyze the provided photograph with clinical precision.

CRITICAL INSTRUCTIONS:
1. BREED TYPE & MIXED-BREED RECOGNITION (GLOBAL TAXONOMY):
   - Evaluate whether the dog appears to be:
     * "purebred" — clearly matches a single recognized purebred, indigenous landrace (e.g., Indian Pariah Dog / Indie, Indian Spitz, Rajapalayam, Mudhol Hound, Kombai, Chippiparai, Kanni, etc.), or rare breed.
     * "mixed_breed" — shows blended traits of 2, 3, or multiple generations of breeds (including local × foreign crosses, e.g., Labrador × German Shepherd, Pomeranian × Spitz, Indie × Labrador). DO NOT force mixed-breed dogs into a purebred category.
     * "unknown" — image is blurry, low-quality, heavily occluded, too dark, or lacks reliable breed cues.
   - If "purebred":
     * Return 1, 2, or up to 3 most probable breeds in "breed_predictions" sorted descending by confidence (0-100).
     * DO NOT force 3 predictions! If one breed is strongly dominant (e.g. >= 80% with no plausible runner-up >= 12%), return ONLY 1 prediction. If two breeds are plausible, return 2. Only return 3 when all three have meaningful visual likelihood (>= 10%).
     * Never invent fake percentages or artificially normalize scores to total 100%.
     * Set "parent_breeds" to [] and "parent_breeds_unknown" to false.
   - If "mixed_breed":
     * Set "selected_breed" to e.g. "Mixed Breed (Labrador Retriever × German Shepherd)" if parents are visually plausible, OR "Mixed Breed – Parent Breeds Unknown" if parents cannot be reliably identified.
     * Return "parent_breeds" with 2 or 3 possible parent breeds and honest individual visual likelihood scores (0-100) only when supported; otherwise return [] and set "parent_breeds_unknown": true.
     * Optionally return up to 2 "alternative_combinations" with label, parent_breeds, and confidence (0-100) if visually plausible.
     * Do NOT claim certainty about parent breeds from a photo alone.
   - If "unknown":
     * Set "selected_breed" to "Breed Uncertain / Unknown Breed".
     * Set "breed_predictions" to [], "parent_breeds" to [], "parent_breeds_unknown" to false.
     * Explain why in "uncertainty_warning".
   - NEVER fabricate random breeds or placeholder percentages.

2. EAR TAG DETECTION (MUNICIPAL / RESCUE ID TAG):
   - Examine both visible ears for plastic or metal ear tags/notches.
   - Return one of these exact statuses: "found", "not_found", or "unable_to_determine".
   - If an ear tag is clearly visible, set status to "found". Only include "id" if text/numbers on the tag are genuinely readable.
   - If neither ear has a tag, set status to "not_found".
   - If ears are occluded, partially hidden, or image is too blurry/unclear, return "unable_to_determine".
   - Never confuse collars, tags on collar, or natural ear contours for ear tags.

3. DOG GENDER DETECTION:
   - Return one of these exact values: "male", "female", or "unknown".
   - Return "male" or "female" ONLY when anatomical visual evidence is clearly visible in the photograph.
   - If gender cannot be determined reliably from this angle/view, return "unknown".
   - NEVER guess gender based on breed, face, size, or fur color.

Return ONLY a valid JSON object strictly matching this schema:
{
  "dog_detected": boolean,
  "breed_type": "purebred" | "mixed_breed" | "unknown",
  "parent_breeds": [
    { "breed": string, "confidence": number | null }
  ],
  "parent_breeds_unknown": boolean,
  "alternative_combinations": [
    { "label": string, "parent_breeds": string[], "confidence": number | null }
  ],
  "breed_predictions": [
    { "breed": string, "confidence": number }
  ],
  "selected_breed": string,
  "ear_tag": {
    "status": "found" | "not_found" | "unable_to_determine",
    "id": string | null,
    "notes": string
  },
  "gender": "male" | "female" | "unknown",
  "breed": {
    "label": string,
    "confidence": number,
    "alternative_breeds": string[],
    "notes": string
  },
  "age_group": {
    "label": "Puppy" | "Adolescent" | "Adult" | "Senior" | "Uncertain",
    "confidence": number
  },
  "coat_colour": {
    "label": string,
    "confidence": number
  },
  "visible_injury": {
    "label": string,
    "confidence": number,
    "notes": string
  },
  "image_quality": {
    "lighting": "good" | "fair" | "poor",
    "clarity": "sharp" | "moderate" | "blurry",
    "score": number
  },
  "uncertainty_warning": string | null
}
Do not include markdown backticks or any introductory text. Return pure JSON only.`;

/**
 * Analyzes a dog photograph using Google Gemini Multimodal Cloud Vision.
 * Provides real-time Top 3 breed predictions, ear tag detection, gender identification,
 * and welfare assessment that runs directly across all platforms over the cloud.
 */
export async function analyzeDogImageWithGemini(
  imageUri: string,
  context?: { description?: string; reportType?: string }
): Promise<AIAnalysisResult> {
  const config = await getCloudConfig();

  if (!config.geminiApiKey || config.geminiApiKey.trim().length === 0) {
    throw new Error('Gemini API Key is not configured. Set EXPO_PUBLIC_GEMINI_API_KEY in .env or configure in Cloud Settings.');
  }

  // 1. Convert image to base64
  const base64Data = await uriToBase64(imageUri);

  // 2. Prepare Gemini Multimodal Request
  const model = config.geminiModel || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.geminiApiKey.trim()}`;

  const userPrompt = context?.description
    ? `Please analyze this street dog photograph. Context/Notes provided by citizen: "${context.description}". Report Category: "${context.reportType || 'General Sighting'}".`
    : 'Please analyze this dog photograph. Return Top 3 breed predictions with confidence percentages, ear tag detection, gender, age group, coat colour, and visible injury screening.';

  const requestBody = {
    contents: [
      {
        parts: [
          { text: `${SYSTEM_PROMPT}\n\n${userPrompt}` },
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  };

  // 3. Execute with timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000); // 18s cloud timeout

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      let parsedErr = errText;
      try {
        const errJson = JSON.parse(errText);
        parsedErr = errJson.error?.message || errText;
      } catch {}
      throw new Error(`Google Gemini Vision API error (${response.status}): ${parsedErr}`);
    }

    const json = await response.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!candidateText) {
      throw new Error('Gemini Cloud Vision returned an empty candidate response.');
    }

    // Clean potential markdown fencing if present
    const cleanJsonText = candidateText.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed: GeminiDogAnalysisResponse = JSON.parse(cleanJsonText);

    const isInjuryPresent =
      parsed.visible_injury?.label !== 'No visible injuries' &&
      parsed.visible_injury?.label !== 'None' &&
      Boolean(parsed.visible_injury?.notes && !parsed.visible_injury.notes.toLowerCase().includes('healthy'));

    // Normalize breed type (purebred | mixed_breed | unknown)
    const rawBreedType = parsed.breed_type;
    let breedType: BreedClassificationType =
      rawBreedType === 'purebred' || rawBreedType === 'mixed_breed' || rawBreedType === 'unknown'
        ? rawBreedType
        : 'unknown';

    // Normalize parent breeds (only real model outputs, never fabricated)
    const parentBreeds: ParentBreedPrediction[] = Array.isArray(parsed.parent_breeds)
      ? parsed.parent_breeds
          .filter((p) => p && typeof p.breed === 'string' && p.breed.trim().length > 0)
          .slice(0, 3)
          .map((p) => ({
            breed: p.breed.trim(),
            confidence:
              typeof p.confidence === 'number' && !isNaN(p.confidence) && p.confidence > 0
                ? formatConfidencePct(p.confidence, 0)
                : undefined,
          }))
      : [];

    const parentBreedsUnknown =
      breedType === 'mixed_breed' && (Boolean(parsed.parent_breeds_unknown) || parentBreeds.length === 0);

    // Normalize alternative mixed-breed combinations
    const alternativeCombinations: AlternativeBreedCombination[] = Array.isArray(parsed.alternative_combinations)
      ? parsed.alternative_combinations
          .filter((c) => c && typeof c.label === 'string' && c.label.trim().length > 0)
          .slice(0, 3)
          .map((c) => ({
            label: c.label.trim(),
            parentBreeds: Array.isArray(c.parent_breeds) ? c.parent_breeds.filter(Boolean) : undefined,
            confidence:
              typeof c.confidence === 'number' && !isNaN(c.confidence) && c.confidence > 0
                ? formatConfidencePct(c.confidence, 0)
                : undefined,
          }))
      : [];

    // Normalize dynamic 1–3 Breed Predictions (sorted descending, min 1 when reliable, max 3; never force 3!)
    const breedPredictions: BreedPredictionItem[] = filterDynamicBreedPredictions(
      parsed.breed_predictions,
      breedType
    );

    // Determine primary label honestly without fabricating fallbacks
    let primaryBreed = parsed.selected_breed?.trim() || parsed.breed?.label?.trim() || '';
    if (!primaryBreed && breedPredictions.length > 0) {
      primaryBreed = breedPredictions[0].breed;
    }

    if (breedType === 'mixed_breed') {
      if (parentBreedsUnknown) {
        primaryBreed = 'Mixed Breed – Parent Breeds Unknown';
      } else if (!primaryBreed || !primaryBreed.toLowerCase().includes('mixed')) {
        primaryBreed = `Mixed Breed (${parentBreeds.map((p) => p.breed).join(' × ')})`;
      }
    } else if (breedType === 'unknown' && !primaryBreed) {
      primaryBreed = 'Breed Uncertain / Unknown Breed';
    } else if (!primaryBreed) {
      breedType = 'unknown';
      primaryBreed = 'Breed Uncertain / Unknown Breed';
    }

    // If model reported a single purebred without explicit breed_type, treat cautiously
    const rawPrimaryConf =
      typeof parsed.breed?.confidence === 'number' && parsed.breed.confidence > 0
        ? normalizeConfidenceToUnit(parsed.breed.confidence, 0)
        : breedPredictions[0]
        ? breedPredictions[0].confidence / 100
        : 0;

    const isLowClarity = parsed.image_quality?.clarity === 'blurry' || (typeof parsed.image_quality?.score === 'number' && parsed.image_quality.score < 0.45);
    if (isLowClarity && rawPrimaryConf < 0.5) {
      breedType = 'unknown';
      primaryBreed = 'Breed Uncertain / Unknown Breed';
    }

    const isUncertainBreed = breedType === 'unknown' || parentBreedsUnknown || rawPrimaryConf < 0.55;

    // Ear tag status
    const earTagStatus: 'found' | 'not_found' | 'unable_to_determine' =
      parsed.ear_tag?.status === 'found' || parsed.ear_tag?.status === 'not_found' || parsed.ear_tag?.status === 'unable_to_determine'
        ? parsed.ear_tag.status
        : 'not_found';

    // Gender
    const gender: DogGenderDetection =
      parsed.gender === 'male' || parsed.gender === 'female' || parsed.gender === 'unknown'
        ? parsed.gender
        : 'unknown';

    return {
      breed: {
        label: primaryBreed,
        confidence: rawPrimaryConf,
        is_uncertain: isUncertainBreed,
        notes: parsed.breed?.notes || (breedType === 'mixed_breed'
          ? (parentBreedsUnknown
            ? 'Mixed-breed appearance detected; parent breeds cannot be reliably determined.'
            : `Possible parent breeds: ${parentBreeds.map((p) => p.confidence ? `${p.breed} (${p.confidence}%)` : p.breed).join(', ')}`)
          : breedType === 'unknown'
          ? 'Insufficient visual evidence to reliably classify breed.'
          : (breedPredictions.length > 0
            ? `Top Predictions: ${breedPredictions.map((b) => `${b.breed} (${b.confidence}%)`).join(', ')}`
            : `Identified via Gemini Cloud Vision: ${primaryBreed}`)),
      },
      age_group: {
        label: parsed.age_group?.label || 'Uncertain',
        confidence: normalizeConfidenceToUnit(parsed.age_group?.confidence, 0),
      },
      coat_colour: {
        label: parsed.coat_colour?.label || 'Other / uncertain',
        confidence: normalizeConfidenceToUnit(parsed.coat_colour?.confidence, 0),
      },
      visible_injury: {
        label: isInjuryPresent ? (parsed.visible_injury?.label || 'Needs manual review') : 'No visible injuries',
        confidence: normalizeConfidenceToUnit(parsed.visible_injury?.confidence, 0),
        notes: parsed.visible_injury?.notes || (isInjuryPresent ? 'Injury observed' : 'No apparent physical trauma'),
      },
      model_version: `gemini-cloud-vision-${model}`,
      needs_review: isInjuryPresent || isUncertainBreed,
      uncertainty_warning: parsed.uncertainty_warning || (breedType === 'unknown' ? 'Breed could not be reliably determined from this image.' : undefined),
      image_quality: {
        is_acceptable: (parsed.image_quality?.score ?? 0.8) >= 0.5 && parsed.image_quality?.clarity !== 'blurry',
        sharpness_score: parsed.image_quality?.clarity === 'sharp' ? 0.9 : parsed.image_quality?.clarity === 'blurry' ? 0.15 : 0.65,
        brightness_score: parsed.image_quality?.lighting === 'good' ? 0.85 : parsed.image_quality?.lighting === 'poor' ? 0.25 : 0.6,
        lighting: parsed.image_quality?.lighting || 'good',
        warnings: parsed.uncertainty_warning ? [parsed.uncertainty_warning] : [],
      },
      dogDetected: parsed.dog_detected ?? true,
      possibleInjury: isInjuryPresent,
      injuryDescription: isInjuryPresent ? parsed.visible_injury?.notes : undefined,
      riskLevel: isInjuryPresent ? 'medium' : 'low',
      confidence: rawPrimaryConf,
      duplicateReportSuspected: false,
      analyzedAt: new Date().toISOString(),
      disclaimer: AI_DISCLAIMER_TEXT,
      isMock: false,

      // Upgraded Module Fields:
      breed_type: breedType,
      parent_breeds: parentBreeds,
      parent_breeds_unknown: parentBreedsUnknown,
      alternative_combinations: alternativeCombinations,
      breed_predictions: breedPredictions,
      selected_breed: primaryBreed,
      ear_tag: {
        status: earTagStatus,
        id: parsed.ear_tag?.id || undefined,
        notes: parsed.ear_tag?.notes,
      },
      gender: gender,
    };
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Gemini Cloud Vision request timed out after 18 seconds.');
    }
    throw error;
  }
}

/**
 * Validates Gemini Cloud API key with a fast, lightweight ping.
 */
export async function testGeminiCloudConnection(apiKey: string): Promise<{
  connected: boolean;
  message: string;
}> {
  if (!apiKey || apiKey.trim().length === 0) {
    return { connected: false, message: 'API key is empty.' };
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash?key=${apiKey.trim()}`;
    const res = await fetch(endpoint, { method: 'GET' });
    if (res.ok) {
      return { connected: true, message: 'Google Gemini Cloud Vision is online and active.' };
    }
    const data = await res.json().catch(() => ({}));
    return {
      connected: false,
      message: data.error?.message || `Gemini API returned status ${res.status}`,
    };
  } catch (e: any) {
    return { connected: false, message: e.message || 'Network error connecting to Gemini API.' };
  }
}


/**
 * Compares two dog photographs using Google Gemini Multimodal Dual-Image Vision.
 * Performs deep clinical and phenotypic comparison between the currently reported dog
 * and the registered ear-tag passport record.
 */
export async function compareDogImagesWithGemini(
  reportedImageUri: string,
  registeredImageUri: string,
  reportedBreed?: string,
  registeredBreed?: string,
  threshold: number = 70.0
): Promise<{
  similarity_score: number;
  is_potential_match: boolean;
  decision: 'potential_match' | 'different_dogs' | 'unable_to_verify';
  threshold: number;
  summary: string;
  breed_match: boolean;
}> {
  const config = await getCloudConfig();
  if (!config.geminiApiKey || config.geminiApiKey.trim().length === 0) {
    throw new Error('Gemini API Key is not configured.');
  }

  const [base64Reported, base64Registered] = await Promise.all([
    uriToBase64(reportedImageUri),
    uriToBase64(registeredImageUri),
  ]);

  const model = config.geminiModel || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.geminiApiKey.trim()}`;

  const prompt = `You are an expert veterinary identity forensic specialist for SafePaws.
Compare these two canine photographs:
- Image 1 is the CURRENTLY REPORTED street dog.
- Image 2 is the OFFICIAL REGISTERED CANINE RECORD under this Ear Tag ID (Registered breed: "${registeredBreed || 'Indie'}"). Reported breed estimate: "${reportedBreed || 'Indie'}".

INSTRUCTIONS:
1. Compare facial features, eye spacing, muzzle shape, coat pigmentation pattern, ear shape/notch, and proportions.
2. Determine an objective visual similarity score as a percentage between 0 and 100.
3. Decision threshold is ${threshold}%.
   - If similarity score >= ${threshold}%, decision must be "potential_match".
   - If similarity score < ${threshold}%, decision must be "different_dogs".
4. If either image is not a dog or cannot be viewed, return "unable_to_verify".

Return ONLY a pure JSON object matching this schema:
{
  "similarity_score": number,
  "is_potential_match": boolean,
  "decision": "potential_match" | "different_dogs" | "unable_to_verify",
  "summary": string,
  "breed_match": boolean
}`;

  const requestBody = {
    contents: [
      {
        parts: [
          { text: prompt },
          { inlineData: { mimeType: 'image/jpeg', data: base64Reported } },
          { inlineData: { mimeType: 'image/jpeg', data: base64Registered } },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Gemini Vision error: ${response.status}`);
    }

    const json = await response.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) throw new Error('Empty response from Gemini.');
    const cleanJson = candidateText.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(cleanJson);

    const score = Math.min(99, Math.max(5, Math.round(parsed.similarity_score || 50)));
    const isMatch = score >= threshold;

    return {
      similarity_score: score,
      is_potential_match: isMatch,
      decision: isMatch ? 'potential_match' : 'different_dogs',
      threshold,
      summary: parsed.summary || (isMatch ? `Potential match detected (${score}% similarity).` : `Different dogs detected (${score}% similarity).`),
      breed_match: Boolean(parsed.breed_match),
    };
  } catch (err: any) {
    clearTimeout(timeoutId);
    throw err;
  }
}
