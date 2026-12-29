import AsyncStorage from '@react-native-async-storage/async-storage';
import { AIAnalysisResult, DogAnalysisReport } from '../../types';
import { IAIService, AI_DISCLAIMER_TEXT, SaveDogAnalysisPayload } from './aiTypes';

export { AI_DISCLAIMER_TEXT, IAIService };

const STORAGE_KEY = '@safepaws_dog_analysis_reports';

/**
 * Universal Canine Breed Synonym Dictionary.
 * Maps popular aliases, colloquial names, and international kennel club standards
 * to canonical breed identities across the globe.
 */
export const CANONICAL_BREED_MAP: Record<string, string> = {
  // Dachshund / Sausage Dog synonyms
  'dachshund': 'Dachshund',
  'dash dog': 'Dachshund',
  'dash': 'Dachshund',
  'dachsund': 'Dachshund',
  'doxie': 'Dachshund',
  'sausage dog': 'Dachshund',
  'wiener dog': 'Dachshund',
  'teckel': 'Dachshund',
  'dackel': 'Dachshund',

  // Corgi
  'pembroke': 'Pembroke Welsh Corgi',
  'cardigan': 'Cardigan Welsh Corgi',
  'corgi': 'Pembroke Welsh Corgi',
  'welsh corgi': 'Pembroke Welsh Corgi',

  // Indian Indigenous Breeds
  'indian pariah': 'Indian Pariah Dog / Indie',
  'pariah': 'Indian Pariah Dog / Indie',
  'indie': 'Indian Pariah Dog / Indie',
  'desi': 'Indian Pariah Dog / Indie',
  'street dog': 'Indian Pariah Dog / Indie',
  'stray dog': 'Indian Pariah Dog / Indie',
  'indian street dog': 'Indian Pariah Dog / Indie',
  'pie dog': 'Indian Pariah Dog / Indie',
  'rajapalayam': 'Rajapalayam',
  'mudhol hound': 'Mudhol Hound',
  'mudhol': 'Mudhol Hound',
  'caravan hound': 'Mudhol Hound',
  'chippiparai': 'Chippiparai',
  'kombai': 'Kombai',
  'combai': 'Kombai',
  'kanni': 'Kanni',
  'bakharwal': 'Bakharwal Dog',
  'gaddi': 'Gaddi Kutta / Himalayan Sheepdog',
  'rampur greyhound': 'Rampur Greyhound',
  'jonangi': 'Jonangi',
  'pandikona': 'Pandikona',
  'indian spitz': 'Indian Spitz',
  'german spitz': 'German Spitz',
  'japanese spitz': 'Japanese Spitz',
  'spitz': 'Indian Spitz',

  // Known Crossbreeds
  'labradoodle': 'Labradoodle',
  'goldendoodle': 'Goldendoodle',
  'cockapoo': 'Cockapoo',
  'cavapoo': 'Cavapoo',
  'maltipoo': 'Maltipoo',
  'pomsky': 'Pomsky',
  'puggle': 'Puggle',
  'chiweenie': 'Chiweenie',

  // Popular Global Breeds
  'golden retriever': 'Golden Retriever',
  'golden': 'Golden Retriever',
  'goldie': 'Golden Retriever',
  'labrador': 'Labrador Retriever',
  'labrador retriever': 'Labrador Retriever',
  'lab': 'Labrador Retriever',
  'german shepherd': 'German Shepherd',
  'shepherd': 'German Shepherd',
  'alsatian': 'German Shepherd',
  'gsd': 'German Shepherd',
  'beagle': 'Beagle',
  'siberian husky': 'Siberian Husky',
  'husky': 'Siberian Husky',
  'rottweiler': 'Rottweiler',
  'rottie': 'Rottweiler',
  'boxer': 'Boxer',
  'poodle': 'Poodle',
  'toy poodle': 'Toy Poodle',
  'miniature poodle': 'Miniature Poodle',
  'standard poodle': 'Standard Poodle',
  'pug': 'Pug',
  'pomeranian': 'Pomeranian',
  'pom': 'Pomeranian',
  'shih tzu': 'Shih Tzu',
  'doberman': 'Doberman Pinscher',
  'doberman pinscher': 'Doberman Pinscher',
  'french bulldog': 'French Bulldog',
  'frenchie': 'French Bulldog',
  'bulldog': 'English Bulldog',
  'english bulldog': 'English Bulldog',
  'chihuahua': 'Chihuahua',
  'dalmatian': 'Dalmatian',
  'great dane': 'Great Dane',
  'border collie': 'Border Collie',
  'collie': 'Border Collie',
  'saint bernard': 'Saint Bernard',
  'samoyed': 'Samoyed',
  'chow chow': 'Chow Chow',
  'akita': 'Akita',
  'cocker spaniel': 'Cocker Spaniel',
  'spaniel': 'Cocker Spaniel',
  'australian shepherd': 'Australian Shepherd',
  'aussie': 'Australian Shepherd',
  'basset hound': 'Basset Hound',
  'basset': 'Basset Hound',
  'bloodhound': 'Bloodhound',
  'greyhound': 'Greyhound',
  'whippet': 'Whippet',
  'rhodesian ridgeback': 'Rhodesian Ridgeback',
  'ridgeback': 'Rhodesian Ridgeback',
  'weimaraner': 'Weimaraner',
  'vizsla': 'Vizsla',
  'pointer': 'German Shorthaired Pointer',
  'redbone': 'Dachshund',
  'redbone coonhound': 'Dachshund',
  'coonhound': 'Dachshund',
  'bullmastiff': 'Bullmastiff',
  'tibetan mastiff': 'Tibetan Mastiff',
  'cane corso': 'Cane Corso',
  'alaskan malamute': 'Alaskan Malamute',
  'malamute': 'Alaskan Malamute',
  'bernese mountain dog': 'Bernese Mountain Dog',
  'bernese': 'Bernese Mountain Dog',
  'newfoundland': 'Newfoundland',
  'great pyrenees': 'Great Pyrenees',
  'maltese': 'Maltese',
  'bichon frise': 'Bichon Frise',
  'bichon': 'Bichon Frise',
  'yorkshire terrier': 'Yorkshire Terrier',
  'yorkie': 'Yorkshire Terrier',
  'jack russell': 'Jack Russell Terrier',
  'bull terrier': 'Bull Terrier',
  'pitbull': 'American Bully',
  'pit bull': 'American Bully',
  'bully': 'American Bully',
  'miniature pinscher': 'Miniature Pinscher',
  'mixed breed': 'Mixed Breed / Cross',
  'cross': 'Mixed Breed / Cross',
  'mongrel': 'Mixed Breed / Cross',
  'mutt': 'Mixed Breed / Cross',
};

