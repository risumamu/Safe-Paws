import { AIAnalysisResult } from '../../types';
import { IAIService, AI_DISCLAIMER_TEXT } from './aiTypes';
export { AI_DISCLAIMER_TEXT, IAIService };

/**
 * Mock AI Service for SafePaws final-year project demonstration.
 * Produces structured, realistic computer vision predictions matching the
 * SafePaws AI specification when the FastAPI microservice is offline.
 */
export class MockAIService implements IAIService {
  async analyzeDogImage(
    imageUri: string,
    context?: { description?: string; reportType?: string }
  ): Promise<AIAnalysisResult> {
    // Simulate realistic inference latency (1.0s - 1.5s)
    await new Promise((resolve) => setTimeout(resolve, 1200));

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

    // Determine estimated life stage
    let ageGroupLabel = 'Adult';
    if (desc.includes('puppy') || desc.includes('pup') || type.includes('pup')) {
      ageGroupLabel = 'Puppy';
    } else if (desc.includes('senior') || desc.includes('old') || desc.includes('aged')) {
      ageGroupLabel = 'Senior';
    } else if (desc.includes('young') || desc.includes('adolescent')) {
      ageGroupLabel = 'Young';
    }

    // Determine estimated coat color
    let coatColourLabel = 'Brown and white';
    if (desc.includes('black')) {
      coatColourLabel = 'Black';
    } else if (desc.includes('white')) {
      coatColourLabel = 'White';
    } else if (desc.includes('golden') || desc.includes('tan')) {
      coatColourLabel = 'Golden';
    } else if (desc.includes('grey') || desc.includes('gray')) {
      coatColourLabel = 'Grey';
    }

    const overallConfidence = parseFloat((0.82 + Math.random() * 0.10).toFixed(2));

    return {
      breed: {
        label: 'Indian Pariah Dog / mixed breed',
        confidence: 0.84,
        notes: 'Phenotypic match for indigenous Desi / Pariah crossbreed.',
      },
      age_group: {
        label: ageGroupLabel,
        confidence: 0.78,
        notes: `Estimated ${ageGroupLabel.toLowerCase()} life stage.`,
      },
      coat_colour: {
        label: coatColourLabel,
        confidence: 0.92,
        notes: `Dominant pigmentation identified as ${coatColourLabel}.`,
      },
      visible_injury: {
        label: mentionsInjury ? 'Needs manual review' : 'No obvious trauma detected',
        confidence: mentionsInjury ? 0.68 : 0.84,
        notes: mentionsInjury
          ? 'Preliminary visual sweep flagged potential abrasion or reporter noted injury.'
          : 'External coat appears intact in current frame.',
      },
      model_version: 'development-model-v1.2',
      needs_review: mentionsInjury,
      image_quality: {
        is_acceptable: true,
        sharpness_score: 0.82,
        brightness_score: 0.65,
        lighting: 'normal',
        warnings: [],
      },
      dogDetected: true,
      possibleInjury: mentionsInjury,
      injuryDescription: mentionsInjury
        ? 'Possible visible abrasion or trauma detected in preliminary visual sweep'
        : undefined,
      riskLevel,
      confidence: overallConfidence,
      duplicateReportSuspected: false,
      analyzedAt: new Date().toISOString(),
      disclaimer: AI_DISCLAIMER_TEXT,
      isMock: true,
    };
  }
}

export const mockAiService: IAIService = new MockAIService();
