import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { Dog } from '../../types';
import { calculateDistanceKm } from '../../utils/distance';
import { getLocalDogs, saveLocalDogs } from '../storage/localStore';

const COLLECTION = 'dogs';

/**
 * Subscribes to real-time updates for community dogs from Cloud Firestore.
 */
export function subscribeToDogs(callback: (dogs: Dog[]) => void): () => void {
  if (isFirebaseConfigured && db && db.type === 'firestore') {
    try {
      const unsubscribe = onSnapshot(
        collection(db, COLLECTION),
        (snapshot) => {
          if (!snapshot.empty) {
            const cloudDogs = snapshot.docs.map((d) => ({ ...d.data() } as Dog));
            saveLocalDogs(cloudDogs);
            callback(cloudDogs);
          } else {
            getLocalDogs().then(callback);
          }
        },
        (error) => {
          console.warn('Firestore onSnapshot dogs error:', error);
          getLocalDogs().then(callback);
        }
      );
      return unsubscribe;
    } catch (e) {
      console.warn('subscribeToDogs setup error:', e);
    }
  }

  getLocalDogs().then(callback);
  return () => {};
}

export async function getAllDogs(): Promise<Dog[]> {
  if (isFirebaseConfigured && db && db.type === 'firestore') {
    try {
      const snap = await getDocs(collection(db, COLLECTION));
      if (!snap.empty) {
        const cloudDogs = snap.docs.map((d) => ({ ...d.data() } as Dog));
        await saveLocalDogs(cloudDogs);
        return cloudDogs;
      }
    } catch (e) {
      console.warn('Firestore getAllDogs error, using local fallback:', e);
    }
  }
  return await getLocalDogs();
}

export const getDogs = getAllDogs;

export async function getDogById(dogId: string): Promise<Dog | null> {
  if (!dogId) return null;

  if (isFirebaseConfigured) {
    try {
      const dRef = doc(db, COLLECTION, dogId);
      const snap = await getDoc(dRef);
      if (snap.exists()) {
        return snap.data() as Dog;
      }
    } catch (e) {
      console.warn('Firestore getDogById error, using local fallback:', e);
    }
  }

  const localDogs = await getLocalDogs();
  return (
    localDogs.find(
      (d) =>
        d.dogId.toLowerCase() === dogId.toLowerCase() ||
        (d.tagId && d.tagId.toLowerCase() === dogId.toLowerCase()) ||
        (d.qrCode && d.qrCode.toLowerCase() === dogId.toLowerCase())
    ) || null
  );
}

export async function getNearbyDogs(
  userLat: number,
  userLng: number,
  radiusKm = 25
): Promise<Dog[]> {
  const dogs = await getAllDogs();
  return dogs
    .map((dog) => {
      const distanceKm = calculateDistanceKm(userLat, userLng, dog.latitude, dog.longitude);
      return { ...dog, distanceKm };
    })
    .filter((dog) => (dog.distanceKm ?? 999) <= radiusKm)
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
}

export async function updateDog(dogId: string, updates: Partial<Dog>): Promise<void> {
  const localDogs = await getLocalDogs();
  const index = localDogs.findIndex((d) => d.dogId === dogId);
  if (index !== -1) {
    localDogs[index] = {
      ...localDogs[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await saveLocalDogs(localDogs);
  }

  if (isFirebaseConfigured) {
    try {
      const dRef = doc(db, COLLECTION, dogId);
      await updateDoc(dRef, {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Firestore updateDog error:', e);
    }
  }
}

export async function createDog(dog: Dog): Promise<void> {
  const localDogs = await getLocalDogs();
  localDogs.unshift(dog);
  await saveLocalDogs(localDogs);

  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(db, COLLECTION, dog.dogId), dog);
    } catch (e) {
      console.warn('Firestore createDog error:', e);
    }
  }
}