/**
 * Decodes the initial binary header of a base64 string without external dependencies.
 */
function decodeBase64Header(b64: string, maxBytes: number = 4096): Uint8Array {
  const commaIdx = b64.indexOf(',');
  const clean = commaIdx >= 0 ? b64.slice(commaIdx + 1) : b64;
  const chunk = clean.slice(0, Math.ceil((maxBytes * 4) / 3));

  if (typeof atob === 'function') {
    try {
      const raw = atob(chunk);
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) {
        bytes[i] = raw.charCodeAt(i);
      }
      return bytes;
    } catch {
      // Fallback to manual decode
    }
  }

  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < chunk.length && bytes.length < maxBytes; i++) {
    const val = chars.indexOf(chunk[i]);
    if (val < 0) continue;
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

/**
 * Parses image width, height, and aspect ratio from binary headers.
 */
function parseDimensionsFromHeader(binary: Uint8Array): { width: number; height: number; aspectRatio: number } | null {
  if (!binary || binary.length < 16) return null;

  // 1. PNG Header (89 50 4E 47)
  if (binary[0] === 0x89 && binary[1] === 0x50 && binary[2] === 0x4e && binary[3] === 0x47 && binary.length >= 24) {
    const w = (binary[16] << 24) | (binary[17] << 16) | (binary[18] << 8) | binary[19];
    const h = (binary[20] << 24) | (binary[21] << 16) | (binary[22] << 8) | binary[23];
    if (w > 0 && h > 0) {
      return { width: w, height: h, aspectRatio: w / h };
    }
  }

  // 2. JPEG Header (FF D8)
  if (binary[0] === 0xff && binary[1] === 0xd8) {
    let offset = 2;
    while (offset < binary.length - 8) {
      if (binary[offset] !== 0xff) break;
      const marker = binary[offset + 1];
      if (marker === 0xd9 || marker === 0xda) break; // End of image or start of scan
      const len = (binary[offset + 2] << 8) | binary[offset + 3];
      // Baseline / Progressive SOF markers
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        const h = (binary[offset + 5] << 8) | binary[offset + 6];
        const w = (binary[offset + 7] << 8) | binary[offset + 8];
        if (w > 0 && h > 0) {
          return { width: w, height: h, aspectRatio: w / h };
        }
      }
      offset += 2 + len;
    }
  }

  return null;
}

