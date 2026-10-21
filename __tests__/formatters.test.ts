import {
  generateReportId,
  generateDogId,
  formatDate,
  formatDateTime,
  getReportTypeLabel,
  getStatusLabel,
  getPriorityLabel,
} from '../src/utils/formatters';

describe('SafePaws AI — Formatters & Identifiers Test Suite', () => {
  test('generateReportId formats correctly with 4-digit padding and year', () => {
    const id = generateReportId(5);
    const currentYear = new Date().getFullYear();
    expect(id).toBe(`SP-${currentYear}-0005`);
  });

  test('generateDogId formats correctly with SP-DOG prefix', () => {
    const id = generateDogId(42);
    expect(id).toBe('SP-DOG-0042');
  });

  test('formatDate handles valid ISO dates and returns formatted string', () => {
    const formatted = formatDate('2026-09-15T10:00:00Z');
    expect(formatted).toContain('2026');
    expect(formatted).toContain('Sep');
  });

  test('formatDate handles invalid or missing dates gracefully without crashing', () => {
    expect(formatDate(undefined)).toBe('N/A');
    expect(formatDate('')).toBe('N/A');
    expect(formatDate('invalid-date')).toBe('invalid-date');
  });

  test('getReportTypeLabel maps enum keys to human-readable strings', () => {
    expect(getReportTypeLabel('dog_bite')).toBe('Dog Bite Incident');
    expect(getReportTypeLabel('injured_dog')).toBe('Injured Dog');
    expect(getReportTypeLabel('stray_sighting')).toBe('Stray Dog Sighting');
    expect(getReportTypeLabel('rescue_required')).toBe('Rescue Required');
  });

  test('getStatusLabel correctly translates all report lifecycle statuses', () => {
    expect(getStatusLabel('submitted')).toBe('Submitted');
    expect(getStatusLabel('under_review')).toBe('Under Review');
    expect(getStatusLabel('rescue_in_progress')).toBe('Rescue in Progress');
    expect(getStatusLabel('resolved')).toBe('Resolved');
  });

  test('getPriorityLabel correctly maps priority tiers', () => {
    expect(getPriorityLabel('low')).toBe('Low Priority');
    expect(getPriorityLabel('medium')).toBe('Medium Priority');
    expect(getPriorityLabel('high')).toBe('High Priority');
    expect(getPriorityLabel('emergency')).toBe('Emergency');
  });
});
