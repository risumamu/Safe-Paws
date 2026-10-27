import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { aiService } from '../../src/services/ai/aiService';
import { getCurrentLiveLocation } from '../../src/services/location/locationService';
import { AIAnalysisResult } from '../../src/types';
import { ALL_WORLD_BREEDS } from '../../src/data/breeds';

export default function ReportPhotoStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const [photoUri, setPhotoUri] = useState<string>(draft.photoUri || '');
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(draft.aiAnalysis || null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [noDogWarning, setNoDogWarning] = useState<string>('');
  const [showBreedModal, setShowBreedModal] = useState<boolean>(false);
  const [breedSearchQuery, setBreedSearchQuery] = useState<string>('');

  const filteredBreeds = useMemo(() => {
    if (!breedSearchQuery.trim()) {
      return ALL_WORLD_BREEDS;
    }
    const q = breedSearchQuery.toLowerCase().trim();
    return ALL_WORLD_BREEDS.filter((b) => b.toLowerCase().includes(q));
  }, [breedSearchQuery]);

  const handleSelectBreed = (selectedBreed: string) => {
    setShowBreedModal(false);
    setBreedSearchQuery('');
    if (analysisResult) {
      const updated: AIAnalysisResult = {
        ...analysisResult,
        breed: {
          ...analysisResult.breed,
          label: selectedBreed,
          confidence: 0.99,
          notes: `User confirmed breed: ${selectedBreed}.`,
        },
      };
      setAnalysisResult(updated);
      updateDraft({
        confirmedAttributes: {
          breed: selectedBreed,
          ageGroup: draft.confirmedAttributes?.ageGroup || analysisResult.age_group.label || 'Adult',
          coatColour: draft.confirmedAttributes?.coatColour || analysisResult.coat_colour.label || 'Brown',
        },
        dogDetails: {
          ...draft.dogDetails,
          breed: selectedBreed,
        },
      });
    }
  };

  /**
   * Executes the AI Dog Image Analysis pipeline and automatically populates draft details.
   */
  const executeAiAnalysis = async (uri: string, isFromCamera: boolean) => {
    if (!uri || analyzing) return;
    setAnalyzing(true);
    setErrorMsg('');
    setNoDogWarning('');

    try {
      const result = await aiService.analyzeDogImage(uri, {
        description: isFromCamera ? 'Camera capture report' : 'Uploaded gallery image report',
        reportType: draft.reportType,
      });

      setAnalysisResult(result);

      // Validate canine presence
      if (!result.dogDetected) {
        const warning = result.uncertainty_warning || 'No dog detected. Please upload or capture a clear dog photograph.';
        setNoDogWarning(warning);
        updateDraft({
          photoUri: uri,
          aiAnalysis: result,
          originalAiPredictions: undefined,
          confirmedAttributes: undefined,
        });
        return;
      }

      // Automatically populate dog details from AI predictions
      updateDraft({
        photoUri: uri,
        aiAnalysis: result,
        originalAiPredictions: {
          breed: result.breed,
          age_group: result.age_group,
          coat_colour: result.coat_colour,
          visible_injury: result.visible_injury,
        },
        confirmedAttributes: {
          breed: result.breed.label,
          ageGroup: result.age_group.label,
          coatColour: result.coat_colour.label,
        },
        corrections: {
          breedCorrected: false,
          ageGroupCorrected: false,
          coatColourCorrected: false,
        },
        dogDetails: {
          ...draft.dogDetails,
          breed: result.breed.label || draft.dogDetails.breed,
          color: result.coat_colour?.label || draft.dogDetails.color,
          approximateAge: result.age_group?.label || draft.dogDetails.approximateAge,
          visibleInjury: result.possibleInjury,
        },
      });
    } catch (err: any) {
      console.warn('AI Analysis failed on photo select:', err);
      setErrorMsg('AI analysis encountered a network issue. You can still proceed or retry.');
    } finally {
      setAnalyzing(false);
    }
  };

  /**
   * Section A: Open Camera
   * Requests camera & location permission, records capture-time GPS coordinates,
   * associates timestamp, and triggers AI analysis immediately.
   */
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

      // Try capturing GPS at capture time
      let captureGpsLocation: any = null;
      try {
        captureGpsLocation = await getCurrentLiveLocation();
      } catch (locErr) {
        console.warn('Could not acquire GPS at camera capture time:', locErr);
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.85,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        const now = new Date().toISOString();
        setPhotoUri(uri);

        // Pre-fill location from camera capture-time GPS
        if (captureGpsLocation) {
          updateDraft({
            photoUri: uri,
            latitude: captureGpsLocation.latitude,
            longitude: captureGpsLocation.longitude,
            address: captureGpsLocation.address,
            locationSource: 'capture_gps',
            locationConfirmationStatus: 'confirmed',
            sightingTimestamp: now,
          });
        } else {
          updateDraft({
            photoUri: uri,
            locationSource: 'manual_map',
            locationConfirmationStatus: 'unconfirmed',
            sightingTimestamp: now,
          });
        }

        // Run AI analysis automatically
        await executeAiAnalysis(uri, true);
      }
    } catch (e: any) {
      setErrorMsg('Could not launch camera: ' + e.message);
    }
  };

  /**
   * Section A: Upload Image (Gallery)
   * Opens device gallery, sets locationSource to address_search / manual_map,
   * leaves confirmation unconfirmed (prompting user in Step 2), and runs AI analysis.
   */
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
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.85,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        setPhotoUri(uri);

        // Uploaded image does NOT silently take device location
        updateDraft({
          photoUri: uri,
          locationSource: 'address_search',
          locationConfirmationStatus: 'unconfirmed',
          sightingTimestamp: new Date().toISOString(),
        });

        // Run AI analysis automatically
        await executeAiAnalysis(uri, false);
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
    if (analysisResult && !analysisResult.dogDetected) {
      Alert.alert(
        'No Dog Detected',
        'Our visual screening did not detect a canine in this image. Please upload or photograph a street dog.'
      );
      return;
    }
    router.push('/report/location');
  };

  // Demo helper for desktop/emulator testing
  const handleUseSamplePhoto = async () => {
    const sampleUri = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80';
    setPhotoUri(sampleUri);
    updateDraft({
      photoUri: sampleUri,
      locationSource: 'address_search',
      locationConfirmationStatus: 'unconfirmed',
      sightingTimestamp: new Date().toISOString(),
    });
    await executeAiAnalysis(sampleUri, false);
  };

  const handleRemovePhoto = () => {
    setPhotoUri('');
    setAnalysisResult(null);
    setNoDogWarning('');
    setErrorMsg('');
    updateDraft({
      photoUri: '',
      aiAnalysis: undefined,
      originalAiPredictions: undefined,
      confirmedAttributes: undefined,
    });
  };

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={1}
        title="Dog Photo & AI Screening"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.instruction}>
          Take a photo or upload an image of the street dog. SafePaws Vision AI will automatically analyze the photo to estimate breed, age, and coat color.
        </Text>

        {errorMsg ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {noDogWarning ? (
          <View style={styles.noDogAlertBox}>
            <Ionicons name="warning" size={20} color={colors.status.orangeText} />
            <View style={{ flex: 1 }}>
              <Text style={styles.noDogAlertTitle}>Canine Validation Failed</Text>
              <Text style={styles.noDogAlertSub}>{noDogWarning}</Text>
            </View>
          </View>
        ) : null}

        {/* Photo View / Placeholder */}
        <View style={styles.photoContainer}>
          {photoUri ? (
            <View style={styles.previewWrapper}>
              <Image source={{ uri: photoUri }} style={styles.previewImage} resizeMode="cover" />
              
              {/* Analyzing Badge / Dog Validated Badge */}
              {analyzing ? (
                <View style={styles.analyzingOverlay}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.analyzingOverlayText}>Analyzing with Vision AI…</Text>
                </View>
              ) : analysisResult ? (
                analysisResult.dogDetected ? (
                  <View style={styles.previewOverlayBadge}>
                    <Ionicons name="checkmark-circle" size={16} color={colors.status.green} />
                    <Text style={styles.previewOverlayText}>Dog Validated & Pre-filled</Text>
                  </View>
                ) : (
                  <View style={[styles.previewOverlayBadge, { backgroundColor: colors.status.red }]}>
                    <Ionicons name="close-circle" size={16} color="#FFFFFF" />
                    <Text style={styles.previewOverlayText}>No Dog Detected</Text>
                  </View>
                )
              ) : null}
            </View>
          ) : (
            <View style={styles.placeholderBox}>
              <Ionicons name="camera-outline" size={64} color={colors.textMuted} />
              <Text style={styles.placeholderTitle}>No Photo Attached</Text>
              <Text style={styles.placeholderSubtitle}>
                Select an image from gallery or capture with device camera
              </Text>
            </View>
          )}
        </View>

        {/* AI Quick Preview Card when analysis is complete */}
        {photoUri && analysisResult && analysisResult.dogDetected ? (
          <View style={styles.aiQuickCard}>
            <View style={styles.aiQuickHeader}>
              <Ionicons name="hardware-chip-outline" size={18} color={colors.primaryLight} />
              <Text style={styles.aiQuickTitle}>AI Vision Pre-Screening</Text>
              <View style={styles.aiBadgePill}>
                <Text style={styles.aiBadgeText}>AUTOMATIC</Text>
              </View>
            </View>
            <View style={styles.aiQuickGrid}>
              <TouchableOpacity
                style={[styles.aiQuickCol, styles.aiQuickColTouchable]}
                onPress={() => setShowBreedModal(true)}
                activeOpacity={0.7}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={styles.aiQuickLabel}>BREED / TYPE</Text>
                  <Ionicons name="pencil-sharp" size={11} color={colors.primaryLight} />
                </View>
                <Text style={styles.aiQuickValue}>{analysisResult.breed.label}</Text>
                <Text style={styles.aiQuickConfidence}>{Math.round(analysisResult.breed.confidence * 100)}% confidence</Text>
                <Text style={styles.tapToEditHint}>Tap to Edit ▾</Text>
              </TouchableOpacity>
              <View style={styles.aiQuickCol}>
                <Text style={styles.aiQuickLabel}>LIFE STAGE</Text>
                <Text style={styles.aiQuickValue}>{analysisResult.age_group.label}</Text>
                <Text style={styles.aiQuickConfidence}>{Math.round(analysisResult.age_group.confidence * 100)}% confidence</Text>
              </View>
              <View style={styles.aiQuickCol}>
                <Text style={styles.aiQuickLabel}>COAT COLOR</Text>
                <Text style={styles.aiQuickValue}>{analysisResult.coat_colour.label}</Text>
                <Text style={styles.aiQuickConfidence}>{Math.round(analysisResult.coat_colour.confidence * 100)}% confidence</Text>
              </View>
            </View>
            <Text style={styles.aiQuickHint}>
              ✨ Form details will be automatically populated. You can edit all attributes in Step 3.
            </Text>
          </View>
        ) : null}

        {/* Action Buttons: Section A */}
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.actionCard} onPress={handleTakePhoto} disabled={analyzing}>
            <View style={[styles.actionIconCircle, { backgroundColor: colors.primaryMuted }]}>
              <Ionicons name="camera" size={24} color={colors.primaryLight} />
            </View>
            <Text style={styles.actionCardTitle}>Open Camera</Text>
            <Text style={styles.actionCardSub}>Captures photo & GPS</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard} onPress={handlePickFromGallery} disabled={analyzing}>
            <View style={[styles.actionIconCircle, { backgroundColor: 'rgba(56, 189, 248, 0.16)' }]}>
              <Ionicons name="images" size={24} color={colors.accentSapphire} />
            </View>
            <Text style={styles.actionCardTitle}>Upload Image</Text>
            <Text style={styles.actionCardSub}>Select from gallery</Text>
          </TouchableOpacity>
        </View>

        {/* Retake / Replace / Remove controls */}
        {photoUri ? (
          <View style={styles.previewControlsRow}>
            <TouchableOpacity style={styles.controlBtn} onPress={handleTakePhoto}>
              <Ionicons name="camera-reverse-outline" size={16} color={colors.primaryLight} />
              <Text style={styles.controlBtnText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.controlBtn} onPress={handlePickFromGallery}>
              <Ionicons name="folder-open-outline" size={16} color={colors.accentSapphire} />
              <Text style={styles.controlBtnText}>Replace</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.controlBtn, { borderColor: colors.status.red }]} onPress={handleRemovePhoto}>
              <Ionicons name="trash-outline" size={16} color={colors.status.red} />
              <Text style={[styles.controlBtnText, { color: colors.status.red }]}>Remove</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Demo Helper */}
        <TouchableOpacity style={styles.demoSampleBtn} onPress={handleUseSamplePhoto} disabled={analyzing}>
          <Ionicons name="color-wand-outline" size={16} color={colors.primaryLight} />
          <Text style={styles.demoSampleText}>Load Demo Dog Photo (Instant Test)</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Footer Navigation */}
      <View style={styles.footer}>
        <Button
          title={analyzing ? 'Analyzing Image...' : 'Continue to Location →'}
          onPress={handleContinue}
          disabled={!photoUri || analyzing || (analysisResult ? !analysisResult.dogDetected : false)}
          loading={analyzing}
        />
      </View>

      {/* Quick Breed Selector Modal */}
      <Modal
        visible={showBreedModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBreedModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Select Canine Breed</Text>
                <Text style={styles.modalSubtitle}>Search all recognized world breeds & indigenous landraces</Text>
              </View>
              <TouchableOpacity onPress={() => setShowBreedModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close-circle" size={26} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalSearchBox}>
              <Ionicons name="search" size={16} color={colors.textMuted} />
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Search all breeds (e.g. Dachshund, Indie, Husky)..."
                placeholderTextColor={colors.textMuted}
                value={breedSearchQuery}
                onChangeText={setBreedSearchQuery}
                autoFocus={true}
              />
              {breedSearchQuery ? (
                <TouchableOpacity onPress={() => setBreedSearchQuery('')}>
                  <Ionicons name="close" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            <ScrollView style={styles.modalBreedList} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {filteredBreeds.map((b) => {
                const isSelected = analysisResult?.breed?.label === b;
                return (
                  <TouchableOpacity
                    key={b}
                    style={[styles.breedItem, isSelected && styles.breedItemActive]}
                    onPress={() => handleSelectBreed(b)}
                  >
                    <Text style={[styles.breedItemText, isSelected && styles.breedItemTextActive]}>
                      {b}
                    </Text>
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    paddingBottom: 110,
  },
  instruction: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.status.red,
  },
  errorText: {
    fontSize: 12,
    color: colors.status.red,
    flex: 1,
  },
  noDogAlertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1.2,
    borderColor: colors.status.red,
  },
  noDogAlertTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.status.red,
  },
  noDogAlertSub: {
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 2,
    lineHeight: 16,
  },
  photoContainer: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1.2,
    borderColor: colors.border,
  },
  placeholderBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  placeholderSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  previewWrapper: {
    position: 'relative',
    width: '100%',
    height: 230,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewOverlayBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(18, 24, 38, 0.90)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewOverlayText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  analyzingOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(8, 11, 20, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  analyzingOverlayText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  aiQuickCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.2,
    borderColor: colors.primary,
    marginBottom: spacing.md,
  },
  aiQuickHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  aiQuickTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  aiBadgePill: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginLeft: 'auto',
  },
  aiBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.primaryLight,
  },
  aiQuickGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    padding: 10,
    gap: 8,
  },
  aiQuickCol: {
    flex: 1,
  },
  aiQuickLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  aiQuickValue: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 2,
  },
  aiQuickConfidence: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.primaryLight,
    marginTop: 2,
  },
  aiQuickHint: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 8,
    lineHeight: 15,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  actionCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: colors.border,
  },
  actionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  actionCardSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  previewControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceAlt,
    padding: 8,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 8,
  },
  controlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  controlBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  demoSampleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginTop: 4,
  },
  demoSampleText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryLight,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.base,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  aiQuickColTouchable: {
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderRadius: borderRadius.sm,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  tapToEditHint: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.primaryLight,
    marginTop: 3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    outlineStyle: 'none' as any,
  },
  modalBreedList: {
    maxHeight: 380,
  },
  breedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  breedItemActive: {
    backgroundColor: colors.primaryMuted,
  },
  breedItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  breedItemTextActive: {
    color: colors.primaryLight,
    fontWeight: '800',
  },
});