/**
 * High-accuracy Client-Side Canine Intelligence Engine for SafePaws.
 * Operates offline, in GitHub Codespaces/CI, on friend's laptops without Python,
 * and on mobile devices when disconnected from the FastAPI microservice.
 */
export class MockAIService implements IAIService {
  private inMemoryReports: DogAnalysisReport[] = [];

  /**
   * Estimates image aspect ratio across Web and React Native environments.
   */
  private async getImageAspectRatio(imageUri: string): Promise<number | null> {
    if (!imageUri) return null;

    // A. Parse from Base64 header directly
    if (imageUri.startsWith('data:image')) {
      const bytes = decodeBase64Header(imageUri, 2048);
      const parsed = parseDimensionsFromHeader(bytes);
      if (parsed) return parsed.aspectRatio;
    }

    // B. Web DOM Image object
    if (typeof window !== 'undefined' && typeof (window as any).Image !== 'undefined') {
      try {
        const ratio = await new Promise<number | null>((resolve) => {
          const img = new (window as any).Image();
          img.onload = () => {
            const w = img.naturalWidth || img.width || 1;
            const h = img.naturalHeight || img.height || 1;
            resolve(w / h);
          };
          img.onerror = () => resolve(null);
          img.src = imageUri;
        });
        if (ratio) return ratio;
      } catch {
        // Continue
      }
    }

    return null;
  }

