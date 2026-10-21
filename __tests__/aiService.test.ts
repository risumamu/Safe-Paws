jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

import { mockAiService } from '../src/services/ai/mockAIService';
import { AI_DISCLAIMER_TEXT } from '../src/services/ai/aiService';

describe('SafePaws AI — AI Vision Screening Service Unit Tests', () => {
  test('mockAiService produces complete structured prediction object per specification', async () => {
    const result = await mockAiService.analyzeDogImage('file:///test_dog.jpg', {
      description: 'Healthy adult street dog resting near corner',
      reportType: 'stray_sighting',
    });

    // Verify structured response conforms to Section 7 schema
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
});
