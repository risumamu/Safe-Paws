import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { Platform } from 'react-native';
// @ts-ignore
import { initializeAuth, getReactNativePersistence, getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

// SafePaws Firebase Configuration
// Real credentials can be provided via environment variables (e.g. EXPO_PUBLIC_FIREBASE_API_KEY)
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyDemoKeySafePawsCSEProject2026',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'safepaws-ai-cse.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'safepaws-ai-cse',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'safepaws-ai-cse.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '123456789012',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:123456789012:web:abcdef1234567890',
};

// Determines if actual live Firebase credentials are provided or running in demo/offline mode
export const isFirebaseConfigured = Boolean(
  process.env.EXPO_PUBLIC_FIREBASE_API_KEY &&
  process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID &&
  !process.env.EXPO_PUBLIC_FIREBASE_API_KEY.includes('DemoKey')
);

// Safely initialize Firebase App with React Native AsyncStorage persistence
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
} catch (e) {
  console.warn('Firebase initializeApp notice:', e);
  app = {} as FirebaseApp;
}

try {
  if (Platform.OS === 'web') {
    auth = getAuth(app);
  } else {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  }
} catch (e) {
  try {
    auth = getAuth(app);
  } catch {
    auth = {} as Auth;
  }
}

try {
  db = getFirestore(app);
} catch {
  db = {} as Firestore;
}

try {
  storage = getStorage(app);
} catch {
  storage = {} as FirebaseStorage;
}

export { app, auth, db, storage };
export default app;
