import AsyncStorage from '@react-native-async-storage/async-storage';
import { AIAnalysisResult, DogAnalysisReport } from '../../types';
import { IAIService, AI_DISCLAIMER_TEXT, SaveDogAnalysisPayload } from './aiTypes';

export { AI_DISCLAIMER_TEXT, IAIService };

const STORAGE_KEY = '@safepaws_dog_analysis_reports';

/**
 * Mock AI Service for SafePaws final-year project demonstration.
 * Produces structured, realistic computer vision predictions matching the
 * SafePaws AI specification when the FastAPI microservice is offline.
 */
export class MockAIService implements IAIService {
  private inMemoryReports: DogAnalysisReport[] = [];

  async analyzeDogImage(
    imageUri: string,
    context?: { description?: string; reportType?: string }
  ): Promise<AIAnalysisResult> {
    // Simulate realistic inference latency (0.8s - 1.2s)
    await new Promise((resolve) => setTimeout(resolve, 800));

    const desc = (context?.description || '').toLowerCase();
    const type = (context?.reportType || '').toLowerCase();
    const imageUriLower = (imageUri || '').toLowerCase();

    // Canine presence screening: reject stairs, balusters, furniture, rooms, keyboards, vehicles
    const nonDogKeywords = [
      'stair', 'step', 'railing', 'baluster', 'keyboard', 'laptop', 'cat', 'feline',
      'car', 'vehicle', 'human', 'person', 'document', 'room', 'wall', 'ceiling',
      'chair', 'table', 'desk', 'furniture', 'building', 'indoor'
    ];
    const hasNonDogCue = nonDogKeywords.some(k => desc.includes(k) || type.includes(k) || imageUriLower.includes(k));

    if (hasNonDogCue) {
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
        model_version: 'safepaws-mock-v1.4.0',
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

    // Determine estimated life stage per specification
    let ageGroupLabel = 'Adult';
    if (desc.includes('puppy') || desc.includes('pup') || type.includes('pup')) {
      ageGroupLabel = 'Puppy';
    } else if (desc.includes('senior') || desc.includes('old') || desc.includes('aged')) {
      ageGroupLabel = 'Senior';
    } else if (desc.includes('young') || desc.includes('adolescent')) {
      ageGroupLabel = 'Adolescent';
    }

    // Determine estimated coat color per specification
    let coatColourLabel = 'Brown and white';
    if (desc.includes('black')) {
      coatColourLabel = 'Black';
    } else if (desc.includes('white')) {
      coatColourLabel = 'White';
    } else if (desc.includes('golden')) {
      coatColourLabel = 'Golden';
    } else if (desc.includes('tan')) {
      coatColourLabel = 'Tan';
    } else if (desc.includes('grey') || desc.includes('gray')) {
      coatColourLabel = 'Grey';
    } else if (desc.includes('mixed') || desc.includes('multi')) {
      coatColourLabel = 'Mixed / multicolour';
    }

    // Determine breed per specification
    let breedLabel = 'Indian Pariah-type';
    if (desc.includes('labrador')) {
      breedLabel = 'Recognised breed (Labrador mix)';
    } else if (desc.includes('spitz')) {
      breedLabel = 'Recognised breed (Indian Spitz mix)';
    } else if (desc.includes('cross') || desc.includes('mix')) {
      breedLabel = 'Mixed breed / other';
    }

    const overallConfidence = parseFloat((0.82 + Math.random() * 0.08).toFixed(2));

    return {
      breed: {
        label: breedLabel,
        confidence: 0.84,
        notes: 'Phenotypic match for indigenous Desi / Pariah canine lineage.',
      },
      age_group: {
        label: ageGroupLabel,
        confidence: 0.79,
        notes: `Estimated ${ageGroupLabel.toLowerCase()} life stage.`,
      },
      coat_colour: {
        label: coatColourLabel,
        confidence: 0.91,
        notes: `Dominant pigmentation identified as ${coatColourLabel}.`,
      },
      visible_injury: {
        label: mentionsInjury ? 'Needs manual review' : 'No obvious trauma detected',
        confidence: mentionsInjury ? 0.68 : 0.84,
        notes: mentionsInjury
          ? 'Preliminary visual sweep flagged potential abrasion or reporter noted injury.'
          : 'External coat appears intact in current frame.',
      },
      model_version: 'safepaws-cv-pipeline-v1.3.0',
      needs_review: mentionsInjury,
      uncertainty_warning: undefined,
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
      modelVersion: payload.modelVersion || 'safepaws-cv-pipeline-v1.3.0',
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
      // Fallback to inMemory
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
