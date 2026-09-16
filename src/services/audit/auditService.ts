import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, addDoc, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { AuditLog, AuditAction, UserRole } from '../../types';

const AUDIT_STORAGE_KEY = 'safepaws_audit_logs';

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    logId: 'audit-001',
    actorId: 'admin-root',
    actorName: 'System SuperAdmin',
    actorRole: 'admin',
    action: 'NGO_APPROVED',
    targetId: 'demo-ngo-1',
    targetType: 'user',
    details: 'Verified 80G registration certificate for Blue Cross Society',
    timestamp: '2026-08-15T10:30:00.000Z',
  },
  {
    logId: 'audit-002',
    actorId: 'admin-root',
    actorName: 'System SuperAdmin',
    actorRole: 'admin',
    action: 'VET_APPROVED',
    targetId: 'demo-vet-1',
    targetType: 'user',
    details: 'Verified state veterinary council registration license VET-TN-2022-8819',
    timestamp: '2026-08-16T14:15:00.000Z',
  },
  {
    logId: 'audit-003',
    actorId: 'gov-001',
    actorName: 'R. Senthil Nathan',
    actorRole: 'government',
    action: 'REPORT_STATUS_CHANGED',
    targetId: 'rep-101',
    targetType: 'report',
    details: 'Triage priority upgraded to EMERGENCY due to bite risk',
    timestamp: '2026-08-20T09:00:00.000Z',
  },
];

export async function logAuditAction(
  actorId: string,
  actorName: string,
  actorRole: UserRole,
  action: AuditAction,
  targetId: string,
  targetType: 'user' | 'report' | 'dog' | 'vaccination' | 'adoption',
  details: string
): Promise<AuditLog> {
  const newLog: AuditLog = {
    logId: `audit-${Date.now()}`,
    actorId,
    actorName,
    actorRole,
    action,
    targetId,
    targetType,
    details,
    timestamp: new Date().toISOString(),
  };

  try {
    if (isFirebaseConfigured) {
      await addDoc(collection(db, 'auditLogs'), newLog);
    }
  } catch (err) {
    console.warn('Firebase audit log write notice:', err);
  }

  // Always persist locally
  try {
    const raw = await AsyncStorage.getItem(AUDIT_STORAGE_KEY);
    const existing: AuditLog[] = raw ? JSON.parse(raw) : INITIAL_AUDIT_LOGS;
    const updated = [newLog, ...existing];
    await AsyncStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Local audit log write error:', err);
  }

  return newLog;
}

export async function getAuditLogs(limitCount: number = 50): Promise<AuditLog[]> {
  try {
    if (isFirebaseConfigured) {
      const q = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(limitCount));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => d.data() as AuditLog);
      }
    }
  } catch (err) {
    console.warn('Firebase audit log fetch notice:', err);
  }

  // Fallback to local storage
  try {
    const raw = await AsyncStorage.getItem(AUDIT_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw).slice(0, limitCount);
    }
    await AsyncStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(INITIAL_AUDIT_LOGS));
    return INITIAL_AUDIT_LOGS.slice(0, limitCount);
  } catch (err) {
    console.warn('Local audit log fetch error:', err);
    return INITIAL_AUDIT_LOGS;
  }
}