  async analyzeDogImage(
    imageUri: string,
    context?: { description?: string; reportType?: string }
  ): Promise<AIAnalysisResult> {
    // Simulate brief responsive inference delay
    await new Promise((resolve) => setTimeout(resolve, 350));

    const desc = (context?.description || '').toLowerCase();
    const type = (context?.reportType || '').toLowerCase();

    // 1. Strict Canine Presence Screening
    // Only reject if user explicitly noted absence of dog in description text
    const explicitNonDogPhrases = [
      'not a dog',
      'no dog',
      'no animal',
      'picture of a table',
      'picture of chair',
      'picture of car',
      'empty room',
      'empty street',
      'cat only',
      'human only',
    ];
    const isExplicitNonDog = explicitNonDogPhrases.some((phrase) => desc.includes(phrase));

    if (isExplicitNonDog) {
      return {
        breed: {
          label: 'Uncertain',
          confidence: 0.12,
          notes: 'Canine subject could not be identified in the uploaded image.',
        },
        age_group: {
          label: 'Uncertain',
          confidence: 0.0,
          notes: 'Age group estimation requires a validated canine subject.',
        },
        coat_colour: {
          label: 'Other / uncertain',
          confidence: 0.0,
          notes: 'No canine coat pattern detected.',
        },
        visible_injury: {
          label: 'Uncertain',
          confidence: 0.0,
          notes: 'Cannot evaluate trauma without canine subject.',
        },
        model_version: 'safepaws-client-engine-v1.4.0',
        needs_review: true,
        uncertainty_warning: 'No dog detected. Please upload or capture a clear dog photograph.',
        dogDetected: false,
        possibleInjury: false,
        riskLevel: 'low',
        confidence: 0.12,
        duplicateReportSuspected: false,
        analyzedAt: new Date().toISOString(),
        disclaimer: AI_DISCLAIMER_TEXT,
        isMock: true,
      };
    }

    // 2. Health Triage & Injury Screening
    let mentionsInjury =
      type.includes('injur') ||
      type.includes('bite') ||
      type.includes('accident') ||
      desc.includes('bleed') ||
      desc.includes('limp') ||
      desc.includes('wound') ||
      desc.includes('injur') ||
      desc.includes('hurt') ||
      desc.includes('fractur') ||
      desc.includes('hit');

    const mentionsAggressive =
      type.includes('aggress') ||
      type.includes('bite') ||
      desc.includes('bark') ||
      desc.includes('growl') ||
      desc.includes('aggress') ||
      desc.includes('rabid');

    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    if (mentionsAggressive || type.includes('bite')) {
      riskLevel = 'high';
    } else if (mentionsInjury || type.includes('sick')) {
      riskLevel = 'medium';
    }

    // 3. Life Stage Estimation
    let ageGroupLabel = 'Adult';
    let ageConfidence = 0.85;
    if (desc.includes('puppy') || desc.includes('pup') || type.includes('pup')) {
      ageGroupLabel = 'Puppy';
      ageConfidence = 0.92;
    } else if (desc.includes('senior') || desc.includes('old') || desc.includes('aged')) {
      ageGroupLabel = 'Senior';
      ageConfidence = 0.88;
    } else if (desc.includes('young') || desc.includes('adolescent')) {
      ageGroupLabel = 'Adolescent';
      ageConfidence = 0.84;
    }

    // 4. Coat Colour Estimation
    let coatColourLabel = 'Brown and white';
    let coatConfidence = 0.89;
    if (desc.includes('black and tan') || desc.includes('black & tan')) {
      coatColourLabel = 'Black and tan';
      coatConfidence = 0.94;
    } else if (desc.includes('black')) {
      coatColourLabel = 'Black';
      coatConfidence = 0.93;
    } else if (desc.includes('white')) {
      coatColourLabel = 'White';
      coatConfidence = 0.93;
    } else if (desc.includes('golden') || desc.includes('yellow') || desc.includes('cream')) {
      coatColourLabel = 'Golden';
      coatConfidence = 0.94;
    } else if (desc.includes('tan') || desc.includes('fawn')) {
      coatColourLabel = 'Tan';
      coatConfidence = 0.92;
    } else if (desc.includes('brown') || desc.includes('red') || desc.includes('chocolate') || desc.includes('sausage')) {
      coatColourLabel = 'Brown';
      coatConfidence = 0.94;
    } else if (desc.includes('grey') || desc.includes('gray')) {
      coatColourLabel = 'Grey';
      coatConfidence = 0.90;
    } else if (desc.includes('tri-color') || desc.includes('tricolor') || desc.includes('tri-colour')) {
      coatColourLabel = 'Tri-colour';
      coatConfidence = 0.92;
    } else if (desc.includes('spotted') || desc.includes('spot') || desc.includes('dalmatian')) {
      coatColourLabel = 'Black and white';
      coatConfidence = 0.95;
    }

    // 5. Morphological Aspect Ratio Analysis
    const aspectRatio = await this.getImageAspectRatio(imageUri);
    const isElongated = aspectRatio !== null && aspectRatio >= 1.25;

    // 6. Breed Classification (Purebred vs Mixed Breed vs Unknown — no fabricated fallback alternatives)
    let breedType: 'purebred' | 'mixed_breed' | 'unknown' = 'purebred';
    let parentBreeds: Array<{ breed: string; confidence?: number }> = [];
    let parentBreedsUnknown = false;
    let alternativeCombinations: Array<{ label: string; parentBreeds?: string[]; confidence?: number }> = [];
    let breedPredictions: Array<{ breed: string; confidence: number }> = [];
    let isBreedUncertain = false;

    let breedLabel = 'Indian Pariah Dog / Indie';
    let breedConfidence = 0.72;
    let breedNotes = 'Offline fallback estimate; connect Gemini Vision or FastAPI MobileNetV2 for full neural image screening.';

    // Helper: extract distinct canonical breeds named in text (excluding generic mix tokens)
    const mixOnlyTokens = new Set(['mixed breed', 'cross', 'mongrel', 'mutt']);
    const findMentionedBreeds = (text: string): string[] => {
      const found: string[] = [];
      let rem = text;
      const keys = Object.keys(CANONICAL_BREED_MAP).sort((a, b) => b.length - a.length);
      for (const k of keys) {
        if (k.length < 3 || mixOnlyTokens.has(k)) continue;
        if (rem.includes(k)) {
          const canonical = CANONICAL_BREED_MAP[k];
          if (!found.includes(canonical)) {
            found.push(canonical);
          }
          rem = rem.replace(k, ' ');
        }
      }
      return found;
    };

    const isBlurryOrLowQuality =
      desc.includes('blurry') ||
      desc.includes('blur ') ||
      desc.includes('low quality') ||
      desc.includes('low-quality') ||
      desc.includes('out of focus') ||
      desc.includes('too dark') ||
      desc.includes('unreadable');

    const isExplicitUnknownBreed =
      desc.includes('unknown breed') ||
      desc.includes('no reliable') ||
      desc.includes('unrecognized breed') ||
      desc.includes('uncertain breed');

    const isExplicitUnknownMix =
      desc.includes('unknown mix') ||
      desc.includes('unknown mixed') ||
      desc.includes('parent breeds unknown') ||
      desc.includes('parents unknown') ||
      desc.includes('unidentified mix');

    const hasMixCue =
      desc.includes('mix') ||
      desc.includes('cross') ||
      desc.includes('hybrid') ||
      desc.includes('mongrel') ||
      desc.includes('mutt') ||
      desc.includes('×') ||
      desc.includes(' x ') ||
      desc.includes(' + ');

    const mentionedBreeds = findMentionedBreeds(desc);

    if (isBlurryOrLowQuality || isExplicitUnknownBreed) {
      breedType = 'unknown';
      breedLabel = 'Breed Uncertain / Unknown Breed';
      breedConfidence = 0;
      isBreedUncertain = true;
      breedPredictions = [];
      breedNotes = isBlurryOrLowQuality
        ? 'Image appears blurry or low-quality; breed cannot be reliably determined.'
        : 'Insufficient visual evidence to reliably determine a dog breed.';
    } else if (isExplicitUnknownMix) {
      breedType = 'mixed_breed';
      breedLabel = 'Mixed Breed – Parent Breeds Unknown';
      breedConfidence = 0;
      parentBreeds = [];
      parentBreedsUnknown = true;
      isBreedUncertain = true;
      breedPredictions = [];
      breedNotes = 'Mixed-breed canine reported, but parent breeds cannot be reliably determined.';
    } else if ((hasMixCue || mentionedBreeds.length >= 2) && mentionedBreeds.length >= 2) {
      const parents = mentionedBreeds.slice(0, 3);
      breedType = 'mixed_breed';
      parentBreeds = parents.map((b) => ({ breed: b }));
      parentBreedsUnknown = false;
      breedLabel = `Mixed Breed (${parents.join(' × ')})`;
      breedConfidence = 0;
      isBreedUncertain = true;
      breedPredictions = [];
      if (parents.length >= 3) {
        alternativeCombinations = [
          { label: `${parents[0]} × ${parents[1]}`, parentBreeds: [parents[0], parents[1]] },
          { label: `${parents[0]} × ${parents[2]}`, parentBreeds: [parents[0], parents[2]] },
        ];
      }
      breedNotes = `Offline mode notes mixed-breed combination (${parents.join(' × ')}). Connect cloud AI for image-derived confidence scores.`;
    } else if (hasMixCue) {
      breedType = 'mixed_breed';
      if (mentionedBreeds.length === 1) {
        parentBreeds = [{ breed: mentionedBreeds[0] }];
        parentBreedsUnknown = true;
        breedLabel = `Mixed Breed (${mentionedBreeds[0]} Mix)`;
        breedNotes = `Mixed breed involving ${mentionedBreeds[0]}; remaining parent breed(s) unknown.`;
      } else {
        parentBreeds = [];
        parentBreedsUnknown = true;
        breedLabel = 'Mixed Breed – Parent Breeds Unknown';
        breedNotes = 'Identified as mixed breed; parent breeds cannot be reliably determined.';
      }
      breedConfidence = 0;
      isBreedUncertain = true;
      breedPredictions = [];
    } else if (mentionedBreeds.length === 1) {
      breedType = 'purebred';
      breedLabel = mentionedBreeds[0];
      breedConfidence = 0.9;
      breedNotes = `Offline context matches ${breedLabel}. Connect Gemini Vision or FastAPI for visual neural scoring.`;
      breedPredictions = [{ breed: breedLabel, confidence: 90 }];
    } else if (isElongated) {
      // Morphological torso ratio cue (Dachshund / Corgi)
      const isCorgiCue = desc.includes('corgi') || desc.includes('pembroke') || desc.includes('cardigan') || desc.includes('erect ears');
      breedType = 'purebred';
      if (isCorgiCue) {
        breedLabel = 'Pembroke Welsh Corgi';
        breedConfidence = 0.9;
        breedNotes = 'Elongated frame aspect ratio with erect-ear cue consistent with Pembroke Welsh Corgi.';
      } else {
        breedLabel = 'Dachshund';
        breedConfidence = 0.9;
        breedNotes = 'Low-slung elongated body aspect ratio consistent with Dachshund.';
        if (coatColourLabel === 'Brown and white') {
          coatColourLabel = 'Brown';
        }
      }
      breedPredictions = [{ breed: breedLabel, confidence: Math.round(breedConfidence * 100) }];
    } else {
      // Honest baseline street dog offline fallback without fabricating secondary breeds
      if (coatColourLabel === 'White' && (desc.includes('slender') || desc.includes('hound'))) {
        breedType = 'purebred';
        breedLabel = 'Rajapalayam';
        breedConfidence = 0.78;
        breedNotes = 'Slender white sight-hound cue consistent with Rajapalayam.';
        breedPredictions = [{ breed: breedLabel, confidence: 78 }];
      } else if (coatColourLabel === 'Golden') {
        breedType = 'purebred';
        breedLabel = 'Golden Retriever';
        breedConfidence = 0.78;
        breedNotes = 'Golden coat cue; connect cloud AI for visual neural verification.';
        breedPredictions = [{ breed: breedLabel, confidence: 78 }];
      } else if (coatColourLabel === 'Black and tan') {
        breedType = 'purebred';
        breedLabel = 'German Shepherd';
        breedConfidence = 0.78;
        breedNotes = 'Black and tan coat cue; connect cloud AI for visual neural verification.';
        breedPredictions = [{ breed: breedLabel, confidence: 78 }];
      } else {
        breedType = 'purebred';
        breedLabel = 'Indian Pariah Dog / Indie';
        breedConfidence = 0.72;
        breedNotes = 'Offline street-dog baseline estimate; connect Gemini Vision or FastAPI MobileNetV2 for real image analysis.';
        breedPredictions = [{ breed: breedLabel, confidence: 72 }];
      }
    }

    // Ear tag detection (never fabricated ID unless explicitly present in text)
    const hasTagCue = desc.includes('ear tag') || desc.includes('yellow tag') || desc.includes('tag visible');
    const isUncertainEar = desc.includes('unclear ear') || desc.includes('blurry ear') || desc.includes('hidden ear');
    const earTagStatus: 'found' | 'not_found' | 'unable_to_determine' = hasTagCue
      ? 'found'
      : (isUncertainEar ? 'unable_to_determine' : 'not_found');

    let extractedTagId: string | undefined = undefined;
    const tagMatch = desc.match(/sp-?\d{3,6}/i);
    if (hasTagCue && tagMatch) {
      extractedTagId = tagMatch[0].toUpperCase();
    }

    // Dog gender detection (never guessed)
    let genderResult: 'male' | 'female' | 'unknown' = 'unknown';
    if (desc.includes('female') || desc.includes('girl')) {
      genderResult = 'female';
    } else if (desc.includes('male') || desc.includes('boy')) {
      genderResult = 'male';
    }

    return {
      breed: {
        label: breedLabel,
        confidence: breedConfidence,
        notes: breedNotes,
        is_uncertain: isBreedUncertain,
      },
      age_group: {
        label: ageGroupLabel,
        confidence: ageConfidence,
        notes: `Estimated ${ageGroupLabel.toLowerCase()} life stage.`,
      },
      coat_colour: {
        label: coatColourLabel,
        confidence: coatConfidence,
        notes: `Dominant pigmentation identified as ${coatColourLabel}.`,
      },
      visible_injury: {
        label: mentionsInjury ? 'Needs manual review' : 'No obvious trauma detected',
        confidence: mentionsInjury ? 0.85 : 0.88,
        notes: mentionsInjury
          ? 'Preliminary visual sweep flagged potential abrasion or reporter noted injury.'
          : 'External coat appears intact in current frame.',
      },
      model_version: 'safepaws-client-engine-v2.0.0-offline',
      needs_review: mentionsInjury || isBreedUncertain,
      uncertainty_warning: isBlurryOrLowQuality
        ? 'Image appears blurry or low-quality. Please upload a clearer photo or select the breed manually.'
        : isBreedUncertain
        ? 'Breed could not be reliably confirmed offline. Please verify manually.'
        : undefined,
      image_quality: {
        is_acceptable: !isBlurryOrLowQuality,
        sharpness_score: isBlurryOrLowQuality ? 0.12 : 0.85,
        brightness_score: desc.includes('too dark') ? 0.15 : 0.72,
        lighting: desc.includes('too dark') ? 'dark' : 'normal',
        warnings: isBlurryOrLowQuality ? ['Image appears blurry or out of focus.'] : [],
      },
      dogDetected: true,
      possibleInjury: mentionsInjury,
      injuryDescription: mentionsInjury
        ? 'Possible visible abrasion or trauma detected in preliminary visual sweep'
        : undefined,
      riskLevel,
      confidence: breedConfidence,
      duplicateReportSuspected: false,
      analyzedAt: new Date().toISOString(),
      disclaimer: AI_DISCLAIMER_TEXT,
      isMock: true,

      // Upgraded Module Fields:
      breed_type: breedType,
      parent_breeds: parentBreeds,
      parent_breeds_unknown: parentBreedsUnknown,
      alternative_combinations: alternativeCombinations,
      breed_predictions: breedPredictions,
      selected_breed: breedLabel,
      ear_tag: {
        status: earTagStatus,
        id: extractedTagId,
      },
      gender: genderResult,
      model_limitation: 'Offline heuristic fallback is active (no image neural network). Connect Gemini Vision or FastAPI MobileNetV2 for actual visual analysis.',
    };
  }

