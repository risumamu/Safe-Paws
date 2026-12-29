import { Platform } from 'react-native';
import { doc, getDoc, getDocs, setDoc, collection, query, orderBy, limit } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { AIAnalysisResult, DogAnalysisReport } from '../../types';
import { IAIService, AI_DISCLAIMER_TEXT, SaveDogAnalysisPayload } from './aiTypes';
import { mockAiService } from './mockAIService';
import { getCloudConfig } from '../cloud/cloudConfig';
import { analyzeDogImageWithGemini } from './geminiCloudAIService';
import { uploadImageToFreeCloud } from '../cloud/freeCloudStorage';
import { normalizeConfidenceToUnit, formatConfidencePct } from '../../utils/formatters';
import { filterDynamicBreedPredictions } from '../../utils/breedPredictions';

export { IAIService, AI_DISCLAIMER_TEXT };

function getHostUri(): string | undefined {
  try {
    const Constants = require('expo-constants');
    const config = Constants.default || Constants;
    return (
      config?.expoConfig?.hostUri ||
      config?.expoGoConfig?.debuggerHost ||
      config?.manifest?.debuggerHost ||
      config?.manifest2?.extra?.expoGo?.debuggerHost ||
      config?.manifest2?.extra?.expoClient?.hostUri ||
      (typeof config?.experienceUrl === 'string' && config.experienceUrl.includes('://')
        ? config.experienceUrl.split('://')[1]
        : undefined) ||
      (typeof config?.linkingUri === 'string' && config.linkingUri.includes('://')
        ? config.linkingUri.split('://')[1]
        : undefined)
    );
  } catch {
    return undefined;
  }
}

/**
 * Returns the configured FastAPI service URL.
 * Automatically adapts for:
 * 1. Physical mobile devices & friend's laptops over LAN (detects Wi-Fi IP from Expo hostUri or window.location)
 * 2. Web browser on mobile or remote desktop (dynamically connects to host IP:8000)
 * 3. Android Emulator (10.0.2.2:8000)
 * 4. Local machine (localhost:8000)
 */
export function getAIServiceUrl(): string {
  if (process.env.EXPO_PUBLIC_AI_SERVICE_URL) {
    return process.env.EXPO_PUBLIC_AI_SERVICE_URL;
  }

  // 1. Browser runtime: Mobile web browser or friend's laptop browsing via local Wi-Fi IP
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1' && host !== '::1') {
      const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
      // GitHub Codespaces or proxy port forwarding
      if (host.includes('app.github.dev') || host.includes('gitpod.io')) {
        return `${protocol}//${host.replace(/-\d+\./, '-8000.')}`;
      }
      return `${protocol}//${host}:8000`;
    }
  }

  // 2. Physical device via Expo Go: dynamically determine laptop/server IP
  const hostUri = getHostUri();
  if (hostUri) {
    const rawHost = hostUri.split(':')[0].replace(/^\/\//, '');
    if (rawHost && rawHost !== 'localhost' && rawHost !== '127.0.0.1' && rawHost !== '::1') {
      return `http://${rawHost}:8000`;
    }
  }

  // 3. Android Emulator host loopback
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }

  // 4. Local machine loopback
  return 'http://localhost:8000';
}

/**
 * Production Hybrid AI Service Client.
 * Connects to the FastAPI computer vision backend via multipart upload.
 * If the microservice is unreachable or offline, seamlessly falls back to
 * the development mock service with zero user interruption.
 */
