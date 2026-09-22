import { collection, doc, getDocs, setDoc, writeBatch } from 'firebase/firestore';
import { db, isFirebaseConfigured, getCloudStatus } from '../../config/firebase';
import { INITIAL_DOGS, INITIAL_REPORTS } from '../../data/seedData';
import { getLocalDogs, saveLocalDogs, getLocalReports, saveLocalReports } from '../storage/localStore';
import { Dog, Report } from '../../types';

export interface CloudSyncResult {
  success: boolean;
  message: string;
  dogsSeeded: number;
  reportsSeeded: number;
  mode: 'cloud' | 'local_fallback';
}

/**
 * Initializes or seeds the Cloud Firestore database with community dogs and records.
 * Ensures the cloud database is instantly populated for all users worldwide.
 */
export async function seedCloudDatabase(force = false): Promise<CloudSyncResult> {
  const status = getCloudStatus();

  if (!isFirebaseConfigured || !db || db.type !== 'firestore') {
    return {
      success: false,
      message: 'Firebase is running in local storage fallback mode. Add keys to .env to enable Cloud Firestore.',
      dogsSeeded: 0,
      reportsSeeded: 0,
      mode: 'local_fallback',
    };
  }

  let dogsSeeded = 0;
  let reportsSeeded = 0;

  try {
    // 1. Check if 'dogs' collection already has data in Firestore
    const dogsSnap = await getDocs(collection(db, 'dogs'));
    if (dogsSnap.empty || force) {
      console.log('Seeding community dogs to Cloud Firestore...');
      const batch = writeBatch(db);
      for (const dog of INITIAL_DOGS) {
        const dogRef = doc(db, 'dogs', dog.dogId);
        batch.set(dogRef, dog);
        dogsSeeded++;
      }
      await batch.commit();
      await saveLocalDogs(INITIAL_DOGS);
    } else {
      console.log(`Cloud Firestore already has ${dogsSnap.size} dogs.`);
    }

    // 2. Check if 'reports' collection already has data
    const reportsSnap = await getDocs(collection(db, 'reports'));
    if (reportsSnap.empty || force) {
      console.log('Seeding initial reports to Cloud Firestore...');
      const batch = writeBatch(db);
      for (const report of INITIAL_REPORTS) {
        const repRef = doc(db, 'reports', report.reportId);
        batch.set(repRef, report);
        reportsSeeded++;
      }
      await batch.commit();
      await saveLocalReports(INITIAL_REPORTS);
    } else {
      console.log(`Cloud Firestore already has ${reportsSnap.size} reports.`);
    }

    return {
      success: true,
      message: `Cloud database synchronized. ${dogsSeeded} dogs and ${reportsSeeded} reports seeded.`,
      dogsSeeded,
      reportsSeeded,
      mode: 'cloud',
    };
  } catch (error: any) {
    console.warn('Error seeding Cloud Firestore:', error);
    return {
      success: false,
      message: error?.message || 'Failed to seed cloud database. Check Firestore security rules.',
      dogsSeeded,
      reportsSeeded,
      mode: 'cloud',
    };
  }
}

/**
 * Syncs cloud data with local store on application launch.
 */
export async function syncCloudToLocal(): Promise<void> {
  if (!isFirebaseConfigured || !db || db.type !== 'firestore') {
    return;
  }

  try {
    const [dogsSnap, reportsSnap] = await Promise.all([
      getDocs(collection(db, 'dogs')),
      getDocs(collection(db, 'reports')),
    ]);

    if (!dogsSnap.empty) {
      const cloudDogs = dogsSnap.docs.map((d) => ({ ...d.data() } as Dog));
      await saveLocalDogs(cloudDogs);
    }

    if (!reportsSnap.empty) {
      const cloudReports = reportsSnap.docs.map((d) => ({ ...d.data() } as Report));
      await saveLocalReports(cloudReports);
    }
  } catch (err) {
    console.warn('Background cloud to local sync notice:', err);
  }
}
