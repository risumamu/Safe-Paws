import { AIAnalysisResult } from '../../types';

export interface IAIService {
  analyzeDogImage(imageUri: string, context?: { description?: string; reportType?: string }): Promise<AIAnalysisResult>;
}

export const AI_DISCLAIMER_TEXT =
  'This is a preliminary automated result and not a medical diagnosis. AI Analysis is Experimental.';
