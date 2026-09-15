import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../../config/firebase';

export async function uploadImage(
  uri: string,
  storagePath: string
): Promise<string> {
  if (!uri) return '';

  // If already remote HTTP URL or Firebase not configured, return URI directly
  if (uri.startsWith('http://') || uri.startsWith('https://') || !isFirebaseConfigured) {
    return uri;
  }

  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    const storageRef = ref(storage, storagePath);
    const snapshot = await uploadBytes(storageRef, blob);
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return downloadUrl;
  } catch (error) {
    console.warn('Firebase storage upload failed, using local URI fallback:', error);
    return uri;
  }
}
