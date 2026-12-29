import {
  validateDogImageFile,
  filterDynamicBreedPredictions,
  getBreedPredictionsHeading,
  MAX_IMAGE_FILE_SIZE_BYTES,
} from '../src/utils/breedPredictions';
import { DEMO_TAGGED_DOG_URI } from '../src/data/demoDogAsset';

describe('SafePaws AI — File Validation & Dynamic 1–3 Breed Predictions', () => {
  test('High-confidence purebred returns ONLY 1 prediction', () => {
    const out = filterDynamicBreedPredictions(
      [
        { breed: 'Pomeranian', confidence: 96 },
        { breed: 'German Spitz', confidence: 3 },
        { breed: 'Papillon', confidence: 1 },
      ],
      'purebred'
    );
    expect(out).toEqual([{ breed: 'Pomeranian', confidence: 96 }]);
    expect(getBreedPredictionsHeading(out.length)).toBe('Breed Prediction');
  });

  test('Moderate-confidence purebred returns 2 predictions (drops weak 3rd)', () => {
    const out = filterDynamicBreedPredictions(
      [
        { breed: 'German Shepherd', confidence: 68 },
        { breed: 'Belgian Malinois', confidence: 24 },
        { breed: 'Siberian Husky', confidence: 5 },
      ],
      'purebred'
    );
    expect(out).toEqual([
      { breed: 'German Shepherd', confidence: 68 },
      { breed: 'Belgian Malinois', confidence: 24 },
    ]);
    expect(getBreedPredictionsHeading(out.length)).toBe('Breed Predictions (Top 2)');
  });

  test('Uncertain / multiple plausible breeds returns up to 3 predictions without normalizing to 100%', () => {
    const out = filterDynamicBreedPredictions(
      [
        { breed: 'Labrador Retriever', confidence: 48 },
        { breed: 'German Shepherd', confidence: 32 },
        { breed: 'Indian Pariah Dog / Indie', confidence: 15 },
      ],
      'mixed_breed'
    );
    expect(out).toEqual([
      { breed: 'Labrador Retriever', confidence: 48 },
      { breed: 'German Shepherd', confidence: 32 },
      { breed: 'Indian Pariah Dog / Indie', confidence: 15 },
    ]);
    expect(out.reduce((acc, p) => acc + p.confidence, 0)).toBe(95);
    expect(getBreedPredictionsHeading(out.length)).toBe('Breed Predictions (Top 3)');
  });

  test('Insufficient confidence or unknown breed returns empty array', () => {
    expect(
      filterDynamicBreedPredictions([{ breed: 'Beagle', confidence: 9 }], 'purebred')
    ).toEqual([]);
    expect(
      filterDynamicBreedPredictions([{ breed: 'Pomeranian', confidence: 90 }], 'unknown')
    ).toEqual([]);
  });

  test('Validates supported image formats (JPG, JPEG, PNG, WEBP)', () => {
    expect(validateDogImageFile({ name: 'dog.jpg', type: 'image/jpeg', size: 1024 }).valid).toBe(true);
    expect(validateDogImageFile({ name: 'dog.jpeg', type: 'image/jpg', size: 1024 }).valid).toBe(true);
    expect(validateDogImageFile({ name: 'dog.png', type: 'image/png', size: 2048 }).valid).toBe(true);
    expect(validateDogImageFile({ name: 'dog.webp', type: 'image/webp', size: 4096 }).valid).toBe(true);
  });

  test('Rejects invalid formats, empty files, and oversized files (> 10 MB)', () => {
    expect(validateDogImageFile({ name: 'notes.pdf', type: 'application/pdf', size: 500 }).valid).toBe(false);
    expect(validateDogImageFile({ name: 'anim.gif', type: 'image/gif', size: 500 }).valid).toBe(false);
    expect(validateDogImageFile({ name: 'empty.jpg', type: 'image/jpeg', size: 0 }).valid).toBe(false);
    const tooBig = validateDogImageFile({
      name: 'huge.png',
      type: 'image/png',
      size: MAX_IMAGE_FILE_SIZE_BYTES + 1024 * 1024,
    });
    expect(tooBig.valid).toBe(false);
    expect(tooBig.error).toContain('too large');
  });

  test('Designated demo dog asset exists and is a valid base64 image data URI', () => {
    expect(typeof DEMO_TAGGED_DOG_URI).toBe('string');
    expect(DEMO_TAGGED_DOG_URI.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(DEMO_TAGGED_DOG_URI.length).toBeGreaterThan(1000);
  });
});
