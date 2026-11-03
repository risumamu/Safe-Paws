import AsyncStorage from '@react-native-async-storage/async-storage';

export const CLOUD_CONFIG_STORAGE_KEY = '@safepaws_cloud_config';

export interface SafePawsCloudConfig {
  geminiApiKey?: string;
  geminiModel?: string;
  cloudinaryCloudName?: string;
  cloudinaryUploadPreset?: string;
  imgbbApiKey?: string;
  preferCloudAI: boolean;
  preferCloudStorage: boolean;
}

// Default initial config derived from environment variables
const DEFAULT_CONFIG: SafePawsCloudConfig = {
  geminiApiKey: process.env.EXPO_PUBLIC_GEMINI_API_KEY || '',
  geminiModel: process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.5-flash-lite',
  cloudinaryCloudName: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
  cloudinaryUploadPreset: process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '',
  imgbbApiKey: process.env.EXPO_PUBLIC_IMGBB_API_KEY || '',
  preferCloudAI: true,
  preferCloudStorage: true,
};

let cachedConfig: SafePawsCloudConfig | null = null;

/**
 * Loads cloud configuration, merging stored user overrides with environment variables.
 */
export async function getCloudConfig(): Promise<SafePawsCloudConfig> {
  if (cachedConfig) {
    return cachedConfig;
  }

  try {
    const raw = await AsyncStorage.getItem(CLOUD_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      cachedConfig = {
        ...DEFAULT_CONFIG,
        ...parsed,
        // Ensure env takes priority if stored value is empty
        geminiApiKey: parsed.geminiApiKey || DEFAULT_CONFIG.geminiApiKey,
        cloudinaryCloudName: parsed.cloudinaryCloudName || DEFAULT_CONFIG.cloudinaryCloudName,
        cloudinaryUploadPreset: parsed.cloudinaryUploadPreset || DEFAULT_CONFIG.cloudinaryUploadPreset,
        imgbbApiKey: parsed.imgbbApiKey || DEFAULT_CONFIG.imgbbApiKey,
      };
      return cachedConfig!;
    }
  } catch (e) {
    console.warn('[SafePaws Cloud] Failed to load stored cloud config:', e);
  }

  cachedConfig = { ...DEFAULT_CONFIG };
  return cachedConfig;
}

/**
 * Saves updated cloud configuration overrides to AsyncStorage.
 */
export async function saveCloudConfig(overrides: Partial<SafePawsCloudConfig>): Promise<SafePawsCloudConfig> {
  const current = await getCloudConfig();
  const updated: SafePawsCloudConfig = {
    ...current,
    ...overrides,
  };

  cachedConfig = updated;
  try {
    await AsyncStorage.setItem(CLOUD_CONFIG_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('[SafePaws Cloud] Failed to persist cloud config:', e);
  }

  return updated;
}

/**
 * Checks if cloud AI is ready to use (Gemini API key is configured).
 */
export async function isCloudAIConfigured(): Promise<boolean> {
  const config = await getCloudConfig();
  return Boolean(config.geminiApiKey && config.geminiApiKey.trim().length > 10);
}

/**
 * Checks if free cloud storage is configured (Cloudinary, ImgBB, or Firebase).
 */
export async function isCloudStorageConfigured(): Promise<boolean> {
  const config = await getCloudConfig();
  const hasCloudinary = Boolean(config.cloudinaryCloudName && config.cloudinaryUploadPreset);
  const hasImgbb = Boolean(config.imgbbApiKey && config.imgbbApiKey.trim().length > 10);
  return hasCloudinary || hasImgbb;
}
