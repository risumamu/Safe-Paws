import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { MedicalRecord } from '../../types';
import { getLocalMedical, saveLocalMedical } from '../storage/localStore';
import { updateDog } from '../dogs/dogService';

const COLLECTION = 'medicalRecords';

export async function getMedicalRecordsForDog(dogId: string): Promise<MedicalRecord[]> {
  if (isFirebaseConfigured) {
    try {
      const snap = await getDocs(collection(db, COLLECTION));
      if (!snap.empty) {
        return snap.docs
          .map((d) => ({ ...d.data() } as MedicalRecord))
          .filter((m) => m.dogId.toLowerCase() === dogId.toLowerCase());
      }
    } catch (e) {
      console.warn('Firestore getMedicalRecords error:', e);
    }
  }

  const all = await getLocalMedical();
  return all.filter((m) => m.dogId.toLowerCase() === dogId.toLowerCase());
}

export async function addMedicalRecord(
  record: Omit<MedicalRecord, 'recordId' | 'createdAt' | 'updatedAt'>
): Promise<MedicalRecord> {
  const existing = await getLocalMedical();
  const recordId = `MED-${String(existing.length + 1).padStart(3, '0')}`;
  const now = new Date().toISOString();

  const newRecord: MedicalRecord = {
    ...record,
    recordId,
    createdAt: now,
    updatedAt: now,
  };

  existing.unshift(newRecord);
  await saveLocalMedical(existing);

  // If sterilization was done, update dog
  if (record.sterilizationDone) {
    await updateDog(record.dogId, { sterilizationStatus: true });
  }

  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(db, COLLECTION, recordId), newRecord);
    } catch (e) {
      console.warn('Firestore addMedicalRecord error:', e);
    }
  }

  return newRecord;
}