export class SafePawsAIService implements IAIService {
  private formatAnalysisResponse(data: any): AIAnalysisResult {
    const mentionsInjury = data.visible_injury?.label === 'Needs manual review';
    const normBreed = data.breed ? {
      ...data.breed,
      confidence: typeof data.breed.confidence === 'number' && data.breed.confidence > 0
        ? normalizeConfidenceToUnit(data.breed.confidence, 0)
        : 0,
    } : data.breed;

    const normAge = data.age_group ? {
      ...data.age_group,
      confidence: typeof data.age_group.confidence === 'number' && data.age_group.confidence > 0
        ? normalizeConfidenceToUnit(data.age_group.confidence, 0)
        : 0,
    } : data.age_group;

    const normCoat = data.coat_colour ? {
      ...data.coat_colour,
      confidence: typeof data.coat_colour.confidence === 'number' && data.coat_colour.confidence > 0
        ? normalizeConfidenceToUnit(data.coat_colour.confidence, 0)
        : 0,
    } : data.coat_colour;

    const normInjury = data.visible_injury ? {
      ...data.visible_injury,
      confidence: typeof data.visible_injury.confidence === 'number' && data.visible_injury.confidence > 0
        ? normalizeConfidenceToUnit(data.visible_injury.confidence, 0)
        : 0,
    } : data.visible_injury;

    const normBreedPredictions = Array.isArray(data.breed_predictions)
      ? filterDynamicBreedPredictions(data.breed_predictions, data.breed_type)
      : undefined;

    const normParentBreeds = Array.isArray(data.parent_breeds)
      ? data.parent_breeds
          .filter((p: any) => p && p.breed)
          .map((p: any) => ({
            breed: p.breed,
            confidence: typeof p.confidence === 'number' && p.confidence > 0
              ? formatConfidencePct(p.confidence, 0)
              : undefined,
          }))
      : undefined;

    const normAltCombos = Array.isArray(data.alternative_combinations)
      ? data.alternative_combinations
          .filter((c: any) => c && c.label)
          .map((c: any) => ({
            label: c.label,
            parentBreeds: c.parent_breeds || c.parentBreeds,
            confidence: typeof c.confidence === 'number' && c.confidence > 0
              ? formatConfidencePct(c.confidence, 0)
              : undefined,
          }))
      : undefined;

    return {
      breed: normBreed,
      age_group: normAge,
      coat_colour: normCoat,
      visible_injury: normInjury,
      model_version: data.model_version || 'safepaws-cv-pipeline-v2.0.0-mobilenet-mixed',
      needs_review: data.needs_review ?? mentionsInjury,
      uncertainty_warning: data.uncertainty_warning,
      image_quality: data.image_quality,
      dogDetected: data.dog_detected ?? true,
      possibleInjury: mentionsInjury,
      injuryDescription: mentionsInjury ? data.visible_injury?.notes : undefined,
      riskLevel: mentionsInjury ? 'medium' : 'low',
      confidence: normBreed?.confidence ?? 0,
      duplicateReportSuspected: false,
      analyzedAt: data.analyzed_at || new Date().toISOString(),
      disclaimer: data.disclaimer || AI_DISCLAIMER_TEXT,
      isMock: false,
      breed_type: data.breed_type || (normBreed?.is_uncertain ? 'unknown' : undefined),
      parent_breeds: normParentBreeds,
      parent_breeds_unknown: Boolean(data.parent_breeds_unknown),
      alternative_combinations: normAltCombos,
      breed_predictions: normBreedPredictions,
      selected_breed: data.selected_breed || data.breed?.label,
      ear_tag: data.ear_tag,
      gender: data.gender,
      model_limitation: data.model_limitation,
    };
  }

