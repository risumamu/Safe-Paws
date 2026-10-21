import { AIAnalysisResult, DogAnalysisReport, ConfirmedDogAttributes, AttributeCorrectionIndicators } from '../../types';

export interface SaveDogAnalysisPayload {
  userId: string;
  imageUri?: string;
  imageUrl?: string;
  originalPredictions: {
    breed: { label: string; confidence: number; notes?: string };
    age_group: { label: string; confidence: number; notes?: string };
    coat_colour: { label: string; confidence: number; notes?: string };
    visible_injury?: { label: string; confidence: number; notes?: string };
  };
  confirmedAttributes: ConfirmedDogAttributes;
  corrections: AttributeCorrectionIndicators;
  notes?: string;
  location?: {
    latitude?: number;
    longitude?: number;
    address?: string;
  };
  modelVersion?: string;
}

export interface IAIService {
  analyzeDogImage(
    imageUri: string,
    context?: { description?: string; reportType?: string }
  ): Promise<AIAnalysisResult>;

  saveDogAnalysisReport(payload: SaveDogAnalysisPayload): Promise<DogAnalysisReport>;
  getDogAnalysisReport(reportId: string): Promise<DogAnalysisReport | null>;
  listDogAnalysisReports(): Promise<DogAnalysisReport[]>;
}

export const AI_DISCLAIMER_TEXT =
  'Preliminary AI visual screening for triage assistance only. ' +
  'Does not constitute a veterinary diagnosis or confirm temperament. ' +
  'Rabies and aggression cannot and must never be diagnosed from an image.';
