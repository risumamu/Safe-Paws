import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { Report, ReportStatus, UserRole, StatusTimelineEvent } from '../../types';
import { generateReportId, getStatusLabel } from '../../utils/formatters';
import { sanitizeForFirestore } from '../../utils/firestoreSanitizer';
import { getLocalReports, saveLocalReports, getLocalDogs, saveLocalDogs } from '../storage/localStore';
import { createNotification } from '../notifications/notificationService';

const COLLECTION = 'reports';

function mergeReports(localReports: Report[], cloudReports: Report[]): Report[] {
  const map = new Map<string, Report>();
  for (const r of cloudReports) {
    if (r && r.reportId) {
      map.set(r.reportId, r);
    }
  }
  for (const r of localReports) {
    if (r && r.reportId) {
      if (!map.has(r.reportId)) {
        map.set(r.reportId, r);
      } else {
        const cloudReport = map.get(r.reportId)!;
        const localTime = new Date(r.updatedAt || r.createdAt || 0).getTime();
        const cloudTime = new Date(cloudReport.updatedAt || cloudReport.createdAt || 0).getTime();
        if (localTime > cloudTime) {
          map.set(r.reportId, r);
        }
      }
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
}


export async function createReport(
  data: Omit<Report, 'reportId' | 'status' | 'timeline' | 'createdAt' | 'updatedAt'>
): Promise<Report> {
  const existingReports = await getLocalReports();
  const reportCounter = existingReports.length + 1;
  const reportId = generateReportId(reportCounter);
  const now = new Date().toISOString();

  const initialTimeline: StatusTimelineEvent[] = [
    {
      status: 'submitted',
      label: 'Report Submitted',
      description: 'Report filed with photo, GPS location, and incident details',
      timestamp: now,
      completed: true,
    },
    {
      status: 'under_review',
      label: 'Under Review',
      description: 'Review by community control desk or local authority',
      timestamp: '',
      completed: false,
    },
    {
      status: 'ngo_assigned',
      label: 'NGO Assigned',
      description: 'Rescue team designated to respond',
      timestamp: '',
      completed: false,
    },
    {
      status: 'rescue_in_progress',
      label: 'Rescue in Progress',
      description: 'Field responders dispatched to locate dog',
      timestamp: '',
      completed: false,
    },
    {
      status: 'medical_treatment',
      label: 'Medical Treatment',
      description: 'Veterinary evaluation, treatment & vaccination',
      timestamp: '',
      completed: false,
    },
    {
      status: 'resolved',
      label: 'Resolved',
      description: 'Case successfully resolved and dog secured/treated',
      timestamp: '',
      completed: false,
    },
  ];

  const newReport: Report = {
    ...data,
    reportId,
    status: 'submitted',
    timeline: initialTimeline,
    createdAt: now,
    updatedAt: now,
  };

  // Save to local storage
  existingReports.unshift(newReport);
  await saveLocalReports(existingReports);

  // Save to Firebase Firestore if configured
  if (isFirebaseConfigured && db && db.type === 'firestore') {
    try {
      const sanitized = sanitizeForFirestore(newReport);
      await setDoc(doc(db, COLLECTION, reportId), sanitized);
    } catch (e) {
      console.warn('Firestore createReport error:', e);
    }
  }

  return newReport;
}

/**
 * Subscribes to real-time reports updates from Cloud Firestore.
 * When any user files or updates a report, all active users receive the update instantly.
 */
export function subscribeToReports(
  callback: (reports: Report[]) => void
): () => void {
  if (isFirebaseConfigured && db && db.type === 'firestore') {
    try {
      const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
      const unsubscribe = onSnapshot(
        q,
        async (snapshot) => {
          if (!snapshot.empty) {
            const cloudReports = snapshot.docs.map((d) => ({ ...d.data() } as Report));
            const local = await getLocalReports();
            const merged = mergeReports(local, cloudReports);
            await saveLocalReports(merged);
            callback(merged);
          } else {
            const local = await getLocalReports();
            callback(local);
          }
        },
        (error) => {
          console.warn('Firestore onSnapshot reports error, falling back to local:', error);
          getLocalReports().then(callback);
        }
      );
      return unsubscribe;
    } catch (e) {
      console.warn('subscribeToReports setup error:', e);
    }
  }

  // Fallback for local storage
  getLocalReports().then(callback);
  return () => {};
}

export async function getAllReports(): Promise<Report[]> {
  if (isFirebaseConfigured && db && db.type === 'firestore') {
    try {
      const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const cloudReports = snap.docs.map((d) => ({ ...d.data() } as Report));
        const local = await getLocalReports();
        const merged = mergeReports(local, cloudReports);
        // Cache merged reports to local store for instant offline display
        await saveLocalReports(merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore getAllReports error, using local fallback:', e);
    }
  }
  return await getLocalReports();
}

export const getReports = getAllReports;

export async function getUserReports(userId: string): Promise<Report[]> {
  const allReports = await getAllReports();
  const isDevOrDemo =
    !userId ||
    userId.includes('demo') ||
    userId.includes('developer') ||
    userId.includes('citizen') ||
    userId === 'user' ||
    userId === 'anonymous-citizen';

  const userReports = allReports.filter((r) => {
    if (!r) return false;
    if (r.reportedBy === userId) return true;
    if (isDevOrDemo) return true;
    return false;
  });

  return userReports.length > 0 ? userReports : allReports;
}

export async function getReportById(reportId: string): Promise<Report | null> {
  if (!reportId) return null;

  if (isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(db, COLLECTION, reportId));
      if (snap.exists()) {
        return snap.data() as Report;
      }
    } catch (e) {
      console.warn('Firestore getReportById error:', e);
    }
  }

  const reports = await getLocalReports();
  return reports.find((r) => r.reportId === reportId) || null;
}

export async function updateReportStatus(
  reportId: string,
  newStatus: ReportStatus,
  actorRole?: UserRole,
  actorName?: string,
  notes?: string
): Promise<Report | null> {
  const reports = await getLocalReports();
  const index = reports.findIndex((r) => r.reportId === reportId);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const currentReport = reports[index];

  // Update timeline
  const updatedTimeline = currentReport.timeline.map((event) => {
    if (event.status === newStatus) {
      return {
        ...event,
        completed: true,
        timestamp: now,
        actorRole,
        actorName,
        description: notes || event.description,
      };
    }
    return event;
  });

  const updatedReport: Report = {
    ...currentReport,
    status: newStatus,
    timeline: updatedTimeline,
    rescueNotes: notes || currentReport.rescueNotes,
    updatedAt: now,
  };

  reports[index] = updatedReport;
  await saveLocalReports(reports);

  if (isFirebaseConfigured) {
    try {
      await updateDoc(doc(db, COLLECTION, reportId), {
        status: newStatus,
        timeline: updatedTimeline,
        rescueNotes: notes || currentReport.rescueNotes,
        updatedAt: now,
      });
    } catch (e) {
      console.warn('Firestore updateReportStatus error:', e);
    }
  }

  return updatedReport;
}

export async function assignReport(
  reportId: string,
  assignedNgo?: string,
  assignedVeterinarian?: string
): Promise<void> {
  const reports = await getLocalReports();
  const index = reports.findIndex((r) => r.reportId === reportId);
  if (index !== -1) {
    reports[index] = {
      ...reports[index],
      assignedNgo: assignedNgo || reports[index].assignedNgo,
      assignedVeterinarian: assignedVeterinarian || reports[index].assignedVeterinarian,
      status: 'ngo_assigned',
      updatedAt: new Date().toISOString(),
    };
    await saveLocalReports(reports);
  }

  if (isFirebaseConfigured) {
    try {
      await updateDoc(doc(db, COLLECTION, reportId), {
        assignedNgo,
        assignedVeterinarian,
        status: 'ngo_assigned',
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Firestore assignReport error:', e);
    }
  }
}

export interface RescueVerificationPayload {
  status: ReportStatus;
  arrivalPhotoUrl?: string;
  arrivalNotes?: string;
  arrivedAt?: string;
  treatmentPhotoUrl?: string;
  treatmentNotes?: string;
  treatedAt?: string;
  rescueNotes?: string;
  rescuedByNgo?: string;
  rescuerName?: string;
  verificationProofSentToCitizen?: boolean;
}

export async function updateReportRescueVerification(
  reportId: string,
  payload: RescueVerificationPayload
): Promise<Report | null> {
  const reports = await getLocalReports();
  const index = reports.findIndex((r) => r.reportId === reportId);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const currentReport = reports[index];

  // Update timeline events
  const updatedTimeline = currentReport.timeline.map((event) => {
    // If arriving at location / rescue in progress
    if (payload.arrivalPhotoUrl && (event.status === 'rescue_in_progress' || event.status === 'ngo_assigned')) {
      return {
        ...event,
        completed: true,
        timestamp: payload.arrivedAt || now,
        actorRole: 'ngo' as UserRole,
        actorName: payload.rescuerName || payload.rescuedByNgo || 'NGO Rescuer',
        description: payload.arrivalNotes || 'Rescuer arrived at incident coordinates. Dog located and on-site photo verified.',
      };
    }
    // If treatment administered
    if (payload.treatmentPhotoUrl && event.status === 'medical_treatment') {
      return {
        ...event,
        completed: true,
        timestamp: payload.treatedAt || now,
        actorRole: 'ngo' as UserRole,
        actorName: payload.rescuerName || payload.rescuedByNgo || 'NGO Rescuer',
        description: payload.treatmentNotes || 'Dog received antiseptic treatment, vaccination booster, and rehabilitation care.',
      };
    }
    // If resolved / closed
    if (payload.status === 'resolved' && event.status === 'resolved') {
      return {
        ...event,
        completed: true,
        timestamp: now,
        actorRole: 'ngo' as UserRole,
        actorName: payload.rescuerName || payload.rescuedByNgo || 'NGO Rescuer',
        description: 'Rescue and medical treatment completed. Photo verification delivered to reporting citizen.',
      };
    }
    if (event.status === payload.status) {
      return {
        ...event,
        completed: true,
        timestamp: now,
        actorRole: 'ngo' as UserRole,
        actorName: payload.rescuerName || payload.rescuedByNgo || 'NGO Rescuer',
        description: payload.rescueNotes || event.description,
      };
    }
    return event;
  });

  const updatedReport: Report = {
    ...currentReport,
    status: payload.status,
    timeline: updatedTimeline,
    arrivalPhotoUrl: payload.arrivalPhotoUrl || currentReport.arrivalPhotoUrl,
    arrivalNotes: payload.arrivalNotes || currentReport.arrivalNotes,
    arrivedAt: payload.arrivedAt || currentReport.arrivedAt || (payload.arrivalPhotoUrl ? now : undefined),
    treatmentPhotoUrl: payload.treatmentPhotoUrl || currentReport.treatmentPhotoUrl,
    treatmentNotes: payload.treatmentNotes || currentReport.treatmentNotes,
    treatedAt: payload.treatedAt || currentReport.treatedAt || (payload.treatmentPhotoUrl ? now : undefined),
    rescueNotes: payload.rescueNotes || currentReport.rescueNotes || payload.arrivalNotes,
    rescuedByNgo: payload.rescuedByNgo || currentReport.rescuedByNgo || currentReport.assignedNgo,
    rescuerName: payload.rescuerName || currentReport.rescuerName,
    verificationProofSentToCitizen: payload.verificationProofSentToCitizen ?? currentReport.verificationProofSentToCitizen,
    updatedAt: now,
  };

  reports[index] = updatedReport;
  await saveLocalReports(reports);

  // Update dog health & rescue status if dogId is linked
  if (updatedReport.dogId) {
    try {
      const dogs = await getLocalDogs();
      const dogIdx = dogs.findIndex((d) => d.dogId === updatedReport.dogId);
      if (dogIdx !== -1) {
        dogs[dogIdx] = {
          ...dogs[dogIdx],
          rescueStatus: payload.status === 'resolved' ? 'rescued' : 'in_progress',
          healthStatus: payload.treatmentPhotoUrl ? 'healthy' : 'under_treatment',
          vaccinationStatus: payload.treatmentPhotoUrl ? 'vaccinated' : dogs[dogIdx].vaccinationStatus,
          updatedAt: now,
        };
        await saveLocalDogs(dogs);
      }
    } catch (e) {
      console.warn('Could not update local dog status:', e);
    }
  }

  // Create real-time in-app notification for the reporting Citizen
  try {
    if (payload.verificationProofSentToCitizen || payload.status === 'resolved') {
      await createNotification({
        userId: updatedReport.reportedBy,
        title: `🐾 Rescue & Treatment Verified! (#${updatedReport.reportId})`,
        message: `${updatedReport.assignedNgo || updatedReport.rescuedByNgo || 'The rescue team'} has reached the location, provided full medical treatment, and uploaded verified photo proof. Tap to view!`,
        type: 'rescue',
        relatedReportId: updatedReport.reportId,
        relatedDogId: updatedReport.dogId,
      });
    } else if (payload.arrivalPhotoUrl && !currentReport.arrivalPhotoUrl) {
      await createNotification({
        userId: updatedReport.reportedBy,
        title: `📍 Rescuer Arrived at Location (#${updatedReport.reportId})`,
        message: `${updatedReport.assignedNgo || updatedReport.rescuedByNgo || 'The rescue team'} has reached the exact coordinates and located the dog. On-site photo verification uploaded.`,
        type: 'rescue',
        relatedReportId: updatedReport.reportId,
        relatedDogId: updatedReport.dogId,
      });
    }
  } catch (notifErr) {
    console.warn('Could not dispatch notification to citizen:', notifErr);
  }

  // Save to Firebase Firestore if configured
  if (isFirebaseConfigured) {
    try {
      await updateDoc(doc(db, COLLECTION, reportId), {
        status: updatedReport.status,
        timeline: updatedReport.timeline,
        arrivalPhotoUrl: updatedReport.arrivalPhotoUrl,
        arrivalNotes: updatedReport.arrivalNotes,
        arrivedAt: updatedReport.arrivedAt,
        treatmentPhotoUrl: updatedReport.treatmentPhotoUrl,
        treatmentNotes: updatedReport.treatmentNotes,
        treatedAt: updatedReport.treatedAt,
        rescueNotes: updatedReport.rescueNotes,
        rescuedByNgo: updatedReport.rescuedByNgo,
        rescuerName: updatedReport.rescuerName,
        verificationProofSentToCitizen: updatedReport.verificationProofSentToCitizen,
        updatedAt: now,
      });
    } catch (e) {
      console.warn('Firestore updateReportRescueVerification error:', e);
    }
  }

  return updatedReport;
}
