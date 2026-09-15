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
import { UserProfile, UserRole } from '../types';
import { initializeLocalData } from '../services/storage/localStore';

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    password: string;
    organizationName?: string;
    licenseNumber?: string;
  }) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  switchRole: (role: UserRole) => Promise<void>;
}

const AUTH_USER_STORAGE_KEY = 'safepaws_active_user';

const DEMO_USERS: Record<UserRole, UserProfile> = {
  citizen: {
    uid: 'demo-citizen-1',
    name: 'Arjun Kumar',
    email: 'arjun.citizen@safepaws.org',
    phone: '+91 98765 43210',
    role: 'citizen',
    profileImage: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    isVerified: true,
    isApproved: true,
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
  ngo: {
    uid: 'demo-ngo-1',
    name: 'Blue Cross Animal Rescue',
    email: 'rescue@bluecross.org',
    phone: '+91 98400 11223',
    role: 'ngo',
    profileImage: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&w=200&q=80',
    organizationName: 'Blue Cross Society',
    isVerified: true,
    isApproved: true,
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
  veterinary: {
    uid: 'demo-vet-1',
    name: 'Dr. Priya Ramesh',
    email: 'dr.priya@safepaws.org',
    phone: '+91 98412 34567',
    role: 'veterinary',
    profileImage: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80',
    licenseNumber: 'VET-TN-2022-8819',
    isVerified: true,
    isApproved: true,
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
  government: {
    uid: 'demo-gov-1',
    name: 'R. Senthil Nathan',
    email: 'publichealth@corporation.gov',
    phone: '+91 94440 99887',
    role: 'government',
    profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
    organizationName: 'Municipal Health & Animal Control Dept',
    isVerified: true,
    isApproved: true,
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
  admin: {
    uid: 'demo-admin-1',
    name: 'System Administrator',
    email: 'admin@safepaws.org',
    phone: '+91 98888 00000',
    role: 'admin',
    profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    isVerified: true,
    isApproved: true,
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  },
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
          setUser(JSON.parse(stored));
        } else {
          // Default to demo citizen for presentation ease if not logged in
          setUser(DEMO_USERS.citizen);
          await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(DEMO_USERS.citizen));
        }
      } catch (err) {
        console.warn('Error loading auth session:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadInitialSession();
  }, []);

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      if (isFirebaseConfigured) {
        const userCred = await signInWithEmailAndPassword(auth, email, pass);
        const uDoc = await getDoc(doc(db, 'users', userCred.user.uid));
        if (uDoc.exists()) {
          const profile = uDoc.data() as UserProfile;
          setUser(profile);
          await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(profile));
          return;
        }
      }

      // Check demo credentials or create local profile
      let foundDemo: UserProfile | undefined;
      for (const roleKey of Object.keys(DEMO_USERS) as UserRole[]) {
        if (DEMO_USERS[roleKey].email.toLowerCase() === email.toLowerCase()) {
          foundDemo = DEMO_USERS[roleKey];
          break;
        }
      }

      const activeUser: UserProfile = foundDemo || {
        uid: `user-${Date.now()}`,
        name: email.split('@')[0],
        email,
        role: 'citizen',
        isVerified: true,
        isApproved: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setUser(activeUser);
      await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(activeUser));
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    password: string;
    organizationName?: string;
    licenseNumber?: string;
  }) => {
    setIsLoading(true);
    try {
      const isPrivileged = ['ngo', 'veterinary', 'government'].includes(data.role);
      const isApproved = !isPrivileged; // Privileged roles require verification/approval
      const now = new Date().toISOString();

      let uid = `usr-${Date.now()}`;

      if (isFirebaseConfigured) {
        try {
          const userCred = await createUserWithEmailAndPassword(auth, data.email, data.password);
          uid = userCred.user.uid;
          await sendEmailVerification(userCred.user);
        } catch (fbErr) {
          console.warn('Firebase registration notice:', fbErr);
        }
      }

      const newProfile: UserProfile = {
        uid,
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role,
        organizationName: data.organizationName,
        licenseNumber: data.licenseNumber,
        isVerified: false,
        isApproved,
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

      setUser(newProfile);
      await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(newProfile));
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    if (isFirebaseConfigured) {
      await sendPasswordResetEmail(auth, email);
    } else {
      // Simulate delay for offline presentation
      await new Promise((r) => setTimeout(r, 800));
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

  const switchRole = async (role: UserRole) => {
    const demo = DEMO_USERS[role];
    setUser(demo);
    await AsyncStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(demo));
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
        switchRole,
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
