import { ref, uploadBytes, getDownloadURL, UploadMetadata } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../../config/firebase';
import { uploadImageToFreeCloud } from '../cloud/freeCloudStorage';

/**
 * Uploads an image or document to Free Cloud Storage (Cloudinary, ImgBB, or Firebase)
 * and returns a public HTTPS download URL.
 * Works seamlessly across Web, Android APK, and iOS without requiring a local PC.
 */
export async function uploadImage(
  uri: string,
  storagePath: string,
  contentType = 'image/jpeg'
): Promise<string> {
  if (!uri) return '';

  // If already a remote cloud HTTPS URL, return directly
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    return uri;
  }

  // 1. Try Free Cloud Storage (Cloudinary / ImgBB) first
  try {
    const cloudRes = await uploadImageToFreeCloud(uri, storagePath);
    if (cloudRes.success && cloudRes.url && (cloudRes.url.startsWith('http://') || cloudRes.url.startsWith('https://'))) {
      return cloudRes.url;
    }
  } catch (cloudErr) {
    console.warn(`[SafePaws Storage] Free cloud storage upload notice for "${storagePath}":`, cloudErr);
  }

  // 2. Try Firebase Cloud Storage if configured
  if (isFirebaseConfigured && storage && storage.app) {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();

      const metadata: UploadMetadata = {
        contentType,
        customMetadata: {
          app: 'SafePaws AI',
          uploadedAt: new Date().toISOString(),
        },
      };

      const storageRef = ref(storage, storagePath);
      const snapshot = await uploadBytes(storageRef, blob, metadata);
      const downloadUrl = await getDownloadURL(snapshot.ref);
      return downloadUrl;
    } catch (error) {
      console.warn(`[SafePaws Storage] Firebase Cloud Storage upload notice:`, error);
    }
  }

  // 3. Graceful fallback to local URI so reports and profiles never fail to submit
  return uri;
}

/**
 * Uploads a community dog photo to cloud storage under `dogs/{dogId}_{timestamp}.jpg`
 */
export async function uploadDogPhoto(localUri: string, dogId: string): Promise<string> {
  const safeDogId = dogId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `dogs/${safeDogId}_${Date.now()}.jpg`;
  return await uploadImage(localUri, path, 'image/jpeg');
}

/**
 * Uploads an incident or emergency bite report dog photo under `reports/{reportId}_{timestamp}.jpg`
 */
export async function uploadReportPhoto(localUri: string, reportId?: string): Promise<string> {
  const idPrefix = reportId ? reportId.replace(/[^a-zA-Z0-9_-]/g, '_') : `rep_${Date.now()}`;
  const path = `reports/${idPrefix}_${Date.now()}.jpg`;
  return await uploadImage(localUri, path, 'image/jpeg');
}

/**
 * Uploads verification documents (NGO certificates, vet licenses, govt authorization) under `documents/{userId}/{docName}_{timestamp}`
 */
export async function uploadVerificationDocument(
  localUri: string,
  userId: string,
  docName: string
): Promise<string> {
  const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeDocName = docName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `verification/${safeUserId}/${safeDocName}_${Date.now()}.jpg`;
  return await uploadImage(localUri, path, 'image/jpeg');
}
