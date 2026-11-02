jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn(async (key: string) => store[key] || null),
    setItem: jest.fn(async (key: string, val: string) => {
      store[key] = val;
    }),
    removeItem: jest.fn(async (key: string) => {
      delete store[key];
    }),
    clear: jest.fn(async () => {
      store = {};
    }),
  };
});

import { getCloudConfig, saveCloudConfig, isCloudAIConfigured, isCloudStorageConfigured } from '../src/services/cloud/cloudConfig';
import { uploadImageToFreeCloud, testCloudStorageConnection, uriToBase64 } from '../src/services/cloud/freeCloudStorage';

describe('SafePaws Cloud & Storage Services', () => {
  beforeEach(async () => {
    // Reset config overrides
    await saveCloudConfig({
      geminiApiKey: '',
      cloudinaryCloudName: '',
      cloudinaryUploadPreset: '',
      imgbbApiKey: '',
      preferCloudAI: true,
      preferCloudStorage: true,
    });
  });

  test('cloudConfig correctly detects unconfigured state by default', async () => {
    const aiConfigured = await isCloudAIConfigured();
    const storageConfigured = await isCloudStorageConfigured();
    expect(aiConfigured).toBe(false);
    expect(storageConfigured).toBe(false);
  });

  test('cloudConfig detects configured Gemini API key and Cloudinary settings', async () => {
    await saveCloudConfig({
      geminiApiKey: 'AIzaSyDemoKeyTestOnly1234567890',
      cloudinaryCloudName: 'safepaws-demo',
      cloudinaryUploadPreset: 'safepaws_preset',
    });

    const aiConfigured = await isCloudAIConfigured();
    const storageConfigured = await isCloudStorageConfigured();
    expect(aiConfigured).toBe(true);
    expect(storageConfigured).toBe(true);

    const config = await getCloudConfig();
    expect(config.geminiApiKey).toBe('AIzaSyDemoKeyTestOnly1234567890');
    expect(config.cloudinaryCloudName).toBe('safepaws-demo');
  });

  test('uploadImageToFreeCloud returns existing remote https URL immediately', async () => {
    const remoteUrl = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';
    const result = await uploadImageToFreeCloud(remoteUrl);
    expect(result.success).toBe(true);
    expect(result.url).toBe(remoteUrl);
  });

  test('uploadImageToFreeCloud falls back safely to local URI when offline/unconfigured', async () => {
    const localUri = 'file:///data/user/0/com.safepaws.app/cache/photo.jpg';
    const result = await uploadImageToFreeCloud(localUri);
    expect(result.provider).toBe('local_fallback');
    expect(result.url).toBe(localUri);
  });

  test('uriToBase64 extracts base64 data from data:image URIs', async () => {
    const sampleDataUrl = 'data:image/jpeg;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const b64 = await uriToBase64(sampleDataUrl);
    expect(b64).toContain('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
  });

  test('testCloudStorageConnection reports provider status accurately', async () => {
    const res = await testCloudStorageConnection();
    expect(res).toBeDefined();
    expect(typeof res.connected).toBe('boolean');
    expect(typeof res.provider).toBe('string');
  });
});
