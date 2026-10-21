import { Platform } from 'react-native';
import { AIAnalysisResult } from '../../types';
import { mockAiService } from './mockAIService';

export interface IAIService {
  analyzeDogImage(
    imageUri: string,
    context?: { description?: string; reportType?: string }
  ): Promise<AIAnalysisResult>;
}

export const AI_DISCLAIMER_TEXT =
  'Preliminary AI visual screening for triage assistance only. ' +
  'Does not constitute a veterinary diagnosis or confirm temperament. ' +
  'Rabies and aggression cannot and must never be diagnosed from an image.';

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
    const endpoint = `${baseUrl}/analyze-dog-image`;

    try {
      // Abort controller with 5-second timeout for rapid failover
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const formData = new FormData();

      // Handle image packaging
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

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const mentionsInjury = data.visible_injury?.label === 'Needs manual review';

        return {
          breed: data.breed,
          age_group: data.age_group,
          coat_colour: data.coat_colour,
          visible_injury: data.visible_injury,
          model_version: data.model_version || 'fastapi-cv-pipeline-v1',
          needs_review: data.needs_review ?? mentionsInjury,
          image_quality: data.image_quality,
          dogDetected: true,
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
        console.warn(`[SafePaws AI] FastAPI returned status ${response.status}, engaging mock fallback.`);
      }
    } catch (e: any) {
      console.warn('[SafePaws AI] FastAPI service not reachable or timed out, using development mock engine:', e.message);
    }

    // Graceful fallback to client-side mock implementation
    return await mockAiService.analyzeDogImage(imageUri, context);
  }
}

export const aiService: IAIService = new SafePawsAIService();
