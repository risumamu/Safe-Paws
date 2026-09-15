import { collection, doc, getDocs, setDoc, query, where } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { VaccineRecord } from '../../types';
import { getLocalVaccines, saveLocalVaccines } from '../storage/localStore';
import { updateDog } from '../dogs/dogService';

const COLLECTION = 'vaccinations';

export async function getVaccinationsForDog(dogId: string): Promise<VaccineRecord[]> {
  if (isFirebaseConfigured) {
    try {
      const q = query(collection(db, COLLECTION), where('dogId', '==', dogId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => ({ ...d.data() } as VaccineRecord));
      }
    } catch (e) {
      console.warn('Firestore getVaccinations error, using fallback:', e);
    }
  }

  const all = await getLocalVaccines();
  return all.filter((v) => v.dogId.toLowerCase() === dogId.toLowerCase());
}

export async function addVaccinationRecord(
  record: Omit<VaccineRecord, 'vaccinationId' | 'createdAt'>
): Promise<VaccineRecord> {
  const existing = await getLocalVaccines();
  const vaccinationId = `VAC-${String(existing.length + 1).padStart(3, '0')}`;
  const now = new Date().toISOString();

  const newRecord: VaccineRecord = {
    ...record,
    vaccinationId,
    createdAt: now,
  };

  existing.unshift(newRecord);
  await saveLocalVaccines(existing);

  // Update the dog's vaccination status to 'vaccinated'
  await updateDog(record.dogId, {
    vaccinationStatus: 'vaccinated',
  });

  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(db, COLLECTION, vaccinationId), newRecord);
    } catch (e) {
      console.warn('Firestore addVaccinationRecord error:', e);
    }
  }

  return newRecord;
}
