import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../theme/colors';
import { getCloudConfig, saveCloudConfig, SafePawsCloudConfig } from '../services/cloud/cloudConfig';
import { testGeminiCloudConnection } from '../services/ai/geminiCloudAIService';
import { testCloudStorageConnection, uploadToCloudinary, uploadToImgBB } from '../services/cloud/freeCloudStorage';

interface CloudSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export const CloudSettingsModal: React.FC<CloudSettingsModalProps> = ({
  visible,
  onClose,
  onSaved,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [testingGemini, setTestingGemini] = useState<boolean>(false);
  const [testingStorage, setTestingStorage] = useState<boolean>(false);

  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [geminiModel, setGeminiModel] = useState<string>('gemini-2.0-flash');
  const [cloudinaryCloudName, setCloudinaryCloudName] = useState<string>('');
  const [cloudinaryUploadPreset, setCloudinaryUploadPreset] = useState<string>('');
  const [imgbbApiKey, setImgbbApiKey] = useState<string>('');

  const [geminiStatus, setGeminiStatus] = useState<{ connected: boolean; message: string } | null>(null);
  const [storageStatus, setStorageStatus] = useState<{ connected: boolean; message: string } | null>(null);
  const [showKey, setShowKey] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      loadSettings();
    }
  }, [visible]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const config = await getCloudConfig();
      setGeminiApiKey(config.geminiApiKey || '');
      setGeminiModel(config.geminiModel || 'gemini-2.0-flash');
      setCloudinaryCloudName(config.cloudinaryCloudName || '');
      setCloudinaryUploadPreset(config.cloudinaryUploadPreset || '');
      setImgbbApiKey(config.imgbbApiKey || '');

      if (config.geminiApiKey && config.geminiApiKey.length > 10) {
        setGeminiStatus({ connected: true, message: 'Gemini Key Saved' });
      } else {
        setGeminiStatus(null);
      }

      const storeRes = await testCloudStorageConnection();
      setStorageStatus(storeRes);
    } catch (e) {
      console.warn('Failed to load cloud settings:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleTestGemini = async () => {
    if (!geminiApiKey.trim()) {
      Alert.alert('API Key Required', 'Please enter your Google Gemini API key first.');
      return;
    }
    setTestingGemini(true);
    try {
      const res = await testGeminiCloudConnection(geminiApiKey.trim());
      setGeminiStatus(res);
      Alert.alert(
        res.connected ? 'Gemini AI Connected' : 'Connection Failed',
        res.message
      );
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to ping Gemini API.');
    } finally {
      setTestingGemini(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      await saveCloudConfig({
        geminiApiKey: geminiApiKey.trim(),
        geminiModel: geminiModel.trim() || 'gemini-2.0-flash',
        cloudinaryCloudName: cloudinaryCloudName.trim(),
        cloudinaryUploadPreset: cloudinaryUploadPreset.trim(),
        imgbbApiKey: imgbbApiKey.trim(),
        preferCloudAI: true,
        preferCloudStorage: true,
      });

      Alert.alert(
        'Cloud Settings Saved',
        'Your free cloud settings have been updated successfully! AI dog breed recognition and cloud storage will now use these cloud services.',
        [
          {
            text: 'OK',
            onPress: () => {
              if (onSaved) onSaved();
              onClose();
            },
          },
        ]
      );
    } catch (e: any) {
      Alert.alert('Save Failed', e.message || 'Could not persist settings.');
    }
  };

  const openGeminiKeyUrl = () => {
    Linking.openURL('https://aistudio.google.com/app/apikey');
  };

  const openCloudinaryUrl = () => {
    Linking.openURL('https://cloudinary.com/users/register_free');
  };

  const openImgbbUrl = () => {
    Linking.openURL('https://api.imgbb.com/');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.iconCircle}>
                <Ionicons name="cloud-done-outline" size={20} color={colors.primaryLight} />
              </View>
              <View>
                <Text style={styles.modalTitle}>Connect Free Cloud</Text>
                <Text style={styles.modalSub}>AI Dog Vision & Cloud Storage</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.primaryLight} />
              <Text style={styles.loadingText}>Loading cloud configuration...</Text>
            </View>
          ) : (
            <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
              {/* SECTION 1: GOOGLE GEMINI CLOUD VISION AI */}
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionBadge}>
                    <Ionicons name="sparkles" size={14} color="#34D399" />
                    <Text style={styles.sectionBadgeText}>FREE CLOUD AI</Text>
                  </View>
                  <Text style={styles.sectionTitle}>Google Gemini Multimodal Vision</Text>
                </View>
                <Text style={styles.sectionDesc}>
                  Enables state-of-the-art canine vision. Recognizes ANY dog breed in the world (Dachshund, Indie, Rajapalayam, Golden Retriever, etc.) directly on mobile APK with zero PC needed!
                </Text>

                {/* Status Pill */}
                {geminiStatus ? (
                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor: geminiStatus.connected
                          ? 'rgba(16, 185, 129, 0.15)'
                          : 'rgba(239, 68, 68, 0.15)',
                        borderColor: geminiStatus.connected ? '#10B981' : '#EF4444',
                      },
                    ]}
                  >
                    <Ionicons
                      name={geminiStatus.connected ? 'checkmark-circle' : 'alert-circle'}
                      size={16}
                      color={geminiStatus.connected ? '#34D399' : '#F87171'}
                    />
                    <Text
                      style={[
                        styles.statusPillText,
                        { color: geminiStatus.connected ? '#34D399' : '#F87171' },
                      ]}
                    >
                      {geminiStatus.message}
                    </Text>
                  </View>
                ) : null}

                {/* Gemini API Key Input */}
                <Text style={styles.inputLabel}>Gemini API Key</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="AIzaSy..."
                    placeholderTextColor={colors.textMuted}
                    value={geminiApiKey}
                    onChangeText={setGeminiApiKey}
                    secureTextEntry={!showKey}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    style={styles.inputAction}
                    onPress={() => setShowKey(!showKey)}
                  >
                    <Ionicons
                      name={showKey ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>

                {/* Gemini Key Help Link */}
                <TouchableOpacity style={styles.linkRow} onPress={openGeminiKeyUrl}>
                  <Ionicons name="key-outline" size={14} color={colors.primaryLight} />
                  <Text style={styles.linkText}>Get 100% Free Gemini API Key at Google AI Studio</Text>
                  <Ionicons name="open-outline" size={13} color={colors.primaryLight} />
                </TouchableOpacity>

                {/* Test Gemini Button */}
                <TouchableOpacity
                  style={styles.testBtn}
                  onPress={handleTestGemini}
                  disabled={testingGemini}
                >
                  {testingGemini ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="flash-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.testBtnText}>Test Gemini Vision Connection</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {/* SECTION 2: FREE CLOUD STORAGE */}
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={[styles.sectionBadge, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                    <Ionicons name="cloud-upload-outline" size={14} color="#60A5FA" />
                    <Text style={[styles.sectionBadgeText, { color: '#60A5FA' }]}>FREE STORAGE</Text>
                  </View>
                  <Text style={styles.sectionTitle}>Cloudinary / ImgBB Free Storage</Text>
                </View>
                <Text style={styles.sectionDesc}>
                  Stores dog photos and incident images permanently on the cloud with public HTTPS URLs. Accessible worldwide across mobile APK, web, and friends' devices.
                </Text>

                {/* Option A: Cloudinary */}
                <Text style={styles.subHeading}>Option 1: Cloudinary (25 GB Free Storage)</Text>
                <Text style={styles.inputLabel}>Cloud Name</Text>
                <TextInput
                  style={styles.textInputFull}
                  placeholder="e.g. safepaws-cloud"
                  placeholderTextColor={colors.textMuted}
                  value={cloudinaryCloudName}
                  onChangeText={setCloudinaryCloudName}
                  autoCapitalize="none"
                />

                <Text style={styles.inputLabel}>Unsigned Upload Preset</Text>
                <TextInput
                  style={styles.textInputFull}
                  placeholder="e.g. safepaws_preset (unsigned)"
                  placeholderTextColor={colors.textMuted}
                  value={cloudinaryUploadPreset}
                  onChangeText={setCloudinaryUploadPreset}
                  autoCapitalize="none"
                />

                <TouchableOpacity style={styles.linkRow} onPress={openCloudinaryUrl}>
                  <Ionicons name="link-outline" size={14} color={colors.primaryLight} />
                  <Text style={styles.linkText}>Create Free Cloudinary Account (25GB Free)</Text>
                  <Ionicons name="open-outline" size={13} color={colors.primaryLight} />
                </TouchableOpacity>

                {/* Option B: ImgBB */}
                <View style={{ marginTop: spacing.md }}>
                  <Text style={styles.subHeading}>Option 2: ImgBB (Free Direct Image API)</Text>
                  <Text style={styles.inputLabel}>ImgBB API Key</Text>
                  <TextInput
                    style={styles.textInputFull}
                    placeholder="e.g. 1a2b3c4d5e..."
                    placeholderTextColor={colors.textMuted}
                    value={imgbbApiKey}
                    onChangeText={setImgbbApiKey}
                    autoCapitalize="none"
                  />

                  <TouchableOpacity style={styles.linkRow} onPress={openImgbbUrl}>
                    <Ionicons name="link-outline" size={14} color={colors.primaryLight} />
                    <Text style={styles.linkText}>Get Free ImgBB API Key at api.imgbb.com</Text>
                    <Ionicons name="open-outline" size={13} color={colors.primaryLight} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* SAVE BUTTON */}
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveSettings}>
                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>Save & Apply Cloud Configuration</Text>
              </TouchableOpacity>
              <View style={{ height: 30 }} />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 20, 0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    maxHeight: '92%',
    padding: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(30, 92, 179, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  modalSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingBox: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
    marginTop: spacing.md,
    fontSize: 13,
  },
  scrollArea: {
    marginTop: spacing.xs,
  },
  sectionCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.65)',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    marginBottom: spacing.xs,
  },
  sectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  sectionBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#34D399',
    letterSpacing: 0.5,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F1F5F9',
  },
  sectionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
    marginBottom: spacing.md,
  },
  subHeading: {
    fontSize: 13,
    fontWeight: '600',
    color: '#93C5FD',
    marginBottom: spacing.xs,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
    marginTop: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: spacing.sm,
  },
  textInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    paddingVertical: Platform.OS === 'ios' ? 12 : 9,
  },
  textInputFull: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: spacing.sm,
    paddingVertical: Platform.OS === 'ios' ? 12 : 9,
    color: '#FFFFFF',
    fontSize: 13,
  },
  inputAction: {
    padding: 6,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  linkText: {
    fontSize: 11,
    color: colors.primaryLight,
    fontWeight: '600',
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: spacing.md,
  },
  testBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.secondary,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: spacing.sm,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
