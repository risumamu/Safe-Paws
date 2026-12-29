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
  jest.setTimeout(30000);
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

  test('mockAiService recognizes Dachshund (dash dog / sausage dog) without server connection', async () => {
    const result = await mockAiService.analyzeDogImage('file:///C:/Users/Friend/Desktop/dash_dog.jpg', {
      description: 'Found a small dash dog near the park',
      reportType: 'stray_sighting',
    });

    expect(result.dogDetected).toBe(true);
    expect(result.breed.label).toBe('Dachshund');
    expect(result.breed.confidence).toBeGreaterThanOrEqual(0.9);
  });

  test('mockAiService does not falsely reject photos containing "Desktop", "laptop" or "step" in the URI path', async () => {
    const result = await mockAiService.analyzeDogImage('file:///C:/Users/User/Desktop/projects/step_1/laptop_camera.jpg', {
      description: 'Friendly golden retriever walking with owner',
      reportType: 'stray_sighting',
    });

    expect(result.dogDetected).toBe(true);
    expect(result.breed.label).toBe('Golden Retriever');
  });

  test('mockAiService recognizes Indian indigenous breeds correctly', async () => {
    const rajaResult = await mockAiService.analyzeDogImage('file:///dog.jpg', {
      description: 'Slender white rajapalayam sight hound',
      reportType: 'stray_sighting',
    });
    expect(rajaResult.breed.label).toBe('Rajapalayam');

    const mudholResult = await mockAiService.analyzeDogImage('file:///dog.jpg', {
      description: 'Mudhol hound runner',
      reportType: 'stray_sighting',
    });
    expect(mudholResult.breed.label).toBe('Mudhol Hound');
  });

  test('mockAiService identifies Dachshund via base64 morphological aspect ratio', async () => {
    // Generate an elongated 160x100 JPEG header base64 data URI (aspect ratio 1.6)
    // JPEG header with SOF0 marker: height 100, width 160
    const sampleElongatedJpegHeader = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48,
      0x00, 0x48, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x64, 0x00, 0xa0, 0x03, 0x01, 0x11,
      0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xff, 0xd9,
    ]).toString('base64');
    const dataUri = `data:image/jpeg;base64,${sampleElongatedJpegHeader}`;

    const result = await mockAiService.analyzeDogImage(dataUri, {
      description: 'Low-slung brown hound on lawn',
      reportType: 'stray_sighting',
    });

    expect(result.dogDetected).toBe(true);
    expect(result.breed.label).toBe('Dachshund');
    expect(result.breed.confidence).toBeGreaterThanOrEqual(0.9);
  });
});
