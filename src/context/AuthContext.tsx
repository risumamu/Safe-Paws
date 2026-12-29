import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  sendEmailVerification,
} from 'firebase/auth';
import { doc, getDoc, setDoc, query, collection, where, getDocs } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import {
  UserProfile,
  UserRole,
  VerificationStatus,
  RegisteredUserAccount,
  VerificationDocumentItem,
} from '../types';
import {
  initializeLocalData,
  findLocalRegisteredUser,
  addLocalRegisteredUser,
} from '../services/storage/localStore';
import { submitVerificationRequest } from '../services/verification/verificationService';
import { syncCloudToLocal } from '../services/cloud/cloudSyncService';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';

export interface DemoProfileOption {
  key: string;
  label: string;
  role: UserRole;
  status: VerificationStatus;
  description: string;
  email: string;
  profile: UserProfile;
}

const DEV_CITIZEN_PROFILE: UserProfile = {
  uid: 'developer-citizen-1',
  name: "developer's citizen profile",
  email: 'citizen@safepaws.org',
  phone: '+91 98765 43210',
  role: 'citizen',
  verificationStatus: 'approved',
  isVerified: true,
  isApproved: true,
  city: 'Chennai',
  homeAddress: 'Anna Nagar, Chennai, Tamil Nadu',
  homeLatitude: 13.0827,
  homeLongitude: 80.2707,
  profileImage: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
  createdAt: '2026-08-01T00:00:00Z',
  updatedAt: '2026-08-01T00:00:00Z',
};

const DEV_NGO_PROFILE: UserProfile = {
  uid: 'developer-ngo-1',
  name: "developer's ngo profile",
  email: 'ngo@safepaws.org',
  phone: '+91 98400 11223',
  role: 'ngo',
  verificationStatus: 'approved',
  isVerified: true,
  isApproved: true,
  organizationName: 'SafePaws Rescue & Shelter Society',
  ngoRegistrationNumber: 'REG/NGO/2026/001',
  ngoType: 'Rescue & Shelter',
  contactPerson: "developer's ngo profile",
  district: 'Chennai',
  state: 'Tamil Nadu',
  profileImage: 'https://images.unsplash.com/photo-1548767797-d8c844163c4c?auto=format&fit=crop&w=200&q=80',
  createdAt: '2026-08-01T00:00:00Z',
  updatedAt: '2026-08-01T00:00:00Z',
};

const DEV_VET_PROFILE: UserProfile = {
  uid: 'developer-vet-1',
  name: "developer's veterinary profile",
  email: 'vet@safepaws.org',
  phone: '+91 98412 34567',
  role: 'veterinary',
  verificationStatus: 'approved',
  isVerified: true,
  isApproved: true,
  doctorName: "developer's veterinary profile",
  clinicName: 'SafePaws Clinic & Surgery Hospital',
  licenseNumber: 'VET-TN-2026-9921',
  veterinaryQualification: 'M.V.Sc (Surgery & Radiology)',
  district: 'Chennai',
  state: 'Tamil Nadu',
  profileImage: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80',
  createdAt: '2026-08-01T00:00:00Z',
  updatedAt: '2026-08-01T00:00:00Z',
};

const DEV_GOV_PROFILE: UserProfile = {
  uid: 'developer-gov-1',
  name: "developer's government profile",
  email: 'gov@safepaws.org',
  phone: '+91 94440 99887',
  role: 'government',
  verificationStatus: 'approved',
  isVerified: true,
  isApproved: true,
  department: 'Municipal Safety & Animal Control Directorate',
  designation: 'Chief Municipal Health Officer',
  employeeId: 'GOV-MHO-2026',
  district: 'Chennai',
  state: 'Tamil Nadu',
  profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
  createdAt: '2026-08-01T00:00:00Z',
  updatedAt: '2026-08-01T00:00:00Z',
};

