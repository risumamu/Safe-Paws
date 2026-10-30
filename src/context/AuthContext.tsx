import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  sendEmailVerification,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { UserProfile, UserRole, VerificationStatus } from '../types';
import { initializeLocalData } from '../services/storage/localStore';
import { submitVerificationRequest } from '../services/verification/verificationService';
import { syncCloudToLocal } from '../services/cloud/cloudSyncService';

export interface DemoProfileOption {
  key: string;
  label: string;
  role: UserRole;
  status: VerificationStatus;
  description: string;
  email: string;
  profile: UserProfile;
}

export const DEMO_PROFILES: Record<string, UserProfile> = {
  citizen_approved: {
    uid: 'demo-citizen-1',
    name: 'Arjun Kumar',
    email: 'arjun.citizen@safepaws.org',
    phone: '+91 98765 43210',
    role: 'citizen',
    verificationStatus: 'approved',
    isVerified: true,
    isApproved: true,
    city: 'Chennai',
    profileImage: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
  ngo_pending: {
    uid: 'demo-ngo-pending',
    name: 'Paws & Hope Animal Sanctuary',
    email: 'contact@pawsandhope.org',
    phone: '+91 98411 22334',
    role: 'ngo',
    verificationStatus: 'pending',
    isVerified: true,
    isApproved: false,
    organizationName: 'Paws & Hope Trust',
    ngoRegistrationNumber: 'REG/NGO/2024/9912A',
    ngoType: 'Rescue & Shelter',
    contactPerson: 'Sita Raman',
    district: 'Chennai',
    state: 'Tamil Nadu',
    profileImage: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-09-10T11:20:00Z',
    updatedAt: '2026-09-10T11:20:00Z',
  },
  ngo_approved: {
    uid: 'demo-ngo-1',
    name: 'Blue Cross Society',
    email: 'rescue@bluecross.org',
    phone: '+91 98400 11223',
    role: 'ngo',
    verificationStatus: 'approved',
    isVerified: true,
    isApproved: true,
    organizationName: 'Blue Cross Society',
    ngoRegistrationNumber: 'REG/NGO/1994/0014',
    ngoType: 'Animal Welfare & ABC Hospital',
    contactPerson: 'K. S. Narayanan',
    district: 'Chennai',
    state: 'Tamil Nadu',
    profileImage: 'https://images.unsplash.com/photo-1548767797-d8c844163c4c?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
  vet_pending: {
    uid: 'demo-vet-pending',
    name: 'Dr. Anand Ramanathan',
    email: 'dr.anand@carepawsclinic.com',
    phone: '+91 94443 88776',
    role: 'veterinary',
    verificationStatus: 'pending',
    isVerified: true,
    isApproved: false,
    doctorName: 'Dr. Anand Ramanathan',
    clinicName: 'CarePaws Veterinary Hospital',
    licenseNumber: 'VET-IND-2023-4581',
    veterinaryQualification: 'B.V.Sc & A.H.',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    profileImage: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-09-11T09:45:00Z',
    updatedAt: '2026-09-11T09:45:00Z',
  },
  vet_approved: {
    uid: 'demo-vet-1',
    name: 'Dr. Priya Ramesh',
    email: 'dr.priya@safepaws.org',
    phone: '+91 98412 34567',
    role: 'veterinary',
    verificationStatus: 'approved',
    isVerified: true,
    isApproved: true,
    doctorName: 'Dr. Priya Ramesh',
    clinicName: 'St. Francis Veterinary Clinic',
    licenseNumber: 'VET-TN-2022-8819',
    veterinaryQualification: 'M.V.Sc (Surgery & Radiology)',
    district: 'Chennai',
    state: 'Tamil Nadu',
    profileImage: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
  gov_pending: {
    uid: 'demo-gov-pending',
    name: 'K. Meenakshi Sundaram',
    email: 'k.meenakshi@chennaicorp.gov.in',
    phone: '+91 94451 00223',
    role: 'government',
    verificationStatus: 'pending',
    isVerified: true,
    isApproved: false,
    department: 'Municipal Health Directorate',
    designation: 'Assistant Health Officer',
    employeeId: 'GOV-MHC-7734',
    district: 'Chennai',
    state: 'Tamil Nadu',
    profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-09-12T15:30:00Z',
    updatedAt: '2026-09-12T15:30:00Z',
  },
  gov_approved: {
    uid: 'demo-gov-1',
    name: 'R. Senthil Nathan',
    email: 'publichealth@corporation.gov',
    phone: '+91 94440 99887',
    role: 'government',
    verificationStatus: 'approved',
    isVerified: true,
    isApproved: true,
    department: 'Municipal Health & Animal Control Dept',
    designation: 'Senior Zonal Officer',
    employeeId: 'GOV-SZO-1092',
    district: 'Chennai',
    state: 'Tamil Nadu',
    profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
  account_rejected: {
    uid: 'demo-ngo-rejected',
    name: 'Urban Animal Helpers',
    email: 'info@urbananimal.org',
    phone: '+91 97890 12345',
    role: 'ngo',
    verificationStatus: 'rejected',
    isVerified: true,
    isApproved: false,
    organizationName: 'Urban Animal Helpers Society',
    rejectionReason: 'The uploaded certificate is expired and does not match the official animal welfare board registry.',
    profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-08-20T10:00:00Z',
    updatedAt: '2026-08-22T14:00:00Z',
  },
  account_suspended: {
    uid: 'demo-vet-suspended',
    name: 'Dr. R. K. Varma',
    email: 'dr.varma@petcare.org',
    phone: '+91 98888 11111',
    role: 'veterinary',
    verificationStatus: 'suspended',
    isVerified: true,
    isApproved: false,
    clinicName: 'Varma Pet Clinic',
    licenseNumber: 'VET-SUS-0091',
    suspensionReason: 'Account suspended following regulatory compliance audit for unverified sterilization batch reporting.',
    profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-07-15T08:00:00Z',
    updatedAt: '2026-08-01T12:00:00Z',
  },
  admin: {
    uid: 'demo-admin-1',
    name: 'System SuperAdmin',
    email: 'admin@safepaws.org',
    phone: '+91 98888 00000',
    role: 'admin',
    verificationStatus: 'approved',
    isVerified: true,
    isApproved: true,
    profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
};

interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  password: string;
  // Citizen
  city?: string;
  // NGO
  organizationName?: string;
  ngoRegistrationNumber?: string;
  ngoType?: string;
  contactPerson?: string;
  district?: string;
  state?: string;
  certificateUrl?: string;
  officialIdUrl?: string;
  // Vet
  doctorName?: string;
  clinicName?: string;
  licenseNumber?: string;
  veterinaryQualification?: string;
  licenseDocUrl?: string;
  // Gov
  department?: string;
  designation?: string;
  employeeId?: string;
  authorizationDocUrl?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<UserProfile>;
  register: (data: RegisterPayload) => Promise<UserProfile>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  switchDemoProfile: (key: string) => Promise<UserProfile>;
  switchRole: (role: UserRole) => Promise<void>;
  refreshUserProfile: () => Promise<UserProfile | null>;
}

const AUTH_USER_STORAGE_KEY = 'safepaws_active_user';

const applyProfileOverrides = async (profile: UserProfile): Promise<UserProfile> => {
  try {
    const raw = await AsyncStorage.getItem('safepaws_profile_overrides');
    if (raw) {
      const overrides = JSON.parse(raw);
      if (overrides[profile.uid]) {
        return { ...profile, ...overrides[profile.uid] };
      }
    }
  } catch (e) {
    console.warn('Error reading profile overrides:', e);
  }
  return profile;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadInitialSession() {
      try {
        await initializeLocalData();
        const stored = await AsyncStorage.getItem(AUTH_USER_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          const active = await applyProfileOverrides(parsed);
          setUser(active);
        }
        // Trigger background cloud sync if connected
        syncCloudToLocal().catch(() => {});
      } catch (err) {
        console.warn('Error loading auth session:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadInitialSession();
  }, []);

  const login = async (email: string, pass: string): Promise<UserProfile> => {
    setIsLoading(true);
    const normalizedEmail = email.trim().toLowerCase();

    try {
      // 1. Firebase Auth when available
      if (isFirebaseConfigured) {
        try {
          const userCred = await signInWithEmailAndPassword(auth, normalizedEmail, pass);
          const uDoc = await getDoc(doc(db, 'users', userCred.user.uid));
            if (uDoc.exists()) {
              const profile = uDoc.data() as UserProfile;
              setUser(profile);
              await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(profile));
              return profile;
            } else {
              // Auto-provision cloud profile document if missing
              const profile: UserProfile = {
                uid: userCred.user.uid,
                name: userCred.user.displayName || email.split('@')[0],
                email: normalizedEmail,
                role: 'citizen',
                verificationStatus: 'approved',
                isVerified: true,
                isApproved: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };
              await setDoc(doc(db, 'users', userCred.user.uid), profile);
              setUser(profile);
              await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(profile));
              return profile;
            }
        } catch (fbErr: any) {
          // Normalize Firebase errors to user-friendly messages
          if (fbErr.code === 'auth/user-not-found' || fbErr.code === 'auth/invalid-credential' || fbErr.code === 'auth/wrong-password') {
            throw new Error('Invalid email or password. Please verify your credentials.');
          }
          if (fbErr.code === 'auth/invalid-email') {
            throw new Error('The email address provided is not properly formatted.');
          }
          if (fbErr.code === 'auth/user-disabled') {
            throw new Error('This account has been disabled. Please contact the administrator.');
          }
          if (fbErr.code === 'auth/too-many-requests') {
            throw new Error('Access to this account has been temporarily disabled due to many failed attempts. Try again later.');
          }
          // If offline or network issue, fallback to demo/local check
        }
      }

      // 2. Match against demo accounts
      for (const [key, profile] of Object.entries(DEMO_PROFILES)) {
        if (profile.email.toLowerCase() === normalizedEmail) {
          const active = await applyProfileOverrides(profile);
          setUser(active);
          await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(active));
          return active;
        }
      }

      // 3. Fallback for new local test user
      const fallbackUser: UserProfile = {
        uid: `user-${Date.now()}`,
        name: email.split('@')[0],
        email: normalizedEmail,
        role: 'citizen',
        verificationStatus: 'approved',
        isVerified: true,
        isApproved: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setUser(fallbackUser);
      await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(fallbackUser));
      return fallbackUser;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterPayload): Promise<UserProfile> => {
    setIsLoading(true);
    try {
      const isPrivileged = ['ngo', 'veterinary', 'government'].includes(data.role);
      const verificationStatus: VerificationStatus = isPrivileged ? 'pending' : 'approved';
      const isApproved = !isPrivileged;
      const now = new Date().toISOString();

      let uid = `usr-${Date.now()}`;

      if (isFirebaseConfigured) {
        try {
          const userCred = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
          uid = userCred.user.uid;
          await sendEmailVerification(userCred.user);
        } catch (fbErr: any) {
          if (fbErr.code === 'auth/email-already-in-use') {
            throw new Error('An account with this email address already exists.');
          }
          console.warn('Firebase registration notice:', fbErr);
        }
      }

      const newProfile: UserProfile = {
        uid,
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        role: data.role,
        verificationStatus,
        isVerified: !isPrivileged, // citizen email verification simulated/handled
        isApproved,
        city: data.city,
        organizationName: data.organizationName,
        ngoRegistrationNumber: data.ngoRegistrationNumber,
        ngoType: data.ngoType,
        contactPerson: data.contactPerson,
        district: data.district,
        state: data.state,
        certificateUrl: data.certificateUrl,
        officialIdUrl: data.officialIdUrl,
        doctorName: data.doctorName,
        clinicName: data.clinicName,
        licenseNumber: data.licenseNumber,
        veterinaryQualification: data.veterinaryQualification,
        licenseDocUrl: data.licenseDocUrl,
        department: data.department,
        designation: data.designation,
        employeeId: data.employeeId,
        authorizationDocUrl: data.authorizationDocUrl,
        createdAt: now,
        updatedAt: now,
      };

      if (isFirebaseConfigured) {
        try {
          await setDoc(doc(db, 'users', uid), newProfile);
        } catch (e) {
          console.warn('Firestore user doc write error:', e);
        }
      }

      // If privileged role, automatically submit a verification request
      if (isPrivileged) {
        const docsList: { title: string; url: string }[] = [];
        if (data.certificateUrl) docsList.push({ title: 'Registration Certificate', url: data.certificateUrl });
        if (data.licenseDocUrl) docsList.push({ title: 'Veterinary Council License', url: data.licenseDocUrl });
        if (data.authorizationDocUrl) docsList.push({ title: 'Government Authorization Letter', url: data.authorizationDocUrl });
        if (docsList.length === 0) {
          docsList.push({ title: 'Primary Registration Document', url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=400&q=80' });
        }

        await submitVerificationRequest({
          requestId: `req-${Date.now()}`,
          userId: uid,
          name: data.name,
          organizationName: data.organizationName || data.clinicName || data.department,
          role: data.role,
          registrationNumber: data.ngoRegistrationNumber || data.licenseNumber || data.employeeId || 'N/A',
          email: data.email,
          phone: data.phone,
          district: data.district,
          state: data.state,
          documents: docsList,
          status: 'pending',
          submittedAt: now,
        });
      }

      setUser(newProfile);
      await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(newProfile));
      return newProfile;
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    if (isFirebaseConfigured) {
      try {
        await sendPasswordResetEmail(auth, email.trim());
      } catch (err: any) {
        if (err.code === 'auth/user-not-found') {
          throw new Error('No registered account found with this email address.');
        }
        throw new Error('Unable to send password reset email. Please try again.');
      }
    } else {
      // Offline / demo simulation
      await new Promise((r) => setTimeout(r, 600));
    }
  };

  const resendVerificationEmail = async () => {
    if (isFirebaseConfigured && auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      if (isFirebaseConfigured) {
        await fbSignOut(auth).catch(() => {});
      }
      await AsyncStorage.removeItem(AUTH_USER_STORAGE_KEY);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const switchDemoProfile = async (key: string): Promise<UserProfile> => {
    const rawProfile = DEMO_PROFILES[key] || DEMO_PROFILES.citizen_approved;
    const profile = await applyProfileOverrides(rawProfile);
    setUser(profile);
    await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(profile));
    return profile;
  };

  const refreshUserProfile = async (): Promise<UserProfile | null> => {
    if (!user) return null;
    try {
      if (isFirebaseConfigured) {
        const uDoc = await getDoc(doc(db, 'users', user.uid));
        if (uDoc.exists()) {
          const fresh = uDoc.data() as UserProfile;
          setUser(fresh);
          await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(fresh));
          return fresh;
        }
      }
      return user;
    } catch {
      return user;
    }
  };

  const switchRole = async (role: UserRole) => {
    const key =
      role === 'ngo'
        ? 'ngo_approved'
        : role === 'veterinary'
        ? 'vet_approved'
        : role === 'government'
        ? 'gov_approved'
        : role === 'admin'
        ? 'admin'
        : 'citizen_approved';
    await switchDemoProfile(key);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        resetPassword,
        resendVerificationEmail,
        logout,
        switchDemoProfile,
        switchRole,
        refreshUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
