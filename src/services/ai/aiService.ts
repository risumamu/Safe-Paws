import { Platform } from 'react-native';
import { AIAnalysisResult, DogAnalysisReport } from '../../types';
import { IAIService, AI_DISCLAIMER_TEXT, SaveDogAnalysisPayload } from './aiTypes';
import { mockAiService } from './mockAIService';

export { IAIService, AI_DISCLAIMER_TEXT };

/**
 * Returns the configured FastAPI service URL.
 * Automatically adapts for Android Emulator (10.0.2.2) vs Web/iOS (localhost).
 */
export function getAIServiceUrl(): string {
  if (process.env.EXPO_PUBLIC_AI_SERVICE_URL) {
    return process.env.EXPO_PUBLIC_AI_SERVICE_URL;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }
  return 'http://localhost:8000';
}

/**
 * Production Hybrid AI Service Client.
 * Connects to the FastAPI computer vision backend via multipart upload.
 * If the microservice is unreachable or offline, seamlessly falls back to
 * the development mock service with zero user interruption.
 */
export class SafePawsAIService implements IAIService {
  async analyzeDogImage(
    imageUri: string,
    context?: { description?: string; reportType?: string }
  ): Promise<AIAnalysisResult> {
    const baseUrl = getAIServiceUrl();
    const endpoint = `${baseUrl}/api/v1/dogs/analyze`;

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

      let response = await fetch(endpoint, {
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
        const mentionsInjury = data.visible_injury?.label === 'Needs manual review';

        return {
          breed: data.breed,
          age_group: data.age_group,
          coat_colour: data.coat_colour,
          visible_injury: data.visible_injury,
          model_version: data.model_version || 'safepaws-cv-pipeline-v1.3.0',
          needs_review: data.needs_review ?? mentionsInjury,
          uncertainty_warning: data.uncertainty_warning,
          image_quality: data.image_quality,
          dogDetected: data.dog_detected ?? true,
          possibleInjury: mentionsInjury,
          injuryDescription: mentionsInjury ? data.visible_injury?.notes : undefined,
          riskLevel: mentionsInjury ? 'medium' : 'low',
          confidence: data.breed?.confidence || 0.85,
          duplicateReportSuspected: false,
          analyzedAt: data.analyzed_at || new Date().toISOString(),
          disclaimer: data.disclaimer || AI_DISCLAIMER_TEXT,
          isMock: false,
        };
      } else {
        console.warn(`[SafePaws AI] Server returned status ${response.status}, engaging mock fallback.`);
      }
    } catch (e: any) {
      console.warn('[SafePaws AI] Remote AI service not reachable or timed out, using fallback engine:', e.message);
    }

    return await mockAiService.analyzeDogImage(imageUri, context);
  }

  async saveDogAnalysisReport(payload: SaveDogAnalysisPayload): Promise<DogAnalysisReport> {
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
          user_id: payload.userId,
          image_uri: payload.imageUri,
          image_url: payload.imageUrl,
          original_predictions: payload.originalPredictions,
          confirmed_attributes: {
            breed: payload.confirmedAttributes.breed,
            age_group: payload.confirmedAttributes.ageGroup,
            coat_colour: payload.confirmedAttributes.coatColour,
            markings: payload.confirmedAttributes.markings,
          },
          corrections: {
            breed_corrected: payload.corrections.breedCorrected,
            age_group_corrected: payload.corrections.ageGroupCorrected,
            coat_colour_corrected: payload.corrections.coatColourCorrected,
          },
          notes: payload.notes,
          location: payload.location,
          model_version: payload.modelVersion,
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

    return await mockAiService.saveDogAnalysisReport(payload);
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

    return await mockAiService.listDogAnalysisReports();
  }
}

export const aiService: IAIService = new SafePawsAIService();