export const DEMO_PROFILES: Record<string, UserProfile> = {
  developer_citizen: DEV_CITIZEN_PROFILE,
  developer_ngo: DEV_NGO_PROFILE,
  developer_vet: DEV_VET_PROFILE,
  developer_gov: DEV_GOV_PROFILE,
  citizen_approved: DEV_CITIZEN_PROFILE,
  ngo_approved: DEV_NGO_PROFILE,
  vet_approved: DEV_VET_PROFILE,
  gov_approved: DEV_GOV_PROFILE,
};

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  password: string;
  alternatePhone?: string;

  // Citizen
  city?: string;
  dateOfBirth?: string;
  homeAddress?: string;
  homeLatitude?: number;
  homeLongitude?: number;

  // NGO
  organizationName?: string;
  ngoRegistrationNumber?: string;
  ngoType?: string;
  yearOfEstablishment?: string;
  officialWebsite?: string;
  organizationDescription?: string;
  contactPerson?: string;
  contactPersonDesignation?: string;
  state?: string;
  district?: string;
  address?: string;
  pincode?: string;
  operatingAreas?: string;
  rescueAvailability?: string;
  volunteerCount?: number;
  hasShelter?: boolean;
  shelterCapacity?: number;
  emergencyContact?: string;
  rescueCoveredAreas?: string;
  certificateUrl?: string;
  officialIdUrl?: string;

  // Vet
  doctorName?: string;
  clinicName?: string;
  clinicType?: string;
  clinicAddress?: string;
  clinicPhone?: string;
  licenseNumber?: string;
  veterinaryQualification?: string;
  stateVeterinaryCouncil?: string;
  specialization?: string;
  yearsOfExperience?: number;
  emergencyAvailability?: string;
  servicesOffered?: string[];
  workingHours?: string;
  licenseDocUrl?: string;

  // Attached files/images
  documents?: VerificationDocumentItem[];
}

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<UserProfile>;
  register: (data: RegisterPayload) => Promise<UserProfile>;
  checkAvailability: (email: string, phone?: string) => Promise<{ available: boolean; error?: string }>;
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

  const login = async (identifier: string, pass: string): Promise<UserProfile> => {
    setIsLoading(true);
    const rawId = identifier.trim();
    const normalizedId = rawId.toLowerCase();

    try {
      // 1. Firebase Auth when available and identifier looks like an email
      if (isFirebaseConfigured && normalizedId.includes('@')) {
        try {
          const userCred = await signInWithEmailAndPassword(auth, normalizedId, pass);
          const uDoc = await getDoc(doc(db, 'users', userCred.user.uid));
          if (uDoc.exists()) {
            const profile = uDoc.data() as UserProfile;
            setUser(profile);
            await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(profile));
            return profile;
          } else {
            // User authenticated in Firebase Auth but doc missing in Firestore -> reconstruct & persist
            const localAccount = await findLocalRegisteredUser(userCred.user.email || normalizedId);
            const profileToSave: UserProfile = localAccount?.profile || {
              uid: userCred.user.uid,
              name: userCred.user.displayName || normalizedId.split('@')[0],
              email: userCred.user.email?.toLowerCase() || normalizedId,
              phone: userCred.user.phoneNumber || '',
              role: 'citizen',
              verificationStatus: 'approved',
              isVerified: true,
              isApproved: true,
              city: 'Chennai',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            const sanitized = sanitizeForFirestore(profileToSave);
            await setDoc(doc(db, 'users', userCred.user.uid), sanitized);
            setUser(profileToSave);
            await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(profileToSave));
            return profileToSave;
          }
        } catch (fbErr: any) {
          if (
            fbErr.code === 'auth/wrong-password' ||
            fbErr.code === 'auth/invalid-credential'
          ) {
            throw new Error('Incorrect password. Please enter the password you created during account registration.');
          }
          if (fbErr.code === 'auth/user-disabled') {
            throw new Error('This account has been disabled. Please contact the administrator.');
          }
          // Continue to check local accounts if user-not-found in Firebase
        }
      }

      // 2. Match against registered user accounts (created via Account Creation page)
      const registeredAccount = await findLocalRegisteredUser(rawId);
      if (registeredAccount) {
        if (registeredAccount.password !== pass) {
          throw new Error(
            'Incorrect password. Please enter the password you created during account registration.'
          );
        }

        const active = await applyProfileOverrides(registeredAccount.profile);
        setUser(active);
        await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(active));
        return active;
      }

      // 3. Match against System Pre-Provisioned Accounts (e.g. Government Municipal Officer)
      for (const [key, profile] of Object.entries(DEMO_PROFILES)) {
        const isEmailMatch = profile.email.toLowerCase() === normalizedId;
        const isNameMatch = profile.name.toLowerCase() === normalizedId;
        const isPhoneMatch =
          profile.phone &&
          profile.phone.replace(/[^0-9]/g, '').endsWith(rawId.replace(/[^0-9]/g, ''));
        const isRoleMatch =
          profile.role.toLowerCase() === normalizedId ||
          (profile.role === 'veterinary' && (normalizedId === 'vet' || normalizedId === 'veterinary')) ||
          (profile.role === 'government' && (normalizedId === 'gov' || normalizedId === 'government')) ||
          (profile.role === 'citizen' && normalizedId === 'citizen') ||
          (profile.role === 'ngo' && normalizedId === 'ngo');
        const isKeyMatch = key.toLowerCase() === normalizedId;

        if (isEmailMatch || isNameMatch || isPhoneMatch || isRoleMatch || isKeyMatch) {
          // Pre-seeded system accounts accept standard credentials
          const validPasswords = ['password123', 'SafePaws@123', 'admin123', 'gov123', 'password'];
          if (!validPasswords.includes(pass)) {
            throw new Error('Incorrect password. Please check your credentials and try again.');
          }

          const active = await applyProfileOverrides(profile);
          setUser(active);
          await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(active));
          return active;
        }
      }

      // 4. If account does not exist
      throw new Error(
        'Account not found. No account is registered with this email, phone, or username. Please check your credentials or create an account.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterPayload): Promise<UserProfile> => {
    setIsLoading(true);
    try {
      // 1. Strict restriction: Government accounts cannot be created publicly
      if (data.role === 'government') {
        throw new Error(
          'Government and Municipal Officer accounts cannot be created publicly. Government access is strictly managed and provisioned by system administration.'
        );
      }

      // 2. Prevent duplicate registrations with the same email or phone across local & cloud
      const avail = await checkAccountAvailability(data.email, data.phone);
      if (!avail.available && avail.error) {
        throw new Error(avail.error);
      }

      const isPrivileged = ['ngo', 'veterinary'].includes(data.role);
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
        dateOfBirth: data.dateOfBirth,
        homeAddress: data.homeAddress || data.city,
        homeLatitude: data.homeLatitude,
        homeLongitude: data.homeLongitude,
        // NGO specific
        organizationName: data.organizationName,
        ngoRegistrationNumber: data.ngoRegistrationNumber,
        ngoType: data.ngoType,
        contactPerson: data.contactPerson,
        contactPersonDesignation: data.contactPersonDesignation,
        yearOfEstablishment: data.yearOfEstablishment,
        officialWebsite: data.officialWebsite,
        organizationDescription: data.organizationDescription,
        district: data.district,
        state: data.state,
        address: data.address,
        pincode: data.pincode,
        operatingAreas: data.operatingAreas,
        rescueAvailability: data.rescueAvailability,
        volunteerCount: data.volunteerCount,
        hasShelter: data.hasShelter,
        shelterCapacity: data.shelterCapacity,
        emergencyContact: data.emergencyContact,
        rescueCoveredAreas: data.rescueCoveredAreas,
        certificateUrl: data.certificateUrl,
        officialIdUrl: data.officialIdUrl,
        // Veterinary specific
        doctorName: data.doctorName,
        clinicName: data.clinicName,
        clinicType: data.clinicType,
        clinicAddress: data.clinicAddress,
        clinicPhone: data.clinicPhone,
        licenseNumber: data.licenseNumber,
        veterinaryQualification: data.veterinaryQualification,
        stateVeterinaryCouncil: data.stateVeterinaryCouncil,
        specialization: data.specialization,
        yearsOfExperience: data.yearsOfExperience,
        emergencyAvailability: data.emergencyAvailability,
        servicesOffered: data.servicesOffered,
        workingHours: data.workingHours,
        licenseDocUrl: data.licenseDocUrl,
        createdAt: now,
        updatedAt: now,
      };

      // Store in local registered accounts store with exact password
      const registeredAccount: RegisteredUserAccount = {
        uid,
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        password: data.password,
        role: data.role,
        profile: newProfile,
        createdAt: now,
        updatedAt: now,
      };
      await addLocalRegisteredUser(registeredAccount);

      if (isFirebaseConfigured && db) {
        try {
          const sanitized = sanitizeForFirestore(newProfile);
          await setDoc(doc(db, 'users', uid), sanitized);
        } catch (e) {
          console.warn('Firestore user doc write error:', e);
        }
      }

      // If privileged role, automatically submit a detailed verification request to Government
      if (isPrivileged) {
        const submittedDocs: VerificationDocumentItem[] =
          data.documents && data.documents.length > 0
            ? data.documents
            : [
                {
                  id: `doc-${Date.now()}-1`,
                  title:
                    data.role === 'ngo'
                      ? 'NGO Registration Certificate'
                      : 'Veterinary Council Registration Certificate',
                  url:
                    data.certificateUrl ||
                    data.licenseDocUrl ||
                    'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
                  fileType: 'image',
                  fileName: 'official_registration_cert.jpg',
                  uploadedAt: now,
                },
              ];

        await submitVerificationRequest({
          requestId: `req-${Date.now()}`,
          userId: uid,
          name: data.name,
          organizationName: data.organizationName || data.clinicName,
          role: data.role,
          registrationNumber: data.ngoRegistrationNumber || data.licenseNumber || 'N/A',
          email: data.email,
          phone: data.phone,
          alternatePhone: data.alternatePhone,
          state: data.state || 'Tamil Nadu',
          district: data.district || 'Chennai',
          city: data.city || 'Chennai',
          address: data.address,
          pincode: data.pincode,

          // NGO Details
          ngoType: data.ngoType,
          yearOfEstablishment: data.yearOfEstablishment,
          officialWebsite: data.officialWebsite,
          organizationDescription: data.organizationDescription,
          contactPersonName: data.contactPerson,
          contactPersonDesignation: data.contactPersonDesignation,
          operatingAreas: data.operatingAreas,
          rescueAvailability: data.rescueAvailability,
          volunteerCount: data.volunteerCount,
          hasShelter: data.hasShelter,
          shelterCapacity: data.shelterCapacity,
          emergencyContact: data.emergencyContact,
          rescueCoveredAreas: data.rescueCoveredAreas,

          // Veterinary Details
          doctorName: data.doctorName || data.name,
          veterinaryQualification: data.veterinaryQualification,
          stateVeterinaryCouncil: data.stateVeterinaryCouncil,
          specialization: data.specialization,
          yearsOfExperience: data.yearsOfExperience,
          clinicName: data.clinicName,
          clinicType: data.clinicType,
          clinicAddress: data.clinicAddress,
          clinicPhone: data.clinicPhone,
          emergencyAvailability: data.emergencyAvailability,
          servicesOffered: data.servicesOffered,
          workingHours: data.workingHours,

          documents: submittedDocs,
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
          const overridden = await applyProfileOverrides(fresh);
          setUser(overridden);
          await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(overridden));
          return overridden;
        }
      }

      // Check local registered accounts
      const registered = await findLocalRegisteredUser(user.email);
      if (registered && registered.profile) {
        const active = await applyProfileOverrides(registered.profile);
        setUser(active);
        await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(active));
        return active;
      }

      const active = await applyProfileOverrides(user);
      setUser(active);
      await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(active));
      return active;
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
        checkAvailability: checkAccountAvailability,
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

