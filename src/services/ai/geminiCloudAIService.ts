import { AIAnalysisResult } from '../../types';
import { AI_DISCLAIMER_TEXT } from './aiTypes';
import { getCloudConfig } from '../cloud/cloudConfig';
import { uriToBase64 } from '../cloud/freeCloudStorage';

interface GeminiDogAnalysisResponse {
  dog_detected: boolean;
  breed: {
    label: string;
    confidence: number;
    alternative_breeds?: string[];
    notes?: string;
  };
  age_group: {
    label: 'Puppy' | 'Adolescent' | 'Adult' | 'Senior' | 'Uncertain';
    confidence: number;
  };
  coat_colour: {
    label: string;
    confidence: number;
  };
  visible_injury: {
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

const SYSTEM_PROMPT = `You are an expert veterinary AI and canine breed taxonomist for SafePaws, a global animal welfare and street dog rescue platform.
Analyze the provided photograph with extreme precision. You must be able to accurately identify ALL dog breeds in the world, including:
- Dachshund (Dash / Sausage dog), Corgi, Basset Hound
- Indian Indigenous Breeds: Indian Pariah Dog (Indie / Desi), Rajapalayam, Mudhol Hound, Chippiparai, Kanni, Kombai, Gaddi Kutta, Bakharwal, Jonangi
- International Breeds: Labrador Retriever, Golden Retriever, German Shepherd, Beagle, Rottweiler, Siberian Husky, Pug, Pomeranian, Shih Tzu, French Bulldog, Doberman, Chihuahua, Great Dane, Boxer, Border Collie, etc.
- Mixed Breeds / Crosses

Return ONLY a valid JSON object strictly matching this schema:
{
  "dog_detected": boolean,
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
 * Provides real-time, global breed identification, injury detection, and welfare assessment
 * that runs directly from mobile APK, browser, and all platforms over the cloud.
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
    : 'Please analyze this dog photograph. Identify exact breed, age group, coat colour, visible injuries, and health status.';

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

    return {
      breed: {
        label: parsed.breed.label,
        confidence: parsed.breed.confidence,
        notes: parsed.breed.notes || (parsed.breed.alternative_breeds?.length
          ? `Identified: ${parsed.breed.label}. Alternatives: ${parsed.breed.alternative_breeds.join(', ')}`
          : `Identified via Gemini Cloud Vision: ${parsed.breed.label}`),
      },
      age_group: {
        label: parsed.age_group.label || 'Adult',
        confidence: parsed.age_group.confidence || 0.85,
      },
      coat_colour: {
        label: parsed.coat_colour.label || 'Mixed',
        confidence: parsed.coat_colour.confidence || 0.85,
      },
      visible_injury: {
        label: isInjuryPresent ? (parsed.visible_injury.label || 'Needs manual review') : 'No visible injuries',
        confidence: parsed.visible_injury?.confidence || 0.9,
        notes: parsed.visible_injury?.notes || (isInjuryPresent ? 'Injury observed' : 'No apparent physical trauma'),
      },
      model_version: `gemini-cloud-vision-${model}`,
      needs_review: isInjuryPresent,
      uncertainty_warning: parsed.uncertainty_warning || undefined,
      image_quality: {
        is_acceptable: (parsed.image_quality?.score ?? 0.8) >= 0.5,
        sharpness_score: parsed.image_quality?.clarity === 'sharp' ? 0.9 : 0.7,
        brightness_score: parsed.image_quality?.lighting === 'good' ? 0.9 : 0.7,
        lighting: parsed.image_quality?.lighting || 'good',
        warnings: parsed.uncertainty_warning ? [parsed.uncertainty_warning] : [],
      },
      dogDetected: parsed.dog_detected ?? true,
      possibleInjury: isInjuryPresent,
      injuryDescription: isInjuryPresent ? parsed.visible_injury?.notes : undefined,
      riskLevel: isInjuryPresent ? 'medium' : 'low',
      confidence: parsed.breed.confidence || 0.88,
      duplicateReportSuspected: false,
      analyzedAt: new Date().toISOString(),
      disclaimer: AI_DISCLAIMER_TEXT,
      isMock: false,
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
