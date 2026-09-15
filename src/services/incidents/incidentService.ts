import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { BiteIncident } from '../../types';

const STORAGE_KEY = 'safepaws_incidents';
const COLLECTION = 'incidents';

const INITIAL_INCIDENTS: BiteIncident[] = [
  {
    incidentId: 'INC-2026-001',
    reportedBy: 'demo-citizen-1',
    reporterName: 'Kavitha R',
    reporterPhone: '+91 98401 23456',
    incidentDate: '2026-09-02T19:30:00Z',
    locationAddress: 'Kodambakkam High Road, Chennai',
    latitude: 13.0515,
    longitude: 80.2295,
    numberOfDogs: 3,
    injurySeverity: 'moderate',
    medicalAttentionSought: true,
    photoUrl: '',
    description: 'Pack of territorial street dogs chased two-wheeler; minor scratch on pillion rider.',
    status: 'patrol_dispatched',
    createdAt: '2026-09-02T20:00:00Z',
  },
  {
    incidentId: 'INC-2026-002',
    reportedBy: 'demo-citizen-2',
    reporterName: 'Manoj S',
    reporterPhone: '+91 94441 56789',
    incidentDate: '2026-09-11T21:15:00Z',
    locationAddress: 'Velachery Main Road, Chennai',
    latitude: 12.9815,
    longitude: 80.2180,
    numberOfDogs: 1,
    injurySeverity: 'minor',
    medicalAttentionSought: true,
    photoUrl: '',
    description: 'Dog startled near garbage bin snapped at pedestrian leg.',
    status: 'investigating',
    createdAt: '2026-09-11T21:45:00Z',
  },
];

export async function getAllIncidents(): Promise<BiteIncident[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_INCIDENTS));
      return INITIAL_INCIDENTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_INCIDENTS;
  }
}

export async function reportBiteIncident(
  data: Omit<BiteIncident, 'incidentId' | 'status' | 'createdAt'>
): Promise<BiteIncident> {
  const existing = await getAllIncidents();
  const incidentId = `INC-${new Date().getFullYear()}-${String(existing.length + 1).padStart(3, '0')}`;
  const now = new Date().toISOString();

  const newIncident: BiteIncident = {
    ...data,
    incidentId,
    status: 'reported',
    createdAt: now,
  };

  existing.unshift(newIncident);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(existing));

  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(db, COLLECTION, incidentId), newIncident);
    } catch (e) {
      console.warn('Firestore reportBiteIncident error:', e);
    }
  }

  return newIncident;
}
