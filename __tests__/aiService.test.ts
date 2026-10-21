jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn(async (key: string) => store[key] || null),
    setItem: jest.fn(async (key: string, val: string) => {
      store[key] = val;
    }),
    removeItem: jest.fn(async (key: string) => {
      delete store[key];
    }),
    clear: jest.fn(async () => {
      store = {};
    }),
  };
});

import { mockAiService } from '../src/services/ai/mockAIService';
import { aiService, AI_DISCLAIMER_TEXT } from '../src/services/ai/aiService';

describe('SafePaws AI — AI Vision Screening Service Unit Tests', () => {
  test('mockAiService produces complete structured prediction object per specification', async () => {
    const result = await mockAiService.analyzeDogImage('file:///test_dog.jpg', {
      description: 'Healthy adult street dog resting near corner',
      reportType: 'stray_sighting',
    });

    // Verify structured response conforms to specification schema
    expect(result).toBeDefined();
    expect(result.breed).toBeDefined();
    expect(result.breed.label).toContain('Pariah');
    expect(result.breed.confidence).toBeGreaterThan(0.5);

    expect(result.age_group).toBeDefined();
    expect(result.age_group.label).toBe('Adult');

    expect(result.coat_colour).toBeDefined();
    expect(result.coat_colour.label).toBeDefined();

    expect(result.visible_injury).toBeDefined();
    expect(result.visible_injury.label).toBe('No obvious trauma detected');

    expect(result.model_version).toBeDefined();
    expect(result.disclaimer).toBe(AI_DISCLAIMER_TEXT);
    expect(result.isMock).toBe(true);
  });

  test('mockAiService flags injury when incident keywords are present', async () => {
    const result = await mockAiService.analyzeDogImage('file:///injured_dog.jpg', {
      description: 'Dog has a bleeding cut on its front leg',
      reportType: 'injured_dog',
    });

    expect(result.possibleInjury).toBe(true);
    expect(result.visible_injury.label).toBe('Needs manual review');
    expect(result.needs_review).toBe(true);
    expect(result.riskLevel).toBe('medium');
  });

  test('mockAiService classifies puppy life stage when puppy is mentioned in notes', async () => {
    const result = await mockAiService.analyzeDogImage('file:///puppy.jpg', {
      description: 'Small abandoned puppy crying near drain',
      reportType: 'rescue_required',
    });

    expect(result.age_group.label).toBe('Puppy');
    expect(result.age_group.confidence).toBeGreaterThan(0.7);
  });

  test('saveDogAnalysisReport saves confirmed attributes and tracks user corrections', async () => {
    const saved = await aiService.saveDogAnalysisReport({
      userId: 'test_user_456',
      imageUri: 'file:///dog.jpg',
      originalPredictions: {
        breed: { label: 'Indian Pariah-type', confidence: 0.84 },
        age_group: { label: 'Adult', confidence: 0.79 },
        coat_colour: { label: 'Brown', confidence: 0.88 },
      },
      confirmedAttributes: {
        breed: 'Indian Pariah-type',
        ageGroup: 'Puppy', // Corrected
        coatColour: 'Brown and white', // Corrected
        markings: 'White muzzle',
      },
      corrections: {
        breedCorrected: false,
        ageGroupCorrected: true,
        coatColourCorrected: true,
      },
      notes: 'Calm demeanor near shelter.',
      location: {
        latitude: 13.0827,
        longitude: 80.2707,
        address: 'Egmore High Rd, Chennai',
      },
    });

    expect(saved).toBeDefined();
    expect(saved.reportId).toMatch(/^SP-AR-/);
    expect(saved.confirmedAttributes.ageGroup).toBe('Puppy');
    expect(saved.corrections.ageGroupCorrected).toBe(true);
    expect(saved.corrections.breedCorrected).toBe(false);

    // Retrieve the saved report
    const retrieved = await aiService.getDogAnalysisReport(saved.reportId);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.reportId).toBe(saved.reportId);
    expect(retrieved?.confirmedAttributes.breed).toBe('Indian Pariah-type');

    // List saved reports
    const list = await aiService.listDogAnalysisReports();
    expect(list.length).toBeGreaterThan(0);
    expect(list.some((r) => r.reportId === saved.reportId)).toBe(true);
  });
});
