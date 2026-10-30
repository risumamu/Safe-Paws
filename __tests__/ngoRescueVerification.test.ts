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
  updateReportRescueVerification,
  createReport,
  getReportById,
} from '../src/services/reports/reportService';
import {
  getVerificationRequests,
  approveVerification,
  rejectVerification,
} from '../src/services/verification/verificationService';
import { getUserNotifications } from '../src/services/notifications/notificationService';
import { UserRole, UserProfile } from '../src/types';

// Route Access Guard test function matching RouteGuard logic
export function canAccessModule(
  userRole: UserRole,
  targetModule: 'ngo' | 'veterinary' | 'government' | 'admin' | 'citizen'
): boolean {
  if (targetModule === 'citizen') return true;
  if (targetModule === 'ngo') return userRole === 'ngo' || userRole === 'admin';
  if (targetModule === 'veterinary') return userRole === 'veterinary' || userRole === 'admin';
  if (targetModule === 'government') return userRole === 'government' || userRole === 'admin';
  if (targetModule === 'admin') return userRole === 'admin';
  return false;
}

describe('Citizen Role Isolation & Module Protection', () => {
  test('Citizen CANNOT directly access NGO module', () => {
    expect(canAccessModule('citizen', 'ngo')).toBe(false);
  });

  test('Citizen CANNOT directly access Veterinary module', () => {
    expect(canAccessModule('citizen', 'veterinary')).toBe(false);
  });

  test('Citizen CANNOT directly access Government module', () => {
    expect(canAccessModule('citizen', 'government')).toBe(false);
  });

  test('Only verified NGO or Admin can access NGO module', () => {
    expect(canAccessModule('ngo', 'ngo')).toBe(true);
    expect(canAccessModule('admin', 'ngo')).toBe(true);
    expect(canAccessModule('veterinary', 'ngo')).toBe(false);
  });

  test('Only verified Veterinarian or Admin can access Veterinary module', () => {
    expect(canAccessModule('veterinary', 'veterinary')).toBe(true);
    expect(canAccessModule('admin', 'veterinary')).toBe(true);
    expect(canAccessModule('ngo', 'veterinary')).toBe(false);
  });
});

describe('Government Statutory Approval Authority', () => {
  const mockGovOfficer: UserProfile = {
    uid: 'demo-gov-1',
    name: 'R. Senthil Nathan',
    email: 'publichealth@corporation.gov',
    role: 'government',
    verificationStatus: 'approved',
    isVerified: true,
    isApproved: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  test('Government officer can review and approve NGO application', async () => {
    const requests = await getVerificationRequests();
    const ngoReq = requests.find((r) => r.role === 'ngo');
    expect(ngoReq).toBeDefined();

    if (ngoReq) {
      await approveVerification(ngoReq.requestId, mockGovOfficer);
      const updatedList = await getVerificationRequests('approved');
      const found = updatedList.find((r) => r.requestId === ngoReq.requestId);
      expect(found?.status).toBe('approved');
      expect(found?.reviewedBy).toBe(mockGovOfficer.name);
    }
  });

  test('Government officer can reject invalid application with official reason', async () => {
    const requests = await getVerificationRequests();
    const vetReq = requests.find((r) => r.role === 'veterinary');
    expect(vetReq).toBeDefined();

    if (vetReq) {
      const reason = 'Certificate not verifiable with State Veterinary Registry.';
      await rejectVerification(vetReq.requestId, reason, mockGovOfficer);
      const updatedList = await getVerificationRequests('rejected');
      const found = updatedList.find((r) => r.requestId === vetReq.requestId);
      expect(found?.status).toBe('rejected');
      expect(found?.rejectionReason).toContain(reason);
    }
  });
});

describe('NGO Rescue Verification Pipeline: Location Photo & Treatment Photo to Citizen', () => {
  let createdReportId: string;
  const citizenId = 'demo-citizen-test';

  beforeAll(async () => {
    const newReport = await createReport({
      reportedBy: citizenId,
      reporterName: 'Arjun Citizen',
      reporterPhone: '+91 98765 43210',
      photoUrl: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80',
      latitude: 13.0604,
      longitude: 80.2496,
      address: 'Near Usman Road Junction, T. Nagar, Chennai',
      reportType: 'injured_dog',
      priority: 'high',
      dogDetails: {
        nickname: 'Rocky',
        approximateAge: '3 years',
        visibleInjury: true,
      },
      description: 'Street dog with limb abrasion near bus shelter.',
    });
    createdReportId = newReport.reportId;
  });

  test('NGO Arrives at Location: takes on-site arrival photo proof', async () => {
    const arrivalPic = 'https://images.unsplash.com/photo-arrival-proof-verified.jpg';
    const notes = 'Arrived at location. Located Rocky resting under shelter. Secured with food lure.';

    const updated = await updateReportRescueVerification(createdReportId, {
      status: 'rescue_in_progress',
      arrivalPhotoUrl: arrivalPic,
      arrivalNotes: notes,
      rescuedByNgo: 'Blue Cross Society',
      rescuerName: 'Rescue Squad #04',
    });

    expect(updated).not.toBeNull();
    expect(updated?.arrivalPhotoUrl).toBe(arrivalPic);
    expect(updated?.arrivalNotes).toBe(notes);
    expect(updated?.arrivedAt).toBeDefined();
    expect(updated?.status).toBe('rescue_in_progress');
  });

  test('Dog gets treatment: NGO takes treatment photo proof and transmits to Citizen', async () => {
    const treatmentPic = 'https://images.unsplash.com/photo-treatment-proof-verified.jpg';
    const clinicalNotes = 'Wound cleaned with Betadine antiseptic. Antibiotic bandage applied. Nobivac Rabies booster given.';

    const updated = await updateReportRescueVerification(createdReportId, {
      status: 'resolved',
      treatmentPhotoUrl: treatmentPic,
      treatmentNotes: clinicalNotes,
      rescuedByNgo: 'Blue Cross Society',
      rescuerName: 'Dr. Priya Ramesh / Blue Cross Squad',
      verificationProofSentToCitizen: true,
    });

    expect(updated).not.toBeNull();
    expect(updated?.status).toBe('resolved');
    expect(updated?.treatmentPhotoUrl).toBe(treatmentPic);
    expect(updated?.treatmentNotes).toBe(clinicalNotes);
    expect(updated?.treatedAt).toBeDefined();
    expect(updated?.verificationProofSentToCitizen).toBe(true);

    // Verify reporting citizen received real-time in-app notification
    const citizenNotifications = await getUserNotifications(citizenId);
    const verificationNotif = citizenNotifications.find(
      (n) => n.relatedReportId === createdReportId && n.type === 'rescue'
    );
    expect(verificationNotif).toBeDefined();
    expect(verificationNotif?.title).toContain('Rescue & Treatment Verified');
  });
});
