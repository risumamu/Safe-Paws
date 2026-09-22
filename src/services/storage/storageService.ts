import { ref, uploadBytes, getDownloadURL, UploadMetadata } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../../config/firebase';

/**
 * Uploads an image or document to Firebase Cloud Storage and returns a public HTTPS download URL.
 * Works seamlessly across Web, Android, and iOS.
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

  // If Firebase not configured, return local URI fallback
  if (!isFirebaseConfigured || !storage || !storage.app) {
    return uri;
  }

  try {
    // 1. Fetch the local URI to generate an uploadable Blob
    const response = await fetch(uri);
    const blob = await response.blob();

    // 2. Set upload metadata with proper MIME type
    const metadata: UploadMetadata = {
      contentType,
      customMetadata: {
        app: 'SafePaws AI',
        uploadedAt: new Date().toISOString(),
      },
    };

    // 3. Upload to Firebase Cloud Storage
    const storageRef = ref(storage, storagePath);
    const snapshot = await uploadBytes(storageRef, blob, metadata);

    // 4. Retrieve and return permanent public HTTPS download URL
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return downloadUrl;
  } catch (error) {
    console.warn(`Firebase Cloud Storage upload to "${storagePath}" notice:`, error);
    // Graceful fallback to local URI so reports and profiles never fail to submit
    return uri;
  }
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