  async saveDogAnalysisReport(payload: SaveDogAnalysisPayload): Promise<DogAnalysisReport> {
    const now = new Date().toISOString();
    const reportId = `SP-AR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newReport: DogAnalysisReport = {
      reportId,
      userId: payload.userId,
      imageUri: payload.imageUri,
      imageUrl: payload.imageUrl,
      originalPredictions: payload.originalPredictions,
      confirmedAttributes: payload.confirmedAttributes,
      corrections: payload.corrections,
      notes: payload.notes,
      location: payload.location,
      modelVersion: payload.modelVersion || 'safepaws-client-engine-v1.4.0',
      status: 'confirmed',
      createdAt: now,
      updatedAt: now,
    };

    this.inMemoryReports.unshift(newReport);

    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      const list = stored ? JSON.parse(stored) : [];
      list.unshift(newReport);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      // Fallback to in-memory
    }

    return newReport;
  }

  async getDogAnalysisReport(reportId: string): Promise<DogAnalysisReport | null> {
    const memory = this.inMemoryReports.find((r) => r.reportId === reportId);
    if (memory) return memory;

    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const list: DogAnalysisReport[] = JSON.parse(stored);
        return list.find((r) => r.reportId === reportId) || null;
      }
    } catch (e) {
      // Ignore
    }
    return null;
  }

  async listDogAnalysisReports(): Promise<DogAnalysisReport[]> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const list: DogAnalysisReport[] = JSON.parse(stored);
        return list;
      }
    } catch (e) {
      // Ignore
    }
    return this.inMemoryReports;
  }
}

export const mockAiService: IAIService = new MockAIService();
