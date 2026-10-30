import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, updateDoc, setDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { UserProfile, VerificationStatus, VerificationRequest, UserRole } from '../../types';
import { logAuditAction } from '../audit/auditService';
import { getLocalRegisteredUsers, saveLocalRegisteredUsers } from '../storage/localStore';

const VERIFICATION_REQUESTS_KEY = 'safepaws_verification_requests';
const REGISTERED_USERS_KEY = 'safepaws_all_users';

const INITIAL_REQUESTS: VerificationRequest[] = [
  {
    requestId: 'req-ngo-01',
    userId: 'demo-ngo-pending',
    name: 'Paws & Hope Animal Sanctuary',
    organizationName: 'Paws & Hope Trust',
    role: 'ngo',
    registrationNumber: 'REG/NGO/2024/9912A',
    email: 'contact@pawsandhope.org',
    phone: '+91 98411 22334',
    district: 'Chennai',
    state: 'Tamil Nadu',
    documents: [
      { title: 'NGO Registration Certificate (80G)', url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=400&q=80' },
      { title: 'Trust Deed & Pan Card', url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=400&q=80' },
    ],
    status: 'pending',
    submittedAt: '2026-09-10T11:20:00.000Z',
  },
  {
    requestId: 'req-vet-01',
    userId: 'demo-vet-pending',
    name: 'Dr. Anand Ramanathan',
    organizationName: 'CarePaws Veterinary Hospital',
    role: 'veterinary',
    registrationNumber: 'VET-IND-2023-4581',
    email: 'dr.anand@carepawsclinic.com',
    phone: '+91 94443 88776',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    documents: [
      { title: 'State Veterinary Council License', url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80' },
      { title: 'B.V.Sc & A.H. Degree Certificate', url: 'https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?auto=format&fit=crop&w=400&q=80' },
    ],
    status: 'pending',
    submittedAt: '2026-09-11T09:45:00.000Z',
  },
  {
    requestId: 'req-gov-01',
    userId: 'demo-gov-pending',
    name: 'K. Meenakshi Sundaram',
    organizationName: 'Municipal Health Directorate',
    role: 'government',
    registrationNumber: 'GOV-MHC-7734',
    email: 'k.meenakshi@chennaicorp.gov.in',
    phone: '+91 94451 00223',
    district: 'Chennai',
    state: 'Tamil Nadu',
    documents: [
      { title: 'Official Government Authorization Letter', url: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?auto=format&fit=crop&w=400&q=80' },
      { title: 'Department ID Card', url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=400&q=80' },
    ],
    status: 'pending',
    submittedAt: '2026-09-12T15:30:00.000Z',
  },
  {
    requestId: 'req-ngo-02',
    userId: 'demo-ngo-rejected',
    name: 'Urban Animal Helpers',
    organizationName: 'Urban Animal Helpers Society',
    role: 'ngo',
    registrationNumber: 'REG/UAH/INVALID',
    email: 'info@urbananimal.org',
    phone: '+91 97890 12345',
    district: 'Madurai',
    state: 'Tamil Nadu',
    documents: [
      { title: 'Incomplete Registration Copy', url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=400&q=80' },
    ],
    status: 'rejected',
    rejectionReason: 'The uploaded certificate is expired and does not match the organization registration registry.',
    submittedAt: '2026-08-20T10:00:00.000Z',
    reviewedAt: '2026-08-22T14:00:00.000Z',
    reviewedBy: 'Admin Authority',
  },
  {
    requestId: 'req-vet-02',
    userId: 'demo-vet-suspended',
    name: 'Dr. R. K. Varma',
    organizationName: 'Varma Pet Clinic',
    role: 'veterinary',
    registrationNumber: 'VET-SUS-0091',
    email: 'dr.varma@petcare.org',
    phone: '+91 98888 11111',
    district: 'Salem',
    state: 'Tamil Nadu',
    documents: [
      { title: 'License Copy', url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80' },
    ],
    status: 'suspended',
    rejectionReason: 'Account suspended following regulatory compliance audit for unverified sterilization reporting.',
    submittedAt: '2026-07-15T08:00:00.000Z',
    reviewedAt: '2026-08-01T12:00:00.000Z',
    reviewedBy: 'Chief Veterinary Officer',
  },
];

export async function getVerificationRequests(statusFilter?: VerificationStatus): Promise<VerificationRequest[]> {
  try {
    if (isFirebaseConfigured) {
      let q = collection(db, 'verificationRequests');
      const snap = await getDocs(q);
      if (!snap.empty) {
        const items = snap.docs.map((d) => d.data() as VerificationRequest);
        return statusFilter ? items.filter((i) => i.status === statusFilter) : items;
      }
    }
  } catch (err) {
    console.warn('Firebase verification fetch notice:', err);
  }

  // Local fallback
  try {
    const raw = await AsyncStorage.getItem(VERIFICATION_REQUESTS_KEY);
    const list: VerificationRequest[] = raw ? JSON.parse(raw) : INITIAL_REQUESTS;
    return statusFilter ? list.filter((i) => i.status === statusFilter) : list;
  } catch (err) {
    console.warn('Local verification fetch error:', err);
    return INITIAL_REQUESTS;
  }
}

export async function submitVerificationRequest(request: VerificationRequest): Promise<void> {
  try {
    if (isFirebaseConfigured) {
      await setDoc(doc(db, 'verificationRequests', request.requestId), request);
    }
  } catch (err) {
    console.warn('Firebase submit verification request notice:', err);
  }

  // Save locally
  try {
    const raw = await AsyncStorage.getItem(VERIFICATION_REQUESTS_KEY);
    const list: VerificationRequest[] = raw ? JSON.parse(raw) : INITIAL_REQUESTS;
    const existingIndex = list.findIndex((r) => r.requestId === request.requestId || r.userId === request.userId);
    if (existingIndex >= 0) {
      list[existingIndex] = request;
    } else {
      list.unshift(request);
    }
    await AsyncStorage.setItem(VERIFICATION_REQUESTS_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('Local submit verification request error:', err);
  }
}

export async function approveVerification(
  requestId: string,
  reviewer: UserProfile
): Promise<void> {
  const now = new Date().toISOString();

  // Update in local store
  const raw = await AsyncStorage.getItem(VERIFICATION_REQUESTS_KEY);
  const list: VerificationRequest[] = raw ? JSON.parse(raw) : INITIAL_REQUESTS;
  const targetReq = list.find((r) => r.requestId === requestId);
  if (targetReq) {
    targetReq.status = 'approved';
    targetReq.reviewedAt = now;
    targetReq.reviewedBy = reviewer.name;
    await AsyncStorage.setItem(VERIFICATION_REQUESTS_KEY, JSON.stringify(list));

    // Update local profile overrides in AsyncStorage so login & session immediately reflect approved status
    try {
      const overridesStr = await AsyncStorage.getItem('safepaws_profile_overrides');
      const overrides = overridesStr ? JSON.parse(overridesStr) : {};
      overrides[targetReq.userId] = {
        verificationStatus: 'approved',
        isApproved: true,
        verifiedBy: reviewer.name,
        verifiedAt: now,
      };
      await AsyncStorage.setItem('safepaws_profile_overrides', JSON.stringify(overrides));
    } catch (e) {
      console.warn('Could not save profile overrides:', e);
    }

    // Update registered user account in safepaws_registered_users so future logins authenticate directly as approved
    try {
      const users = await getLocalRegisteredUsers();
      const idx = users.findIndex(
        (u) => u.uid === targetReq.userId || (targetReq.email && u.email.toLowerCase() === targetReq.email.toLowerCase())
      );
      if (idx !== -1) {
        users[idx].profile.verificationStatus = 'approved';
        users[idx].profile.isApproved = true;
        users[idx].profile.isVerified = true;
        users[idx].profile.verifiedBy = reviewer.name;
        users[idx].profile.verifiedAt = now;
        await saveLocalRegisteredUsers(users);
      }
    } catch (e) {
      console.warn('Could not update registered user store:', e);
    }

    // Also update target user document in Firebase if configured
    if (isFirebaseConfigured) {
      try {
        await updateDoc(doc(db, 'verificationRequests', requestId), {
          status: 'approved',
          reviewedAt: now,
          reviewedBy: reviewer.name,
        });
        await updateDoc(doc(db, 'users', targetReq.userId), {
          verificationStatus: 'approved',
          isApproved: true,
          verifiedBy: reviewer.name,
          verifiedAt: now,
        });
      } catch (e) {
        console.warn('Firebase approval sync error:', e);
      }
    }

    // Log to Audit Trail
    await logAuditAction(
      reviewer.uid,
      reviewer.name,
      reviewer.role,
      targetReq.role === 'ngo'
        ? 'NGO_APPROVED'
        : targetReq.role === 'veterinary'
        ? 'VET_APPROVED'
        : 'GOV_APPROVED',
      targetReq.userId,
      'user',
      `Approved ${targetReq.organizationName || targetReq.name} credentials (ID: ${targetReq.registrationNumber})`
    );
  }
}

export async function rejectVerification(
  requestId: string,
  reason: string,
  reviewer: UserProfile
): Promise<void> {
  const now = new Date().toISOString();

  const raw = await AsyncStorage.getItem(VERIFICATION_REQUESTS_KEY);
  const list: VerificationRequest[] = raw ? JSON.parse(raw) : INITIAL_REQUESTS;
  const targetReq = list.find((r) => r.requestId === requestId);
  if (targetReq) {
    targetReq.status = 'rejected';
    targetReq.rejectionReason = reason;
    targetReq.reviewedAt = now;
    targetReq.reviewedBy = reviewer.name;
    await AsyncStorage.setItem(VERIFICATION_REQUESTS_KEY, JSON.stringify(list));

    // Update local profile overrides in AsyncStorage
    try {
      const overridesStr = await AsyncStorage.getItem('safepaws_profile_overrides');
      const overrides = overridesStr ? JSON.parse(overridesStr) : {};
      overrides[targetReq.userId] = {
        verificationStatus: 'rejected',
        isApproved: false,
        rejectionReason: reason,
        reviewedBy: reviewer.name,
        reviewedAt: now,
      };
      await AsyncStorage.setItem('safepaws_profile_overrides', JSON.stringify(overrides));
    } catch (e) {
      console.warn('Could not save rejection profile override:', e);
    }

    try {
      const users = await getLocalRegisteredUsers();
      const idx = users.findIndex(
        (u) => u.uid === targetReq.userId || (targetReq.email && u.email.toLowerCase() === targetReq.email.toLowerCase())
      );
      if (idx !== -1) {
        users[idx].profile.verificationStatus = 'rejected';
        users[idx].profile.isApproved = false;
        users[idx].profile.rejectionReason = reason;
        users[idx].profile.verifiedBy = reviewer.name;
        users[idx].profile.verifiedAt = now;
        await saveLocalRegisteredUsers(users);
      }
    } catch (e) {
      console.warn('Could not update registered user store:', e);
    }

    if (isFirebaseConfigured) {
      try {
        await updateDoc(doc(db, 'verificationRequests', requestId), {
          status: 'rejected',
          rejectionReason: reason,
          reviewedAt: now,
          reviewedBy: reviewer.name,
        });
        await updateDoc(doc(db, 'users', targetReq.userId), {
          verificationStatus: 'rejected',
          rejectionReason: reason,
        });
      } catch (e) {
        console.warn('Firebase reject sync error:', e);
      }
    }

    await logAuditAction(
      reviewer.uid,
      reviewer.name,
      reviewer.role,
      targetReq.role === 'ngo'
        ? 'NGO_REJECTED'
        : targetReq.role === 'veterinary'
        ? 'VET_REJECTED'
        : 'GOV_REJECTED',
      targetReq.userId,
      'user',
      `Application rejected. Reason: ${reason}`
    );
  }
}

export async function requestAdditionalDocuments(
  requestId: string,
  notes: string,
  reviewer: UserProfile
): Promise<void> {
  const now = new Date().toISOString();

  const raw = await AsyncStorage.getItem(VERIFICATION_REQUESTS_KEY);
  const list: VerificationRequest[] = raw ? JSON.parse(raw) : INITIAL_REQUESTS;
  const targetReq = list.find((r) => r.requestId === requestId);
  if (targetReq) {
    targetReq.rejectionReason = `Additional Documents Required: ${notes}`;
    await AsyncStorage.setItem(VERIFICATION_REQUESTS_KEY, JSON.stringify(list));

    await logAuditAction(
      reviewer.uid,
      reviewer.name,
      reviewer.role,
      'DOCUMENT_REQUESTED',
      targetReq.userId,
      'user',
      `Requested additional documents: ${notes}`
    );
  }
}

export async function suspendAccount(
  requestId: string,
  reason: string,
  reviewer: UserProfile
): Promise<void> {
  const now = new Date().toISOString();

  const raw = await AsyncStorage.getItem(VERIFICATION_REQUESTS_KEY);
  const list: VerificationRequest[] = raw ? JSON.parse(raw) : INITIAL_REQUESTS;
  const targetReq = list.find((r) => r.requestId === requestId);
  if (targetReq) {
    targetReq.status = 'suspended';
    targetReq.rejectionReason = reason;
    targetReq.reviewedAt = now;
    targetReq.reviewedBy = reviewer.name;
    await AsyncStorage.setItem(VERIFICATION_REQUESTS_KEY, JSON.stringify(list));

    if (isFirebaseConfigured) {
      try {
        await updateDoc(doc(db, 'verificationRequests', requestId), {
          status: 'suspended',
          rejectionReason: reason,
        });
        await updateDoc(doc(db, 'users', targetReq.userId), {
          verificationStatus: 'suspended',
          suspensionReason: reason,
        });
      } catch (e) {
        console.warn('Firebase suspension error:', e);
      }
    }

    await logAuditAction(
      reviewer.uid,
      reviewer.name,
      reviewer.role,
      'ACCOUNT_SUSPENDED',
      targetReq.userId,
      'user',
      `Suspended account for reason: ${reason}`
    );
  }
}
