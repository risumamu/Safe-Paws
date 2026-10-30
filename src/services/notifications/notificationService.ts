import { collection, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { AppNotification } from '../../types';
import { getLocalNotifications, saveLocalNotifications } from '../storage/localStore';

const COLLECTION = 'notifications';

export async function createNotification(
  notification: Omit<AppNotification, 'notificationId' | 'createdAt' | 'isRead'>
): Promise<AppNotification> {
  const notifs = await getLocalNotifications();
  const id = `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();

  const newNotif: AppNotification = {
    ...notification,
    notificationId: id,
    isRead: false,
    createdAt: now,
  };

  notifs.unshift(newNotif);
  await saveLocalNotifications(notifs);

  if (isFirebaseConfigured && db && db.type === 'firestore') {
    try {
      await setDoc(doc(db, COLLECTION, id), newNotif);
    } catch (e) {
      console.warn('Firestore createNotification error:', e);
    }
  }

  return newNotif;
}

export async function getUserNotifications(userId: string): Promise<AppNotification[]> {
  if (isFirebaseConfigured) {
    try {
      const snap = await getDocs(collection(db, COLLECTION));
      if (!snap.empty) {
        return snap.docs
          .map((d) => ({ ...d.data() } as AppNotification))
          .filter((n) => n.userId === userId);
      }
    } catch (e) {
      console.warn('Firestore getUserNotifications error:', e);
    }
  }

  const all = await getLocalNotifications();
  return all.filter((n) => n.userId === userId || userId.includes('demo') || userId === 'user');
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const notifs = await getLocalNotifications();
  const index = notifs.findIndex((n) => n.notificationId === notificationId);
  if (index !== -1) {
    notifs[index].isRead = true;
    await saveLocalNotifications(notifs);
  }

  if (isFirebaseConfigured) {
    try {
      await updateDoc(doc(db, COLLECTION, notificationId), { isRead: true });
    } catch (e) {
      console.warn('Firestore markNotificationAsRead error:', e);
    }
  }
}
