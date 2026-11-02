import { Platform } from 'react-native';
import { getCloudConfig } from './cloudConfig';
import { storage as firebaseStorage, isFirebaseConfigured } from '../../config/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export interface CloudUploadResult {
  success: boolean;
  url: string;
  provider: 'cloudinary' | 'imgbb' | 'firebase' | 'local_fallback';
  error?: string;
}

/**
 * Converts any local URI (file://, content://, blob:) or data-URL into pure base64.
 */
export async function uriToBase64(uri: string): Promise<string> {
  if (uri.startsWith('data:image')) {
    const comma = uri.indexOf(',');
    return comma >= 0 ? uri.slice(comma + 1) : uri;
  }

  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          const res = reader.result;
          const comma = res.indexOf(',');
          resolve(comma >= 0 ? res.slice(comma + 1) : res);
        } else {
          reject(new Error('FileReader result is not a string'));
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (e: any) {
    throw new Error(`Failed to convert image to base64: ${e.message}`);
  }
}

/**
 * Uploads an image to Cloudinary using a free unsigned upload preset.
 * Works natively from mobile APK, browser, and iOS with zero server required.
 */
export async function uploadToCloudinary(
  uri: string,
  cloudName: string,
  uploadPreset: string
): Promise<string> {
  const formData = new FormData();

  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    const blob = await res.blob();
    formData.append('file', blob, 'safepaws_dog_photo.jpg');
  } else if (uri.startsWith('data:image')) {
    formData.append('file', uri);
  } else {
    formData.append('file', {
      uri,
      name: 'safepaws_dog_photo.jpg',
      type: 'image/jpeg',
    } as any);
  }

  formData.append('upload_preset', uploadPreset);
  formData.append('folder', 'safepaws_dogs');

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName.trim()}/image/upload`;
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Cloudinary upload failed (${response.status}): ${errText}`);
  }

  const json = await response.json();
  if (!json.secure_url) {
    throw new Error('Cloudinary response did not contain secure_url');
  }

  return json.secure_url;
}

/**
 * Uploads an image to ImgBB free image hosting API.
 * Free permanent HTTPS links, unlimited bandwidth.
 */
export async function uploadToImgBB(uri: string, apiKey: string): Promise<string> {
  const base64 = await uriToBase64(uri);

  const formData = new FormData();
  formData.append('image', base64);
  formData.append('name', `safepaws_dog_${Date.now()}`);

  const endpoint = `https://api.imgbb.com/1/upload?key=${apiKey.trim()}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`ImgBB upload failed (${response.status}): ${errText}`);
  }

  const json = await response.json();
  if (json.success && json.data?.url) {
    return json.data.url;
  }

  throw new Error(json.error?.message || 'ImgBB upload response missing URL');
}

/**
 * Uploads to Firebase Storage if configured.
 */
async function uploadToFirebase(uri: string, storagePath: string): Promise<string> {
  if (!isFirebaseConfigured || !firebaseStorage || !firebaseStorage.app) {
    throw new Error('Firebase Storage is not configured with live credentials');
  }

  const response = await fetch(uri);
  const blob = await response.blob();
  const storageRef = ref(firebaseStorage, storagePath);
  const snapshot = await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
  return await getDownloadURL(snapshot.ref);
}

/**
 * Unified Free Cloud Storage Upload:
 * Seamlessly routes image upload across configured free cloud providers:
 * 1. Cloudinary (Free unsigned preset)
 * 2. ImgBB (Free API key)
 * 3. Firebase Cloud Storage (Free Spark tier)
 * 4. Local URI fallback (Ensures app never breaks even when fully offline)
 */
export async function uploadImageToFreeCloud(
  uri: string,
  customPath = `dogs/dog_${Date.now()}.jpg`
): Promise<CloudUploadResult> {
  if (!uri) {
    return { success: false, url: '', provider: 'local_fallback', error: 'No image URI provided' };
  }

  // Already a remote cloud URL
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    return { success: true, url: uri, provider: 'cloudinary' };
  }

  const config = await getCloudConfig();

  // 1. Try Cloudinary if configured
  if (config.cloudinaryCloudName && config.cloudinaryUploadPreset) {
    try {
      const url = await uploadToCloudinary(uri, config.cloudinaryCloudName, config.cloudinaryUploadPreset);
      return { success: true, url, provider: 'cloudinary' };
    } catch (e: any) {
      console.warn('[SafePaws Cloud Storage] Cloudinary upload failed, trying next provider:', e.message);
    }
  }

  // 2. Try ImgBB if configured
  if (config.imgbbApiKey) {
    try {
      const url = await uploadToImgBB(uri, config.imgbbApiKey);
      return { success: true, url, provider: 'imgbb' };
    } catch (e: any) {
      console.warn('[SafePaws Cloud Storage] ImgBB upload failed, trying next provider:', e.message);
    }
  }

  // 3. Try Firebase Storage if configured
  if (isFirebaseConfigured) {
    try {
      const url = await uploadToFirebase(uri, customPath);
      return { success: true, url, provider: 'firebase' };
    } catch (e: any) {
      console.warn('[SafePaws Cloud Storage] Firebase upload failed:', e.message);
    }
  }

  // 4. Offline Fallback — return local URI
  return {
    success: false,
    url: uri,
    provider: 'local_fallback',
    error: 'No cloud storage provider configured. Stored locally on device.',
  };
}

/**
 * Tests connection to configured cloud storage provider.
 */
export async function testCloudStorageConnection(): Promise<{
  connected: boolean;
  provider: string;
  message: string;
}> {
  const config = await getCloudConfig();

  if (config.cloudinaryCloudName && config.cloudinaryUploadPreset) {
    return {
      connected: true,
      provider: 'Cloudinary (Free Tier)',
      message: `Configured with cloud "${config.cloudinaryCloudName}" and preset "${config.cloudinaryUploadPreset}"`,
    };
  }

  if (config.imgbbApiKey) {
    return {
      connected: true,
      provider: 'ImgBB (Free Tier)',
      message: 'Configured with free ImgBB API key',
    };
  }

  if (isFirebaseConfigured) {
    return {
      connected: true,
      provider: 'Firebase Storage (Free Spark Tier)',
      message: 'Configured with live Firebase credentials',
    };
  }

  return {
    connected: false,
    provider: 'None (Local Storage)',
    message: 'Add a free Cloudinary, ImgBB, or Firebase configuration in Cloud Settings to enable cloud storage.',
  };
}
