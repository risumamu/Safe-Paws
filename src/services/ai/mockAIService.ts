import { AIAnalysisResult } from '../../types';
import { IAIService, AI_DISCLAIMER_TEXT } from './aiService';
export { AI_DISCLAIMER_TEXT };

/**
 * Mock AI Service for SafePaws final-year project demonstration.
 * 
 * NOTE: This service produces simulated, experimental analysis results for prototyping
 * and UI/UX validation. In production, this can be swapped with a real FastAPI backend,
 * TensorFlow Lite model, or Google Cloud Vision endpoint without touching any UI code.
 */
export class MockAIService implements IAIService {
  async analyzeDogImage(
    imageUri: string,
    context?: { description?: string; reportType?: string }
  ): Promise<AIAnalysisResult> {
    // Simulate realistic model inference latency (1.2s - 1.8s)
    await new Promise((resolve) => setTimeout(resolve, 1400));

    const desc = (context?.description || '').toLowerCase();
    const type = (context?.reportType || '').toLowerCase();

    const mentionsInjury =
      type.includes('injur') ||
      type.includes('bite') ||
      type.includes('accident') ||
      desc.includes('bleed') ||
      desc.includes('limp') ||
      desc.includes('wound') ||
      desc.includes('injur') ||
      desc.includes('hurt');

    const mentionsAggressive =
      type.includes('aggress') ||
      type.includes('bite') ||
      desc.includes('bark') ||
      desc.includes('growl') ||
      desc.includes('aggress');

    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    if (mentionsAggressive || type.includes('bite')) {
      riskLevel = 'high';
    } else if (mentionsInjury || type.includes('sick')) {
      riskLevel = 'medium';
    }

    // Confidence score between 0.82 and 0.94
    const confidence = parseFloat((0.82 + Math.random() * 0.12).toFixed(2));

    return {
      dogDetected: true,
      possibleInjury: mentionsInjury,
      injuryDescription: mentionsInjury
        ? 'Possible visible abrasion or trauma detected in preliminary visual sweep'
        : undefined,
      riskLevel,
      confidence,
      duplicateReportSuspected: false,
      analyzedAt: new Date().toISOString(),
      disclaimer: AI_DISCLAIMER_TEXT,
      isMock: true,
    };
  }
}

export const aiService: IAIService = new MockAIService();