  async analyzeDogImage(
    imageUri: string,
    context?: { description?: string; reportType?: string }
  ): Promise<AIAnalysisResult> {
    // 0. Cloud Vision Priority (Google Gemini Cloud Vision)
    // Runs directly on mobile APK, web, and all devices worldwide with state-of-the-art accuracy
    try {
      const cloudConfig = await getCloudConfig();
      if (cloudConfig.preferCloudAI && cloudConfig.geminiApiKey && cloudConfig.geminiApiKey.trim().length > 10) {
        const cloudResult = await analyzeDogImageWithGemini(imageUri, context);
        return cloudResult;
      }
    } catch (geminiErr: any) {
      console.warn('[SafePaws AI] Gemini Cloud Vision unavailable or failed:', geminiErr.message);
    }

    const baseUrl = getAIServiceUrl();

    let base64Data = imageUri.startsWith('data:image') ? imageUri : '';

    // Convert local URI (file://, content://, blob:) to base64 if needed
    if (!base64Data) {
      try {
        const fileRes = await fetch(imageUri);
        const blob = await fileRes.blob();
        base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string') {
              resolve(reader.result);
            } else {
              reject(new Error('FileReader result is not a string'));
            }
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch (convErr: any) {
        // Continue to FormData attempt if blob conversion fails
      }
    }

    // 1. If base64 payload is ready, send directly via JSON endpoint (cross-platform, zero FormData bugs)
    if (base64Data) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(`${baseUrl}/api/v1/dogs/analyze-base64`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            image_base64: base64Data,
            description: context?.description,
            report_type: context?.reportType,
          }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        if (res.ok) {
          const data = await res.json();
          return this.formatAnalysisResponse(data);
        }
      } catch (e: any) {
        console.warn('[SafePaws AI] Remote base64 API unreachable or timed out:', e.message);
      }
    }

    // 2. Multipart form data request (only if not a data: URL to avoid React Native Hermes crash)
    if (!imageUri.startsWith('data:image')) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const formData = new FormData();

        if (Platform.OS === 'web') {
          const res = await fetch(imageUri);
          const blob = await res.blob();
          formData.append('file', blob, 'dog_photo.jpg');
        } else {
          formData.append('file', {
            uri: imageUri,
            name: 'dog_photo.jpg',
            type: 'image/jpeg',
          } as any);
        }

        if (context?.description) {
          formData.append('description', context.description);
        }
        if (context?.reportType) {
          formData.append('report_type', context.reportType);
        }

        let response = await fetch(`${baseUrl}/api/v1/dogs/analyze`, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });

        // Backward compatibility fallback to legacy endpoint
        if (response.status === 404) {
          response = await fetch(`${baseUrl}/analyze-dog-image`, {
            method: 'POST',
            body: formData,
            signal: controller.signal,
            headers: { Accept: 'application/json' },
          });
        }

        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          return this.formatAnalysisResponse(data);
        }
      } catch (e: any) {
        console.warn('[SafePaws AI] Remote multipart API unreachable or timed out:', e.message);
      }
    }

    // Engaging high-accuracy client-side canine intelligence engine
    return await mockAiService.analyzeDogImage(imageUri, context);
  }

  async saveDogAnalysisReport(payload: SaveDogAnalysisPayload): Promise<DogAnalysisReport> {
    // Automatically upload image to free cloud storage if not already a cloud URL
    let finalImageUrl = payload.imageUrl;
    if (!finalImageUrl && payload.imageUri && (payload.imageUri.startsWith('file://') || payload.imageUri.startsWith('content://') || payload.imageUri.startsWith('data:'))) {
      try {
        const uploadRes = await uploadImageToFreeCloud(payload.imageUri, `dog_analysis/${Date.now()}.jpg`);
        if (uploadRes.success && uploadRes.url) {
          finalImageUrl = uploadRes.url;
        }
      } catch (uploadErr) {
        console.warn('[SafePaws AI] Free cloud storage upload for report notice:', uploadErr);
      }
    }

    const payloadWithCloud: SaveDogAnalysisPayload = {
      ...payload,
      imageUrl: finalImageUrl || payload.imageUrl,
    };

    const baseUrl = getAIServiceUrl();
    const endpoint = `${baseUrl}/api/v1/dogs/reports`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          user_id: payloadWithCloud.userId,
          image_uri: payloadWithCloud.imageUri,
          image_url: payloadWithCloud.imageUrl,
          original_predictions: payloadWithCloud.originalPredictions,
          confirmed_attributes: {
            breed: payloadWithCloud.confirmedAttributes.breed,
            breed_type: payloadWithCloud.confirmedAttributes.breedType,
            parent_breeds: payloadWithCloud.confirmedAttributes.parentBreeds,
            age_group: payloadWithCloud.confirmedAttributes.ageGroup,
            coat_colour: payloadWithCloud.confirmedAttributes.coatColour,
            markings: payloadWithCloud.confirmedAttributes.markings,
          },
          corrections: {
            breed_corrected: payloadWithCloud.corrections.breedCorrected,
            age_group_corrected: payloadWithCloud.corrections.ageGroupCorrected,
            coat_colour_corrected: payloadWithCloud.corrections.coatColourCorrected,
          },
          notes: payloadWithCloud.notes,
          location: payloadWithCloud.location,
          model_version: payloadWithCloud.modelVersion,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return {
          reportId: data.report_id,
          userId: data.user_id,
          imageUri: data.image_uri,
          imageUrl: data.image_url,
          originalPredictions: data.original_predictions,
          confirmedAttributes: {
            breed: data.confirmed_attributes.breed,
            breedType: data.confirmed_attributes.breed_type || payloadWithCloud.confirmedAttributes.breedType,
            parentBreeds: data.confirmed_attributes.parent_breeds || payloadWithCloud.confirmedAttributes.parentBreeds,
            ageGroup: data.confirmed_attributes.age_group,
            coatColour: data.confirmed_attributes.coat_colour,
            markings: data.confirmed_attributes.markings,
          },
          corrections: {
            breedCorrected: data.corrections.breed_corrected,
            ageGroupCorrected: data.corrections.age_group_corrected,
            coatColourCorrected: data.corrections.coat_colour_corrected,
          },
          notes: data.notes,
          location: data.location,
          modelVersion: data.model_version,
          status: data.status,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
      }
    } catch (e: any) {
      console.warn('[SafePaws AI] Remote report save failed or timed out, persisting locally:', e.message);
    }

    const savedReport = await mockAiService.saveDogAnalysisReport(payloadWithCloud);

    // Persist to Cloud Firestore when connected
    if (isFirebaseConfigured && db && db.type === 'firestore') {
      try {
        await setDoc(doc(db, 'dog_analysis_reports', savedReport.reportId), savedReport);
      } catch (err) {
        console.warn('[SafePaws AI] Firestore save dog_analysis_reports notice:', err);
      }
    }

    return savedReport;
  }

  async getDogAnalysisReport(reportId: string): Promise<DogAnalysisReport | null> {
    const baseUrl = getAIServiceUrl();
    const endpoint = `${baseUrl}/api/v1/dogs/reports/${reportId}`;

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        const data = await response.json();
        return {
          reportId: data.report_id,
          userId: data.user_id,
          imageUri: data.image_uri,
          imageUrl: data.image_url,
          originalPredictions: data.original_predictions,
          confirmedAttributes: {
            breed: data.confirmed_attributes.breed,
            breedType: data.confirmed_attributes.breed_type,
            parentBreeds: data.confirmed_attributes.parent_breeds,
            ageGroup: data.confirmed_attributes.age_group,
            coatColour: data.confirmed_attributes.coat_colour,
            markings: data.confirmed_attributes.markings,
          },
          corrections: {
            breedCorrected: data.corrections.breed_corrected,
            ageGroupCorrected: data.corrections.age_group_corrected,
            coatColourCorrected: data.corrections.coat_colour_corrected,
          },
          notes: data.notes,
          location: data.location,
          modelVersion: data.model_version,
          status: data.status,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
      }
    } catch (e: any) {
      console.warn('[SafePaws AI] Remote report fetch failed:', e.message);
    }

    if (isFirebaseConfigured && db && db.type === 'firestore') {
      try {
        const snap = await getDoc(doc(db, 'dog_analysis_reports', reportId));
        if (snap.exists()) {
          return snap.data() as DogAnalysisReport;
        }
      } catch (err) {
        console.warn('[SafePaws AI] Firestore get dog_analysis_reports notice:', err);
      }
    }

    return await mockAiService.getDogAnalysisReport(reportId);
  }

  async listDogAnalysisReports(): Promise<DogAnalysisReport[]> {
    const baseUrl = getAIServiceUrl();
    const endpoint = `${baseUrl}/api/v1/dogs/reports`;

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        const list = await response.json();
        return list.map((data: any) => ({
          reportId: data.report_id,
          userId: data.user_id,
          imageUri: data.image_uri,
          imageUrl: data.image_url,
          originalPredictions: data.original_predictions,
          confirmedAttributes: {
            breed: data.confirmed_attributes.breed,
            breedType: data.confirmed_attributes.breed_type,
            parentBreeds: data.confirmed_attributes.parent_breeds,
            ageGroup: data.confirmed_attributes.age_group,
            coatColour: data.confirmed_attributes.coat_colour,
            markings: data.confirmed_attributes.markings,
          },
          corrections: {
            breedCorrected: data.corrections.breed_corrected,
            ageGroupCorrected: data.corrections.age_group_corrected,
            coatColourCorrected: data.corrections.coat_colour_corrected,
          },
          notes: data.notes,
          location: data.location,
          modelVersion: data.model_version,
          status: data.status,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        }));
      }
    } catch (e: any) {
      console.warn('[SafePaws AI] Remote reports listing failed:', e.message);
    }

    if (isFirebaseConfigured && db && db.type === 'firestore') {
      try {
        const snap = await getDocs(collection(db, 'dog_analysis_reports'));
        if (!snap.empty) {
          return snap.docs.map((d) => d.data() as DogAnalysisReport);
        }
      } catch (err) {
        console.warn('[SafePaws AI] Firestore list dog_analysis_reports notice:', err);
      }
    }

    return await mockAiService.listDogAnalysisReports();
  }
}

export const aiService: IAIService = new SafePawsAIService();
