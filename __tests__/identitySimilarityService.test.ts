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

import { compareDogIdentity } from '../src/services/ai/identitySimilarityService';
import { Dog } from '../src/types';

describe('AI Dog Image and Ear Tag ID Identity Matching Service', () => {
  const dummyRegisteredDog: Dog = {
    dogId: 'SP-DOG-0001',
    name: 'Bruno',
    breed: 'Indian Pariah Dog / Indie',
    gender: 'male',
    size: 'medium',
    age: 'Adult',
    color: 'Tan / Fawn',
    tagId: 'SP1025',
    qrCode: 'SP-QR-1025',
    vaccinationStatus: 'vaccinated',
    healthStatus: 'healthy',
    adoptionStatus: 'not_available',
    rescueStatus: 'not_needed',
    sterilizationStatus: true,
    latitude: 12.9716,
    longitude: 77.5946,
    address: 'Indiranagar, Bangalore',
    photoUrl: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1',
    description: 'Friendly neighborhood indie.',
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-10T10:00:00Z',
  };

  it('returns unable_to_verify if images are missing', async () => {
    const res = await compareDogIdentity({
      reportedImageUri: '',
      registeredImageUri: '',
      threshold: 70.0,
      registeredDog: dummyRegisteredDog,
    });

    expect(res.isPotentialMatch).toBe(false);
    expect(res.decision).toBe('unable_to_verify');
    expect(res.similarityScore).toBe(0);
  });

  it('identifies same-breed and visual traits as Potential Match (>= 70%)', async () => {
    const res = await compareDogIdentity({
      reportedImageUri: 'file:///mock/reported/indie.jpg',
      registeredImageUri: dummyRegisteredDog.photoUrl!,
      reportedBreed: 'Indian Pariah Dog / Indie',
      registeredBreed: dummyRegisteredDog.breed,
      threshold: 70.0,
      registeredDog: dummyRegisteredDog,
    });

    expect(res.threshold).toBe(70.0);
    expect(res.similarityScore).toBeGreaterThanOrEqual(70);
    expect(res.isPotentialMatch).toBe(true);
    expect(res.decision).toBe('potential_match');
    expect(res.summary).toContain('Potential Match');
    expect(res.registeredDog?.dogId).toBe('SP-DOG-0001');
  });

  it('flags different breeds as Different Dogs (< 70%)', async () => {
    const res = await compareDogIdentity({
      reportedImageUri: 'file:///mock/reported/pug.jpg',
      registeredImageUri: dummyRegisteredDog.photoUrl!,
      reportedBreed: 'Pug',
      registeredBreed: 'German Shepherd',
      threshold: 70.0,
      registeredDog: dummyRegisteredDog,
    });

    expect(res.threshold).toBe(70.0);
    expect(res.similarityScore).toBeLessThan(70);
    expect(res.isPotentialMatch).toBe(false);
    expect(res.decision).toBe('different_dogs');
    expect(res.summary).toContain('Different Dogs Detected');
  });

  it('respects a custom threshold parameter', async () => {
    // With a very high threshold of 90%, a 84% score will be deemed different dogs
    const res = await compareDogIdentity({
      reportedImageUri: 'file:///mock/reported/indie.jpg',
      registeredImageUri: dummyRegisteredDog.photoUrl!,
      reportedBreed: 'Indian Pariah Dog',
      registeredBreed: 'Indie Cross',
      threshold: 90.0,
      registeredDog: dummyRegisteredDog,
    });

    expect(res.threshold).toBe(90.0);
    expect(res.isPotentialMatch).toBe(res.similarityScore >= 90);
  });
});
