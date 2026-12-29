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
import { aiService } from '../src/services/ai/aiService';

describe('SafePaws AI — 10-Scenario Breed & Mixed-Breed Classification', () => {
  jest.setTimeout(30000);

  test('1. Purebred Pomeranian', async () => {
    const res = await mockAiService.analyzeDogImage('file:///pom.jpg', {
      description: 'Fluffy orange Pomeranian dog',
      reportType: 'stray_sighting',
    });
    expect(res.dogDetected).toBe(true);
    expect(res.breed_type).toBe('purebred');
    expect(res.breed.label).toBe('Pomeranian');
    expect(res.parent_breeds).toEqual([]);
    // Must not fabricate unrelated secondary breeds like Indian Pariah / German Shepherd
    expect(res.breed_predictions?.length).toBe(1);
  });

  test('2. Purebred German Shepherd', async () => {
    const res = await mockAiService.analyzeDogImage('file:///gsd.jpg', {
      description: 'Alert German Shepherd standing near gate',
      reportType: 'stray_sighting',
    });
    expect(res.dogDetected).toBe(true);
    expect(res.breed_type).toBe('purebred');
    expect(res.breed.label).toBe('German Shepherd');
    expect(res.parent_breeds).toEqual([]);
  });

  test('3. Indian Pariah Dog / Indie', async () => {
    const res = await mockAiService.analyzeDogImage('file:///indie.jpg', {
      description: 'Calm Indian Pariah Dog resting near tea shop',
      reportType: 'stray_sighting',
    });
    expect(res.dogDetected).toBe(true);
    expect(res.breed_type).toBe('purebred');
    expect(res.breed.label).toBe('Indian Pariah Dog / Indie');
  });

  test('4. Labrador × German Shepherd mix', async () => {
    const res = await mockAiService.analyzeDogImage('file:///lab_gsd.jpg', {
      description: 'Labrador × German Shepherd mix spotted near park',
      reportType: 'stray_sighting',
    });
    expect(res.dogDetected).toBe(true);
    expect(res.breed_type).toBe('mixed_breed');
    expect(res.parent_breeds_unknown).toBe(false);
    expect(res.parent_breeds?.map((p) => p.breed)).toEqual(
      expect.arrayContaining(['Labrador Retriever', 'German Shepherd'])
    );
    expect(res.breed.label).toContain('Mixed Breed');
  });

  test('5. Pomeranian × Spitz mix', async () => {
    const res = await mockAiService.analyzeDogImage('file:///pom_spitz.jpg', {
      description: 'Small white Pomeranian x Spitz cross',
      reportType: 'stray_sighting',
    });
    expect(res.dogDetected).toBe(true);
    expect(res.breed_type).toBe('mixed_breed');
    expect(res.parent_breeds_unknown).toBe(false);
    expect(res.parent_breeds?.map((p) => p.breed)).toEqual(
      expect.arrayContaining(['Pomeranian', 'Indian Spitz'])
    );
  });

  test('6. Three-breed mixed dog', async () => {
    const res = await mockAiService.analyzeDogImage('file:///three_mix.jpg', {
      description: 'Labrador x German Shepherd x Beagle mixed breed',
      reportType: 'stray_sighting',
    });
    expect(res.dogDetected).toBe(true);
    expect(res.breed_type).toBe('mixed_breed');
    expect(res.parent_breeds?.length).toBe(3);
    expect(res.alternative_combinations?.length).toBeGreaterThanOrEqual(1);
  });

  test('7. Unknown mixed-breed dog', async () => {
    const res = await mockAiService.analyzeDogImage('file:///unknown_mix.jpg', {
      description: 'Unknown mixed breed dog near highway',
      reportType: 'stray_sighting',
    });
    expect(res.dogDetected).toBe(true);
    expect(res.breed_type).toBe('mixed_breed');
    expect(res.parent_breeds_unknown).toBe(true);
    expect(res.parent_breeds).toEqual([]);
    expect(res.breed.label).toBe('Mixed Breed – Parent Breeds Unknown');
  });

  test('8. Blurry or low-quality dog image', async () => {
    const res = await mockAiService.analyzeDogImage('file:///blurry.jpg', {
      description: 'Blurry low quality night photo of street dog',
      reportType: 'stray_sighting',
    });
    expect(res.breed_type).toBe('unknown');
    expect(res.breed.label).toBe('Breed Uncertain / Unknown Breed');
    expect(res.breed_predictions).toEqual([]);
    expect(res.image_quality?.is_acceptable).toBe(false);
    expect(res.needs_review).toBe(true);
  });

  test('9. Dog image with no reliable breed prediction', async () => {
    const res = await mockAiService.analyzeDogImage('file:///unreliable.jpg', {
      description: 'Unknown breed dog with no reliable cues',
      reportType: 'stray_sighting',
    });
    expect(res.breed_type).toBe('unknown');
    expect(res.breed.label).toBe('Breed Uncertain / Unknown Breed');
    expect(res.breed.confidence).toBe(0);
    expect(res.breed_predictions).toEqual([]);
  });

  test('10. Manual breed correction persists separately from original AI prediction', async () => {
    const original = await mockAiService.analyzeDogImage('file:///dog_orig.jpg', {
      description: 'Calm Indian Pariah Dog resting',
      reportType: 'stray_sighting',
    });

    const saved = await aiService.saveDogAnalysisReport({
      userId: 'citizen-test-01',
      imageUri: 'file:///dog_orig.jpg',
      originalPredictions: {
        breed: original.breed,
        age_group: original.age_group,
        coat_colour: original.coat_colour,
      },
      confirmedAttributes: {
        breed: 'Mixed Breed (Labrador Retriever × German Shepherd)',
        breedType: 'mixed_breed',
        parentBreeds: ['Labrador Retriever', 'German Shepherd'],
        ageGroup: original.age_group.label,
        coatColour: original.coat_colour.label,
      },
      corrections: {
        breedCorrected: true,
        ageGroupCorrected: false,
        coatColourCorrected: false,
      },
    });

    expect(saved.corrections.breedCorrected).toBe(true);
    expect(saved.confirmedAttributes.breedType).toBe('mixed_breed');
    expect(saved.confirmedAttributes.parentBreeds).toEqual(['Labrador Retriever', 'German Shepherd']);
    expect(saved.originalPredictions.breed.label).toBe('Indian Pariah Dog / Indie');
  });
});
