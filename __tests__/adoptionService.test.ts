jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

const mockStorage: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => mockStorage[key] || null),
  setItem: jest.fn(async (key: string, val: string) => {
    mockStorage[key] = val;
  }),
  removeItem: jest.fn(async (key: string) => {
    delete mockStorage[key];
  }),
  clear: jest.fn(async () => {
    for (const k in mockStorage) delete mockStorage[k];
  }),
}));

import {
  getAdoptableDogs,
  submitAdoptionApplication,
  getAllAdoptionApplications,
  getUserAdoptionApplications,
  getAdoptionApplicationById,
  scheduleHomeVisit,
  approveAdoption,
  rejectAdoption,
} from '../src/services/adoption/adoptionService';
import { AdoptionApplication } from '../src/types';

describe('Adoption Service - Citizen Verification & NGO Triage', () => {
  beforeEach(async () => {
    for (const k in mockStorage) delete mockStorage[k];
  });

  it('fetches adoptable dogs with adoptionStatus available', async () => {
    const dogs = await getAdoptableDogs();
    expect(Array.isArray(dogs)).toBe(true);
    expect(dogs.length).toBeGreaterThan(0);
    const dog = dogs[0];
    expect(dog.dogId).toBeDefined();
    expect(dog.name).toBeDefined();
    expect(dog.adoptionStatus).toBe('available');
  });

  it('submits an adoption application with verified citizen identity and verified phone', async () => {
    const applicationData: Omit<
      AdoptionApplication,
      'applicationId' | 'status' | 'createdAt' | 'updatedAt'
    > = {
      dogId: 'dog-1',
      dogName: 'Bruno',
      applicantId: 'citizen-user-101',
      applicantName: 'Vikramaditya Sharma',
      email: 'vikram@safepaws.org',
      phone: '+91 98765 43210',
      isPhoneVerified: true,
      phoneOtpVerifiedAt: new Date().toISOString(),
      alternatePhone: '+91 98765 43211',
      citizenGovtIdType: 'aadhaar',
      citizenGovtIdNumber: 'XXXX-XXXX-8921',
      isCitizenVerified: true,
      applicantAge: 29,
      occupation: 'Software Engineer',
      monthlyPetBudget: '₹3,000 - ₹5,000 / month',
      address: 'Plot 42, Green Park Avenue',
      city: 'Chennai',
      homeType: 'independent_house',
      homeOwnership: 'owned',
      landlordPetPermission: true,
      hasSecureFencingOrNetting: true,
      familyMembersCount: 3,
      allFamilyMembersAgree: true,
      hoursAlonePerDay: '1 - 2 hours',
      hasOtherPets: false,
      experience: 'experienced',
      previousPetExperienceDetails: 'Grew up with adopted Indie dogs for 12 years.',
      reason: 'Looking for a loyal companion and loving family member.',
      emergencyContactName: 'Kavita Sharma',
      emergencyContactPhone: '+91 98765 00000',
      preferredVisitDate: '2026-11-05',
      preferredVisitTimeSlot: 'Morning (10 AM - 1 PM)',
      careCommitmentAgreed: true,
      notes: 'Ready for home check any weekday morning.',
    };

    const created = await submitAdoptionApplication(applicationData);
    expect(created).toBeDefined();
    expect(created.applicationId).toBeDefined();
    expect(created.status).toBe('pending');
    expect(created.isCitizenVerified).toBe(true);
    expect(created.isPhoneVerified).toBe(true);
    expect(created.citizenGovtIdType).toBe('aadhaar');

    // Retrieve by ID
    const fetched = await getAdoptionApplicationById(created.applicationId);
    expect(fetched).not.toBeNull();
    expect(fetched?.applicantName).toBe('Vikramaditya Sharma');

    // User applications
    const userApps = await getUserAdoptionApplications('citizen-user-101');
    expect(userApps.length).toBe(1);
    expect(userApps[0].applicationId).toBe(created.applicationId);
  });

  it('allows NGO coordinator to schedule a physical home verification visit', async () => {
    const applicationData: Omit<
      AdoptionApplication,
      'applicationId' | 'status' | 'createdAt' | 'updatedAt'
    > = {
      dogId: 'dog-2',
      dogName: 'Bella',
      applicantId: 'citizen-user-102',
      applicantName: 'Sunita Reddy',
      email: 'sunita@safepaws.org',
      phone: '+91 91234 56789',
      isPhoneVerified: true,
      citizenGovtIdType: 'voter_id',
      citizenGovtIdNumber: 'ABC1234567',
      isCitizenVerified: true,
      applicantAge: 34,
      address: 'Flat 402, Sunrise Towers',
      homeType: 'apartment',
      homeOwnership: 'rented',
      landlordPetPermission: true,
      hasSecureFencingOrNetting: true,
      allFamilyMembersAgree: true,
      hoursAlonePerDay: '3 - 4 hours',
      hasOtherPets: false,
      experience: 'some_experience',
      reason: 'Giving a rescue puppy a second chance.',
      careCommitmentAgreed: true,
    };

    const app = await submitAdoptionApplication(applicationData);

    // NGO schedules visit
    const visitDate = '2026-11-07 11:30 AM';
    const notes = 'Coordinator Rahul will inspect balcony safety netting.';
    await scheduleHomeVisit(app.applicationId, visitDate, notes);

    const updated = await getAdoptionApplicationById(app.applicationId);
    expect(updated).not.toBeNull();
    expect(updated?.status).toBe('home_visit_scheduled');
    expect(updated?.homeVisitDate).toBe(visitDate);
    expect(updated?.reviewerNotes).toContain('balcony safety netting');
  });

  it('allows NGO coordinator to approve adoption application', async () => {
    const applicationData: Omit<
      AdoptionApplication,
      'applicationId' | 'status' | 'createdAt' | 'updatedAt'
    > = {
      dogId: 'dog-1',
      dogName: 'Bruno',
      applicantId: 'citizen-user-103',
      applicantName: 'Ramesh Patel',
      email: 'ramesh@safepaws.org',
      phone: '+91 99887 76655',
      isPhoneVerified: true,
      citizenGovtIdType: 'passport',
      citizenGovtIdNumber: 'Z1234567',
      isCitizenVerified: true,
      applicantAge: 40,
      address: 'Villa 12, Palm Meadows',
      homeType: 'independent_house',
      allFamilyMembersAgree: true,
      hasOtherPets: false,
      experience: 'experienced',
      reason: 'Adopting companion dog.',
      careCommitmentAgreed: true,
    };

    const app = await submitAdoptionApplication(applicationData);
    await approveAdoption(app.applicationId, 'Home check verified and approved for adoption.', 'Hope For Paws NGO');

    const approved = await getAdoptionApplicationById(app.applicationId);
    expect(approved).not.toBeNull();
    expect(approved?.status).toBe('approved');
    expect(approved?.reviewerNotes).toContain('Home check verified');
    expect(approved?.reviewedByNgo).toBe('Hope For Paws NGO');
  });

  it('allows NGO coordinator to reject adoption with reason', async () => {
    const applicationData: Omit<
      AdoptionApplication,
      'applicationId' | 'status' | 'createdAt' | 'updatedAt'
    > = {
      dogId: 'dog-1',
      dogName: 'Bruno',
      applicantId: 'citizen-user-104',
      applicantName: 'Test Ineligible',
      email: 'ineligible@test.com',
      phone: '+91 90000 00000',
      isPhoneVerified: false,
      citizenGovtIdType: 'aadhaar',
      isCitizenVerified: false,
      applicantAge: 16,
      address: 'Unknown',
      homeType: 'apartment',
      allFamilyMembersAgree: false,
      hasOtherPets: false,
      experience: 'first_time',
      reason: 'Fun',
      careCommitmentAgreed: false,
    };

    const app = await submitAdoptionApplication(applicationData);
    await rejectAdoption(
      app.applicationId,
      'Applicant under 18 years old and family members do not consent.'
    );

    const rejected = await getAdoptionApplicationById(app.applicationId);
    expect(rejected).not.toBeNull();
    expect(rejected?.status).toBe('rejected');
    expect(rejected?.reviewerNotes).toContain('under 18 years old');
  });
});
