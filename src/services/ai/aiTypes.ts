import { AIAnalysisResult } from '../../types';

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
