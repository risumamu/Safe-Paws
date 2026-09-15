import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';

export default function ReportPhotoStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();
  const [photoUri, setPhotoUri] = useState<string>(draft.photoUri || '');
  const [errorMsg, setErrorMsg] = useState('');

  const handleTakePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Camera Permission Required',
          'SafePaws needs access to your camera to photograph street dogs.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const uri = result.assets[0].uri;
        setPhotoUri(uri);
        updateDraft({ photoUri: uri });
        setErrorMsg('');
      }
    } catch (e: any) {
      setErrorMsg('Could not launch camera: ' + e.message);
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Photo Library Permission',
          'SafePaws needs access to your photo library to select a dog photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const uri = result.assets[0].uri;
        setPhotoUri(uri);
        updateDraft({ photoUri: uri });
        setErrorMsg('');
      }
    } catch (e: any) {
      setErrorMsg('Could not open gallery: ' + e.message);
    }
  };

  const handleContinue = () => {
    if (!photoUri) {
      setErrorMsg('Please capture or select a photo of the dog before continuing.');
      return;
    }
    updateDraft({ photoUri });
    router.push('/report/location');
  };

  // Demo helper: allows using a sample photo when running on desktop or emulator without camera
  const handleUseSamplePhoto = () => {
    const sampleUri = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80';
    setPhotoUri(sampleUri);
    updateDraft({ photoUri: sampleUri });
    setErrorMsg('');
  };

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={1}
        title="Capture Dog Photo"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.instruction}>
          Take a clear photo of the dog to assist responders with identification, injury triage, and AI classification.
        </Text>

        {errorMsg ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* Photo View / Placeholder */}
        <View style={styles.photoContainer}>
          {photoUri ? (
            <View style={styles.previewWrapper}>
              <Image source={{ uri: photoUri }} style={styles.previewImage} resizeMode="cover" />
              <View style={styles.previewOverlayBadge}>
                <Ionicons name="checkmark-circle" size={16} color={colors.status.green} />
                <Text style={styles.previewOverlayText}>Photo Attached</Text>
              </View>
            </View>
          ) : (
            <View style={styles.placeholderBox}>
              <Ionicons name="camera-outline" size={64} color={colors.textMuted} />
              <Text style={styles.placeholderTitle}>No Photo Selected</Text>
              <Text style={styles.placeholderSubtitle}>
                Use your device camera or choose from your gallery
              </Text>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.actionCard} onPress={handleTakePhoto}>
            <View style={[styles.actionIconCircle, { backgroundColor: colors.primaryMuted }]}>
              <Ionicons name="camera" size={24} color={colors.primary} />
            </View>
            <Text style={styles.actionCardTitle}>Take Photo</Text>
            <Text style={styles.actionCardSub}>Open Camera</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard} onPress={handlePickFromGallery}>
            <View style={[styles.actionIconCircle, { backgroundColor: colors.status.blueLight }]}>
              <Ionicons name="images" size={24} color={colors.status.blue} />
            </View>
            <Text style={styles.actionCardTitle}>Gallery</Text>
            <Text style={styles.actionCardSub}>Pick from album</Text>
          </TouchableOpacity>
        </View>

        {/* Demo Helper */}
        <TouchableOpacity style={styles.demoSampleBtn} onPress={handleUseSamplePhoto}>
          <Ionicons name="color-wand-outline" size={16} color={colors.primary} />
          <Text style={styles.demoSampleText}>Load Demo Photo (For Test/Emulator)</Text>
        </TouchableOpacity>

        {photoUri ? (
          <View style={styles.retakeRow}>
            <TouchableOpacity
              style={styles.retakeButton}
              onPress={() => {
                setPhotoUri('');
                updateDraft({ photoUri: '' });
              }}
            >
              <Ionicons name="trash-outline" size={16} color={colors.status.red} />
              <Text style={styles.retakeText}>Remove Photo</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Button
          title="Continue to Location"
          onPress={handleContinue}
          size="large"
          disabled={!photoUri}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.base,
    paddingBottom: 80,
  },
  instruction: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.base,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.redLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.base,
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    color: colors.status.redText,
    flex: 1,
  },
  photoContainer: {
    marginBottom: spacing.lg,
  },
  previewWrapper: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.primary,
    height: 260,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewOverlayBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  previewOverlayText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  placeholderBox: {
    height: 220,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  placeholderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  placeholderSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: spacing.base,
  },
  actionCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  actionCardSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  demoSampleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    gap: 6,
    marginBottom: spacing.md,
  },
  demoSampleText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  retakeRow: {
    alignItems: 'center',
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: spacing.xs,
  },
  retakeText: {
    fontSize: 13,
    color: colors.status.red,
    fontWeight: '600',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    padding: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