/**
 * Checks whether an email or phone number is already registered across local and cloud stores.
 */
export async function checkAccountAvailability(
  email: string,
  phone?: string
): Promise<{ available: boolean; error?: string }> {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').trim();

  // 1. Check local registered accounts
  if (cleanEmail) {
    const existing = await findLocalRegisteredUser(cleanEmail);
    if (existing) {
      return { available: false, error: `An account with this email (${cleanEmail}) is already registered. Please login.` };
    }
  }
  if (cleanPhone) {
    const existing = await findLocalRegisteredUser(cleanPhone);
    if (existing) {
      return { available: false, error: `An account with this phone number (${cleanPhone}) is already registered. Please login.` };
    }
  }

  // 2. Check seed developer accounts
  const seedAccounts = [
    { email: 'citizen@safepaws.org', phone: '+91 98765 43210' },
    { email: 'ngo@safepaws.org', phone: '+91 98765 43211' },
    { email: 'vet@safepaws.org', phone: '+91 98765 43212' },
    { email: 'gov@safepaws.org', phone: '+91 98765 43213' },
  ];
  if (cleanEmail && seedAccounts.some((s) => s.email.toLowerCase() === cleanEmail)) {
    return { available: false, error: `The email (${cleanEmail}) is already registered in SafePaws. Please login.` };
  }
  if (cleanPhone && seedAccounts.some((s) => s.phone.replace(/\s+/g, '') === cleanPhone.replace(/\s+/g, ''))) {
    return { available: false, error: `The phone number (${cleanPhone}) is already registered in SafePaws. Please login.` };
  }

  // 3. Check live Firebase Firestore Cloud
  if (isFirebaseConfigured && db) {
    try {
      if (cleanEmail) {
        const qEmail = query(collection(db, 'users'), where('email', '==', cleanEmail));
        const snapEmail = await getDocs(qEmail);
        if (!snapEmail.empty) {
          return { available: false, error: `The email (${cleanEmail}) is already registered in SafePaws Cloud. Please login.` };
        }
      }
      if (cleanPhone) {
        const qPhone = query(collection(db, 'users'), where('phone', '==', cleanPhone));
        const snapPhone = await getDocs(qPhone);
        if (!snapPhone.empty) {
          return { available: false, error: `The phone number (${cleanPhone}) is already registered in SafePaws Cloud. Please login.` };
        }
      }
    } catch {
      // Offline fallback: handled by local store
    }
  }

  return { available: true };
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
