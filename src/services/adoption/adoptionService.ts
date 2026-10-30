import { collection, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { AdoptionApplication, AdoptionApplicationStatus, Dog } from '../../types';
import { getAllDogs, updateDog } from '../dogs/dogService';
import { getLocalAdoptions, saveLocalAdoptions } from '../storage/localStore';

const COLLECTION = 'adoptionApplications';

export async function getAdoptableDogs(): Promise<Dog[]> {
  const all = await getAllDogs();
  return all.filter((d) => d.adoptionStatus === 'available');
}

export async function submitAdoptionApplication(
  appData: Omit<AdoptionApplication, 'applicationId' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<AdoptionApplication> {
  const existing = await getLocalAdoptions();
  const applicationId = `ADP-${new Date().getFullYear()}-${String(existing.length + 1).padStart(4, '0')}`;
  const now = new Date().toISOString();

  const newApp: AdoptionApplication = {
    ...appData,
    applicationId,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  existing.unshift(newApp);
  await saveLocalAdoptions(existing);

  // Update dog adoption status to 'in_process'
  await updateDog(appData.dogId, { adoptionStatus: 'in_process' });

  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(db, COLLECTION, applicationId), newApp);
    } catch (e) {
      console.warn('Firestore submitAdoptionApplication error:', e);
    }
  }

  return newApp;
}

export async function getAllAdoptionApplications(): Promise<AdoptionApplication[]> {
  if (isFirebaseConfigured) {
    try {
      const snap = await getDocs(collection(db, COLLECTION));
      if (!snap.empty) {
        return snap.docs.map((d) => ({ ...d.data() } as AdoptionApplication));
      }
    } catch (e) {
      console.warn('Firestore getAllAdoptionApplications error:', e);
    }
  }
  return await getLocalAdoptions();
}

export async function getUserAdoptionApplications(userId: string): Promise<AdoptionApplication[]> {
  const all = await getAllAdoptionApplications();
  return all.filter((a) => a.applicantId === userId);
}

export async function getAdoptionApplicationById(applicationId: string): Promise<AdoptionApplication | null> {
  const all = await getAllAdoptionApplications();
  return all.find((a) => a.applicationId === applicationId) || null;
}

export async function updateAdoptionApplicationStatus(
  applicationId: string,
  status: AdoptionApplicationStatus,
  reviewerNotes?: string,
  extraUpdates?: Partial<AdoptionApplication>
): Promise<void> {
  const apps = await getLocalAdoptions();
  const index = apps.findIndex((a) => a.applicationId === applicationId);
  if (index !== -1) {
    apps[index] = {
      ...apps[index],
      status,
      reviewerNotes: reviewerNotes || apps[index].reviewerNotes,
      ...extraUpdates,
      updatedAt: new Date().toISOString(),
    };
    await saveLocalAdoptions(apps);

    if (status === 'approved' || status === 'completed') {
      await updateDog(apps[index].dogId, { adoptionStatus: 'adopted' });
    } else if (status === 'rejected') {
      await updateDog(apps[index].dogId, { adoptionStatus: 'available' });
    }
  }

  if (isFirebaseConfigured) {
    try {
      await updateDoc(doc(db, COLLECTION, applicationId), {
        status,
        reviewerNotes,
        ...extraUpdates,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Firestore updateAdoptionApplicationStatus error:', e);
    }
  }
}

export async function scheduleHomeVisit(
  applicationId: string,
  visitDate: string,
  notes?: string
): Promise<void> {
  await updateAdoptionApplicationStatus(applicationId, 'home_visit_scheduled', notes, {
    homeVisitDate: visitDate,
  });
}

export async function approveAdoption(
  applicationId: string,
  reviewerNotes?: string,
  ngoName?: string
): Promise<void> {
  await updateAdoptionApplicationStatus(applicationId, 'approved', reviewerNotes, {
    reviewedByNgo: ngoName,
  });
}

export async function rejectAdoption(
  applicationId: string,
  reason?: string
): Promise<void> {
  await updateAdoptionApplicationStatus(applicationId, 'rejected', reason);
}

export async function completeHandover(
  applicationId: string,
  handoverDate?: string
): Promise<void> {
  await updateAdoptionApplicationStatus(applicationId, 'completed', undefined, {
    handoverDate: handoverDate || new Date().toISOString(),
  });
}
