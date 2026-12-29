import React, { useState, useMemo, useRef } from 'react';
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
import { AIAnalysisResult, BreedClassificationType } from '../../src/types';
import { ALL_WORLD_BREEDS } from '../../src/data/breeds';
import { formatConfidencePct } from '../../src/utils/formatters';
import {
  validateDogImageFile,
  filterDynamicBreedPredictions,
  getBreedPredictionsHeading,
} from '../../src/utils/breedPredictions';
import { DEMO_TAGGED_DOG_URI } from '../../src/data/demoDogAsset';

export default function ReportPhotoStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const [photoUri, setPhotoUri] = useState<string>(draft.photoUri || '');
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisFailed, setAnalysisFailed] = useState<boolean>(false);
  const [lastIsCamera, setLastIsCamera] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const webFileInputRef = useRef<HTMLInputElement | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(draft.aiAnalysis || null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [noDogWarning, setNoDogWarning] = useState<string>('');
  const [showBreedModal, setShowBreedModal] = useState<boolean>(false);
  const [breedSearchQuery, setBreedSearchQuery] = useState<string>('');

  // Manual correction modal mode: Purebred | Mixed Breed | Unknown
  const [modalMode, setModalMode] = useState<BreedClassificationType>('purebred');
  const [selectedParents, setSelectedParents] = useState<string[]>(draft.dogDetails.parentBreeds || []);
  const [parentBreedsUnknownManual, setParentBreedsUnknownManual] = useState<boolean>(false);

  const filteredBreeds = useMemo(() => {
    const base = modalMode === 'mixed_breed'
      ? ALL_WORLD_BREEDS.filter((b) => !b.toLowerCase().includes('mixed breed'))
      : ALL_WORLD_BREEDS;
    if (!breedSearchQuery.trim()) {
      return base;
    }
    const q = breedSearchQuery.toLowerCase().trim();
    return base.filter((b) => b.toLowerCase().includes(q));
  }, [breedSearchQuery, modalMode]);

  const openBreedModal = () => {
    const currentType: BreedClassificationType =
      draft.dogDetails.breedType ||
      draft.confirmedAttributes?.breedType ||
      analysisResult?.breed_type ||
      'purebred';
    setModalMode(currentType);
    setSelectedParents(
      draft.dogDetails.parentBreeds ||
        analysisResult?.parent_breeds?.map((p) => p.breed) ||
        []
    );
    setParentBreedsUnknownManual(
      Boolean(
        currentType === 'mixed_breed' &&
          ((draft.dogDetails.parentBreeds?.length || 0) === 0) &&
          (analysisResult?.parent_breeds_unknown || draft.dogDetails.breed?.includes('Parent Breeds Unknown'))
      )
    );
    setBreedSearchQuery('');
    setShowBreedModal(true);
  };

  const applyManualBreedSelection = (
    selectedBreed: string,
    breedType: BreedClassificationType,
    parentBreeds: string[] = [],
    fromAiPrediction: boolean = false
  ) => {
    setShowBreedModal(false);
    setBreedSearchQuery('');

    const isUnknownParents = breedType === 'mixed_breed' && parentBreeds.length === 0;
    const updatedAnalysis: AIAnalysisResult | null = analysisResult
      ? {
          ...analysisResult,
          selected_breed: selectedBreed,
          breed_type: fromAiPrediction ? (analysisResult.breed_type || breedType) : breedType,
          parent_breeds: fromAiPrediction
            ? analysisResult.parent_breeds
            : parentBreeds.map((b) => ({ breed: b })),
          parent_breeds_unknown: fromAiPrediction ? analysisResult.parent_breeds_unknown : isUnknownParents,
          breed: {
            ...analysisResult.breed,
            label: selectedBreed,
            notes: fromAiPrediction
              ? analysisResult.breed.notes
              : breedType === 'mixed_breed'
              ? isUnknownParents
                ? 'User selected: Mixed Breed – Parent Breeds Unknown.'
                : `User confirmed mixed breed: ${parentBreeds.join(' × ')}.`
              : breedType === 'unknown'
              ? 'User marked breed as Uncertain / Unknown.'
              : `User confirmed breed: ${selectedBreed}.`,
          },
        }
      : null;

    if (updatedAnalysis) {
      setAnalysisResult(updatedAnalysis);
    }

    const aiOriginalLabel = draft.originalAiPredictions?.breed?.label || analysisResult?.breed?.label || '';
    const breedChanged = selectedBreed.trim().toLowerCase() !== aiOriginalLabel.trim().toLowerCase() || !fromAiPrediction;

    updateDraft({
      aiAnalysis: updatedAnalysis || draft.aiAnalysis,
      confirmedAttributes: {
        breed: selectedBreed,
        breedType,
        parentBreeds,
        ageGroup: draft.confirmedAttributes?.ageGroup || analysisResult?.age_group.label || 'Adult',
        coatColour: draft.confirmedAttributes?.coatColour || analysisResult?.coat_colour.label || 'Brown',
      },
      corrections: {
        breedCorrected: !fromAiPrediction ? true : breedChanged,
        ageGroupCorrected: draft.corrections?.ageGroupCorrected || false,
        coatColourCorrected: draft.corrections?.coatColourCorrected || false,
      },
      dogDetails: {
        ...draft.dogDetails,
        breed: selectedBreed,
        breedType,
        parentBreeds,
      },
    });
  };

  const handleSelectBreed = (selectedBreed: string, fromAiPrediction: boolean = false) => {
    const inferredType: BreedClassificationType = selectedBreed.toLowerCase().includes('mixed breed')
      ? 'mixed_breed'
      : selectedBreed.toLowerCase().includes('uncertain') || selectedBreed.toLowerCase().includes('unknown')
      ? 'unknown'
      : 'purebred';
    applyManualBreedSelection(selectedBreed, inferredType, [], fromAiPrediction);
  };

  const handleToggleParentBreed = (parentName: string) => {
    setParentBreedsUnknownManual(false);
    setSelectedParents((prev) => {
      if (prev.includes(parentName)) {
        return prev.filter((p) => p !== parentName);
      }
      if (prev.length >= 3) {
        Alert.alert('Maximum 3 Parent Breeds', 'You can select up to 3 possible parent breeds.');
        return prev;
      }
      return [...prev, parentName];
    });
  };

  const handleSaveMixedBreed = () => {
    if (parentBreedsUnknownManual || selectedParents.length === 0) {
      applyManualBreedSelection('Mixed Breed – Parent Breeds Unknown', 'mixed_breed', [], false);
      return;
    }
    const label = `Mixed Breed (${selectedParents.join(' × ')})`;
    applyManualBreedSelection(label, 'mixed_breed', selectedParents, false);
  };

  const handleSaveUnknownBreed = () => {
    applyManualBreedSelection('Breed Uncertain / Unknown Breed', 'unknown', [], false);
  };

  /**
   * Executes the AI Dog Image Analysis pipeline and automatically populates draft details.
   * Uses the actual configured AI model (Gemini Cloud Vision -> FastAPI MobileNetV2 -> offline fallback).
   */
  const executeAiAnalysis = async (
    uri: string,
    isFromCamera: boolean,
    contextOverride?: { description?: string; reportType?: string }
  ) => {
    if (!uri || analyzing) return;
    // Prevent old AI predictions from remaining visible while a new image is being analyzed
    setAnalysisResult(null);
    setAnalysisFailed(false);
    setLastIsCamera(isFromCamera);
    setAnalyzing(true);
    setErrorMsg('');
    setNoDogWarning('');

    try {
      const result = await aiService.analyzeDogImage(uri, {
        description: contextOverride?.description || (isFromCamera ? 'Camera capture report' : 'Uploaded gallery image report'),
        reportType: contextOverride?.reportType || draft.reportType,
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

      // Extract real breed classification (Purebred / Mixed Breed / Unknown)
      const detectedBreedType: BreedClassificationType =
        result.breed_type ||
        (result.breed.is_uncertain ? 'unknown' : 'purebred');
      const detectedParents = (result.parent_breeds || []).map((p) => p.breed);
      const selectedBreed =
        result.selected_breed ||
        result.breed_predictions?.[0]?.breed ||
        result.breed.label;
      const earTagStatus = result.ear_tag?.status || 'not_found';
      const isEarTagFound = earTagStatus === 'found';
      const genderVal = result.gender === 'male' || result.gender === 'female' ? result.gender : 'unknown';

      updateDraft({
        photoUri: uri,
        aiAnalysis: result,
        originalAiPredictions: {
          breed: result.breed,
          breed_type: detectedBreedType,
          parent_breeds: result.parent_breeds,
          parent_breeds_unknown: result.parent_breeds_unknown,
          alternative_combinations: result.alternative_combinations,
          age_group: result.age_group,
          coat_colour: result.coat_colour,
          visible_injury: result.visible_injury,
          breed_predictions: result.breed_predictions,
          ear_tag: result.ear_tag,
          gender: result.gender,
        },
        confirmedAttributes: {
          breed: selectedBreed,
          breedType: detectedBreedType,
          parentBreeds: detectedParents,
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
          breed: selectedBreed,
          breedType: detectedBreedType,
          parentBreeds: detectedParents,
          color: result.coat_colour?.label || draft.dogDetails.color,
          approximateAge: result.age_group?.label || draft.dogDetails.approximateAge,
          gender: genderVal,
          visibleInjury: result.possibleInjury,
          vaccinationTagVisible: isEarTagFound,
          earTagStatus: earTagStatus,
          earTagId: result.ear_tag?.id,
        },
      });
    } catch (err: any) {
      console.warn('AI Analysis failed on photo select:', err);
      setAnalysisFailed(true);
      setErrorMsg('AI analysis encountered an error. You can retry analysis or replace the photo.');
    } finally {
      setAnalyzing(false);
    }
  };

  /**
   * Processes a File selected via Drag & Drop or web file input with full format & size validation.
   */
  const processDroppedOrSelectedFile = async (file: File | null | undefined) => {
    if (!file) return;
    const validation = validateDogImageFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error || 'Unsupported or invalid image file.');
      return;
    }

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
            resolve(reader.result);
          } else {
            reject(new Error('Could not read the selected image file.'));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      setPhotoUri(dataUrl);
      setAnalysisResult(null);
      setAnalysisFailed(false);
      setNoDogWarning('');
      setErrorMsg('');
      setSelectedParents([]);
      setParentBreedsUnknownManual(false);

      updateDraft({
        photoUri: dataUrl,
        aiAnalysis: undefined,
        originalAiPredictions: undefined,
        confirmedAttributes: undefined,
        corrections: undefined,
        dogDetails: {
          ...draft.dogDetails,
          breed: '',
          breedType: undefined,
          parentBreeds: [],
          earTagStatus: undefined,
          earTagId: undefined,
          earTagUnreadable: false,
          vaccinationTagVisible: false,
          gender: 'unknown',
          visibleInjury: false,
        },
        locationSource: 'address_search',
        locationConfirmationStatus: 'unconfirmed',
        sightingTimestamp: new Date().toISOString(),
      });

      await executeAiAnalysis(dataUrl, false);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not process the selected image file.');
    }
  };

  /**
   * Loads the existing project demo dog image asset and runs the exact same real AI screening pipeline.
   */
  const handleLoadDemoDogPhoto = async () => {
    if (analyzing) return;
    if (!DEMO_TAGGED_DOG_URI || typeof DEMO_TAGGED_DOG_URI !== 'string' || !DEMO_TAGGED_DOG_URI.startsWith('data:image/')) {
      setErrorMsg('Designated demo dog image asset is missing or invalid.');
      return;
    }

    setPhotoUri(DEMO_TAGGED_DOG_URI);
    setAnalysisResult(null);
    setAnalysisFailed(false);
    setNoDogWarning('');
    setErrorMsg('');
    setSelectedParents([]);
    setParentBreedsUnknownManual(false);

    updateDraft({
      photoUri: DEMO_TAGGED_DOG_URI,
      aiAnalysis: undefined,
      originalAiPredictions: undefined,
      confirmedAttributes: undefined,
      corrections: undefined,
      dogDetails: {
        ...draft.dogDetails,
        breed: '',
        breedType: undefined,
        parentBreeds: [],
        earTagStatus: undefined,
        earTagId: undefined,
        earTagUnreadable: false,
        vaccinationTagVisible: false,
        gender: 'unknown',
        visibleInjury: false,
      },
      locationSource: 'address_search',
      locationConfirmationStatus: 'unconfirmed',
      sightingTimestamp: new Date().toISOString(),
    });

    await executeAiAnalysis(DEMO_TAGGED_DOG_URI, false);
  };

  const handleRetryAnalysis = async () => {
    if (!photoUri || analyzing) return;
    await executeAiAnalysis(photoUri, lastIsCamera);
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
        // Clear stale AI results immediately before reprocessing the new image
        setAnalysisResult(null);
        setNoDogWarning('');
        setErrorMsg('');
        setSelectedParents([]);
        setParentBreedsUnknownManual(false);

        const resetDogFields = {
          ...draft.dogDetails,
          breed: '',
          breedType: undefined,
          parentBreeds: [],
          earTagStatus: undefined,
          earTagId: undefined,
          earTagUnreadable: false,
          vaccinationTagVisible: false,
          gender: 'unknown' as const,
          visibleInjury: false,
        };

        // Pre-fill location from camera capture-time GPS
        if (captureGpsLocation) {
          updateDraft({
            photoUri: uri,
            aiAnalysis: undefined,
            originalAiPredictions: undefined,
            confirmedAttributes: undefined,
            corrections: undefined,
            dogDetails: resetDogFields,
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
            aiAnalysis: undefined,
            originalAiPredictions: undefined,
            confirmedAttributes: undefined,
            corrections: undefined,
            dogDetails: resetDogFields,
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
        // Clear stale AI results immediately before reprocessing the new image
        setAnalysisResult(null);
        setNoDogWarning('');
        setErrorMsg('');
        setSelectedParents([]);
        setParentBreedsUnknownManual(false);

        // Uploaded image does NOT silently take device location
        updateDraft({
          photoUri: uri,
          aiAnalysis: undefined,
          originalAiPredictions: undefined,
          confirmedAttributes: undefined,
          corrections: undefined,
          dogDetails: {
            ...draft.dogDetails,
            breed: '',
            breedType: undefined,
            parentBreeds: [],
            earTagStatus: undefined,
            earTagId: undefined,
            earTagUnreadable: false,
            vaccinationTagVisible: false,
            gender: 'unknown',
            visibleInjury: false,
          },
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

  /**
   * Removes the currently selected dog photograph, clears all AI analysis results,
   * and returns Step 1 to the initial camera/upload selection state.
   */
  const handleRemovePhoto = () => {
    setPhotoUri('');
    setAnalysisResult(null);
    setAnalysisFailed(false);
    setIsDragOver(false);
    setNoDogWarning('');
    setErrorMsg('');
    setShowBreedModal(false);
    setBreedSearchQuery('');
    setSelectedParents([]);
    setParentBreedsUnknownManual(false);
    updateDraft({
      photoUri: '',
      aiAnalysis: undefined,
      originalAiPredictions: undefined,
      confirmedAttributes: undefined,
      corrections: undefined,
      dogDetails: {
        ...draft.dogDetails,
        breed: '',
        breedType: undefined,
        parentBreeds: [],
        earTagStatus: undefined,
        earTagId: undefined,
        earTagUnreadable: false,
        vaccinationTagVisible: false,
        gender: 'unknown',
        visibleInjury: false,
      },
    });
  };

  // Derived display state for breed classification card
  const hasSelectedPhoto = Boolean(photoUri);
  const activeBreedType: BreedClassificationType =
    draft.dogDetails.breedType ||
    draft.confirmedAttributes?.breedType ||
    analysisResult?.breed_type ||
    (analysisResult?.breed?.is_uncertain ? 'unknown' : 'purebred');
  const activeSelectedBreed =
    draft.dogDetails.breed ||
    draft.confirmedAttributes?.breed ||
    analysisResult?.selected_breed ||
    analysisResult?.breed?.label ||
    'Breed Uncertain / Unknown Breed';
  const activeParentBreeds =
    draft.corrections?.breedCorrected && draft.dogDetails.parentBreeds
      ? draft.dogDetails.parentBreeds.map((b) => ({ breed: b, confidence: undefined as number | undefined }))
      : analysisResult?.parent_breeds || (draft.dogDetails.parentBreeds || []).map((b) => ({ breed: b, confidence: undefined as number | undefined }));
  const isParentBreedsUnknown =
    activeBreedType === 'mixed_breed' &&
    (activeParentBreeds.length === 0 || (analysisResult?.parent_breeds_unknown && !draft.corrections?.breedCorrected));

  const dynamicPredictions = useMemo(() => {
    if (!analysisResult) return [];
    return filterDynamicBreedPredictions(analysisResult.breed_predictions, activeBreedType);
  }, [analysisResult, activeBreedType]);

  const modelSourceLabel = analysisResult?.model_version?.includes('gemini')
    ? 'GEMINI VISION'
    : analysisResult?.model_version?.includes('mobilenet')
    ? 'MOBILENET V2'
    : analysisResult?.isMock
    ? 'OFFLINE FALLBACK'
    : 'AI VISION ACTIVE';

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
            {analysisFailed && photoUri && !analyzing ? (
              <TouchableOpacity style={styles.retryBtn} onPress={handleRetryAnalysis}>
                <Ionicons name="refresh" size={13} color="#FFFFFF" />
                <Text style={styles.retryBtnText}>Retry Analysis</Text>
              </TouchableOpacity>
            ) : null}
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

        {/* Photo View / Drag & Drop Placeholder */}
        <View style={styles.photoContainer}>
          {photoUri ? (
            <View style={styles.previewWrapper}>
              <Image source={{ uri: photoUri }} style={styles.previewImage} resizeMode="cover" />
              
              {/* Analyzing Badge / Dog Validated Badge */}
              {analyzing ? (
                <View style={styles.analyzingOverlay}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.analyzingOverlayText}>Analyzing Dog Image...</Text>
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
          ) : Platform.OS === 'web' ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => webFileInputRef.current?.click()}
              onKeyDown={(e: any) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  webFileInputRef.current?.click();
                }
              }}
              onDragEnter={(e: any) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragOver(true);
              }}
              onDragOver={(e: any) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isDragOver) setIsDragOver(true);
              }}
              onDragLeave={(e: any) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragOver(false);
              }}
              onDrop={(e: any) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragOver(false);
                const droppedFile = e.dataTransfer?.files?.[0];
                void processDroppedOrSelectedFile(droppedFile);
              }}
              style={{
                padding: '44px 20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                border: `2px dashed ${isDragOver ? '#00D29E' : 'rgba(98, 125, 152, 0.45)'}`,
                borderRadius: 16,
                backgroundColor: isDragOver ? 'rgba(0, 210, 158, 0.12)' : 'transparent',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <input
                ref={webFileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                style={{ display: 'none' }}
                onChange={(e: any) => {
                  const pickedFile = e.target?.files?.[0];
                  e.target.value = '';
                  void processDroppedOrSelectedFile(pickedFile);
                }}
              />
              <Ionicons
                name={isDragOver ? 'cloud-download' : 'cloud-upload-outline'}
                size={52}
                color={isDragOver ? '#00D29E' : colors.primaryLight}
              />
              <Text style={styles.dropZoneTitle}>Drag & Drop Dog Photo Here</Text>
              <Text style={styles.dropZoneSubtitle}>or click to browse images</Text>
              <Text style={styles.dropZoneFormats}>Supports JPG, JPEG, PNG, WEBP • Max 10 MB</Text>
            </div>
          ) : (
            <TouchableOpacity style={styles.placeholderBox} onPress={handlePickFromGallery} disabled={analyzing}>
              <Ionicons name="cloud-upload-outline" size={56} color={colors.primaryLight} />
              <Text style={styles.placeholderTitle}>Drag & Drop Dog Photo Here</Text>
              <Text style={styles.placeholderSubtitle}>or click to browse images</Text>
              <Text style={styles.dropZoneFormats}>Supports JPG, JPEG, PNG, WEBP • Max 10 MB</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* State C — AI Analysis in Progress */}
        {hasSelectedPhoto && analyzing ? (
          <View style={styles.aiQuickCard}>
            <View style={styles.aiQuickHeader}>
              <ActivityIndicator size="small" color={colors.primaryLight} />
              <Text style={styles.aiQuickTitle}>Analyzing Dog Image...</Text>
              <View style={styles.aiBadgePill}>
                <Text style={styles.aiBadgeText}>PROCESSING</Text>
              </View>
            </View>
            <Text style={styles.aiQuickHint}>
              Screening breed type, dynamic breed predictions, ear tag visibility, and gender…
            </Text>
          </View>
        ) : null}

        {/* AI Quick Preview Card: Purebred / Mixed Breed / Unknown + Ear Tag & Gender */}
        {hasSelectedPhoto && !analyzing && analysisResult && analysisResult.dogDetected ? (
          <View style={styles.aiQuickCard}>
            <View style={styles.aiQuickHeader}>
              <Ionicons name="hardware-chip-outline" size={18} color={colors.primaryLight} />
              <Text style={styles.aiQuickTitle}>DOG IMAGE ANALYSIS</Text>
              <View style={[
                styles.aiBadgePill,
                analysisResult.isMock && { backgroundColor: 'rgba(245, 158, 11, 0.16)' },
              ]}>
                <Text style={[
                  styles.aiBadgeText,
                  analysisResult.isMock && { color: '#F59E0B' },
                ]}>
                  {modelSourceLabel}
                </Text>
              </View>
            </View>

            {/* Breed Classification Section */}
            <View style={styles.topBreedsCardSection}>
              <View style={styles.topBreedsHeaderRow}>
                <View style={[
                  styles.breedTypeBadge,
                  activeBreedType === 'purebred' && styles.breedTypeBadgePurebred,
                  activeBreedType === 'mixed_breed' && styles.breedTypeBadgeMixed,
                  activeBreedType === 'unknown' && styles.breedTypeBadgeUnknown,
                ]}>
                  <Ionicons
                    name={
                      activeBreedType === 'mixed_breed'
                        ? 'git-merge-outline'
                        : activeBreedType === 'unknown'
                        ? 'help-circle-outline'
                        : 'shield-checkmark-outline'
                    }
                    size={12}
                    color={
                      activeBreedType === 'mixed_breed'
                        ? '#F59E0B'
                        : activeBreedType === 'unknown'
                        ? '#94A8C0'
                        : '#00D29E'
                    }
                  />
                  <Text style={[
                    styles.breedTypeBadgeText,
                    activeBreedType === 'mixed_breed' && { color: '#F59E0B' },
                    activeBreedType === 'unknown' && { color: '#CBD5E1' },
                  ]}>
                    {activeBreedType === 'mixed_breed'
                      ? 'MIXED BREED DETECTED'
                      : activeBreedType === 'unknown'
                      ? 'BREED UNCERTAIN / UNKNOWN'
                      : 'BREED TYPE: PUREBRED'}
                  </Text>
                </View>

                <TouchableOpacity onPress={openBreedModal} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.changeBreedLink}>[Change Breed]</Text>
                </TouchableOpacity>
              </View>

              {/* Selected Breed Summary Line */}
              <View style={styles.selectedSummaryRow}>
                <Text style={styles.selectedSummaryLabel}>
                  {draft.corrections?.breedCorrected ? 'Manually Selected:' : 'Selected Breed:'}
                </Text>
                <Text style={styles.selectedSummaryValue} numberOfLines={2}>
                  {activeSelectedBreed}
                </Text>
              </View>

              {/* MIXED BREED DISPLAY */}
              {activeBreedType === 'mixed_breed' ? (
                <View style={{ marginTop: 6 }}>
                  {isParentBreedsUnknown ? (
                    <View style={styles.unknownBreedBox}>
                      <Ionicons name="information-circle-outline" size={16} color="#F59E0B" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.unknownBreedTitle}>Mixed Breed – Parent Breeds Unknown</Text>
                        <Text style={styles.unknownBreedSub}>
                          {analysisResult.uncertainty_warning ||
                            'Parent breeds could not be reliably determined from this image. Tap [Change Breed] to specify them manually if known.'}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <>
                      <Text style={styles.subSectionLabel}>Possible Parent Breeds</Text>
                      {activeParentBreeds.map((parent, idx) => (
                        <View key={`${parent.breed}-${idx}`} style={styles.parentBreedRow}>
                          <Text style={styles.predictionRank}>{idx + 1}.</Text>
                          <Text style={styles.parentBreedName}>
                            Possible Parent Breed {idx + 1}: {parent.breed}
                          </Text>
                          {typeof parent.confidence === 'number' && parent.confidence > 0 ? (
                            <Text style={styles.parentBreedPct}>{formatConfidencePct(parent.confidence)}%</Text>
                          ) : null}
                        </View>
                      ))}

                      {analysisResult.breed.confidence > 0 && !draft.corrections?.breedCorrected ? (
                        <View style={styles.overallConfidenceRow}>
                          <Text style={styles.overallConfidenceLabel}>Estimated Confidence:</Text>
                          <Text style={styles.overallConfidenceVal}>
                            {formatConfidencePct(analysisResult.breed.confidence)}%
                          </Text>
                        </View>
                      ) : null}

                      {analysisResult.alternative_combinations &&
                      analysisResult.alternative_combinations.length > 0 &&
                      !draft.corrections?.breedCorrected ? (
                        <View style={styles.altCombosSection}>
                          <Text style={styles.subSectionLabel}>Alternative Combinations</Text>
                          {analysisResult.alternative_combinations.map((combo, idx) => (
                            <TouchableOpacity
                              key={`${combo.label}-${idx}`}
                              style={styles.altComboRow}
                              onPress={() =>
                                applyManualBreedSelection(
                                  `Mixed Breed (${combo.label})`,
                                  'mixed_breed',
                                  combo.parentBreeds || [],
                                  true
                                )
                              }
                            >
                              <Text style={styles.altComboName} numberOfLines={1}>
                                {combo.label}
                              </Text>
                              {typeof combo.confidence === 'number' && combo.confidence > 0 ? (
                                <Text style={styles.predictionPct}>{formatConfidencePct(combo.confidence)}%</Text>
                              ) : null}
                              <Text style={styles.tapToChoose}>Select</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      ) : null}
                    </>
                  )}
                </View>
              ) : activeBreedType === 'unknown' ? (
                /* UNKNOWN / UNCERTAIN DISPLAY */
                <View style={[styles.unknownBreedBox, { marginTop: 6 }]}>
                  <Ionicons name="alert-circle-outline" size={16} color="#94A8C0" />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.unknownBreedTitle, { color: '#E2E8F0' }]}>
                      Breed Uncertain – Manual Selection Required
                    </Text>
                    <Text style={styles.unknownBreedSub}>
                      {analysisResult.uncertainty_warning ||
                        analysisResult.breed.notes ||
                        'Confidence is insufficient to reliably identify a breed from this photo. Tap [Change Breed] to select manually.'}
                    </Text>
                  </View>
                </View>
              ) : (
                /* PUREBRED DISPLAY (Dynamic 1–3 Meaningful Predictions Only) */
                <View style={{ marginTop: 6 }}>
                  {dynamicPredictions.length > 0 ? (
                    <>
                      <Text style={styles.subSectionLabel}>
                        {getBreedPredictionsHeading(dynamicPredictions.length)}
                      </Text>
                      {dynamicPredictions.map((bp, idx) => {
                        const currentSelected = activeSelectedBreed === bp.breed;
                        return (
                          <TouchableOpacity
                            key={`${bp.breed}-${idx}`}
                            style={[
                              styles.breedPredictionRow,
                              currentSelected && styles.breedPredictionRowSelected,
                            ]}
                            onPress={() => handleSelectBreed(bp.breed, true)}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.predictionRank}>{idx + 1}.</Text>
                            <Text style={[styles.predictionName, currentSelected && styles.predictionNameSelected]}>
                              {bp.breed}
                            </Text>
                            <Text style={styles.predictionPct}>{formatConfidencePct(bp.confidence)}%</Text>
                            {currentSelected ? (
                              <View style={styles.selectedPill}>
                                <Text style={styles.selectedPillText}>SELECTED</Text>
                              </View>
                            ) : (
                              <Text style={styles.tapToChoose}>Select</Text>
                            )}
                          </TouchableOpacity>
                        );
                      })}
                    </>
                  ) : draft.corrections?.breedCorrected ? (
                    <View style={[styles.breedPredictionRow, styles.breedPredictionRowSelected]}>
                      <Text style={styles.predictionRank}>1.</Text>
                      <Text style={[styles.predictionName, styles.predictionNameSelected]}>
                        {activeSelectedBreed}
                      </Text>
                      <View style={styles.selectedPill}>
                        <Text style={styles.selectedPillText}>MANUAL</Text>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.unknownBreedBox}>
                      <Ionicons name="alert-circle-outline" size={16} color="#94A8C0" />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.unknownBreedTitle, { color: '#E2E8F0' }]}>
                          Breed Uncertain – Manual Selection Required
                        </Text>
                        <Text style={styles.unknownBreedSub}>
                          Model confidence was insufficient to suggest reliable breed predictions. Tap [Change Breed] to select manually.
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              )}

              {analysisResult.model_limitation ? (
                <Text style={styles.limitationNote}>
                  ℹ {analysisResult.model_limitation}
                </Text>
              ) : null}
            </View>

            {/* Ear Tag & Gender Detection Grid */}
            <View style={styles.detectionRow}>
              {/* Ear Tag Detection Card */}
              <View style={[
                styles.detectionCol,
                analysisResult.ear_tag?.status === 'found' && styles.detectionColTagFound
              ]}>
                <View style={styles.detectionColHeader}>
                  <Ionicons
                    name={analysisResult.ear_tag?.status === 'found' ? 'pricetag' : 'pricetag-outline'}
                    size={14}
                    color={analysisResult.ear_tag?.status === 'found' ? '#00D29E' : '#38BDF8'}
                  />
                  <Text style={styles.detectionColTitle}>EAR TAG</Text>
                  {analysisResult.ear_tag?.status === 'found' ? (
                    <View style={styles.detectedBadgeTag}>
                      <Text style={styles.detectedBadgeText}>DETECTED</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[
                  styles.detectionStatusText,
                  analysisResult.ear_tag?.status === 'found' ? { color: '#00D29E', fontWeight: '800' } :
                  analysisResult.ear_tag?.status === 'unable_to_determine' ? { color: '#F59E0B' } : { color: '#94A8C0' }
                ]}>
                  {analysisResult.ear_tag?.status === 'found'
                    ? (analysisResult.ear_tag?.id ? `✓ Tag ID: ${analysisResult.ear_tag.id} (Visible)` : '✓ Ear Tag Visible')
                    : analysisResult.ear_tag?.status === 'unable_to_determine'
                    ? '⚠ Unable to Determine'
                    : 'Ear Tag Not Found'}
                </Text>
              </View>

              {/* Gender Detection Card */}
              <View style={[
                styles.detectionCol,
                (analysisResult.gender === 'male' || analysisResult.gender === 'female') && styles.detectionColGenderFound
              ]}>
                <View style={styles.detectionColHeader}>
                  <Ionicons name="male-female" size={14} color="#A78BFA" />
                  <Text style={styles.detectionColTitle}>GENDER</Text>
                  {(analysisResult.gender === 'male' || analysisResult.gender === 'female') ? (
                    <View style={styles.detectedBadgeGender}>
                      <Text style={styles.detectedBadgeText}>DETECTED</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[
                  styles.detectionStatusText,
                  analysisResult.gender === 'male' || analysisResult.gender === 'female' ? { color: '#A78BFA', fontWeight: '800' } : { color: '#94A8C0' }
                ]}>
                  {analysisResult.gender === 'male' ? '♂ Male' :
                   analysisResult.gender === 'female' ? '♀ Female' : 'Unknown'}
                </Text>
              </View>
            </View>

            <Text style={styles.aiQuickHint}>
              ✨ Selected breed & ear tag detection will automatically configure Step 3.
            </Text>
          </View>
        ) : null}

        {/* Retake / Replace / Remove Controls — Shown ONLY when an image IS selected */}
        {hasSelectedPhoto ? (
          <View style={styles.previewControlsRow}>
            <TouchableOpacity
              style={[styles.controlBtn, analyzing && { opacity: 0.5 }]}
              onPress={handleTakePhoto}
              disabled={analyzing}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-reverse-outline" size={16} color={colors.primaryLight} />
              <Text style={styles.controlBtnText}>Retake</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.controlBtn, analyzing && { opacity: 0.5 }]}
              onPress={handlePickFromGallery}
              disabled={analyzing}
              activeOpacity={0.8}
            >
              <Ionicons name="images-outline" size={16} color={colors.accentSapphire} />
              <Text style={styles.controlBtnText}>Replace</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.controlBtn, { borderColor: colors.status.red }, analyzing && { opacity: 0.5 }]}
              onPress={handleRemovePhoto}
              disabled={analyzing}
              activeOpacity={0.8}
            >
              <Ionicons name="trash-outline" size={16} color={colors.status.red} />
              <Text style={[styles.controlBtnText, { color: colors.status.red }]}>Remove</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* State A — Upload Controls + Load Demo Dog Photo (ONLY when NO image is selected) */}
        {!hasSelectedPhoto ? (
          <>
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

            <TouchableOpacity
              style={styles.demoSampleBtn}
              onPress={handleLoadDemoDogPhoto}
              disabled={analyzing}
              activeOpacity={0.8}
            >
              <Ionicons name="color-wand-outline" size={16} color={colors.primaryLight} />
              <Text style={styles.demoSampleText}>Load Demo Dog Photo</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </ScrollView>

      {/* Footer Navigation */}
      <View style={styles.footer}>
        <Button
          title={analyzing ? 'Analyzing Dog Image...' : 'Continue to Location →'}
          onPress={handleContinue}
          disabled={!photoUri || analyzing || (analysisResult ? !analysisResult.dogDetected : false)}
          loading={analyzing}
        />
      </View>

      {/* Upgraded Breed Selector & Manual Correction Modal (Purebred / Mixed Breed / Unknown) */}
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
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Select Canine Breed</Text>
                <Text style={styles.modalSubtitle}>Choose Purebred, Mixed Breed (with parent breeds), or Unknown</Text>
              </View>
              <TouchableOpacity onPress={() => setShowBreedModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close-circle" size={26} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Segmented Mode Tabs */}
            <View style={styles.modalTabsRow}>
              <TouchableOpacity
                style={[styles.modalTab, modalMode === 'purebred' && styles.modalTabActive]}
                onPress={() => setModalMode('purebred')}
              >
                <Text style={[styles.modalTabText, modalMode === 'purebred' && styles.modalTabTextActive]}>
                  Purebred
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalTab, modalMode === 'mixed_breed' && styles.modalTabActiveMixed]}
                onPress={() => setModalMode('mixed_breed')}
              >
                <Text style={[styles.modalTabText, modalMode === 'mixed_breed' && { color: '#F59E0B' }]}>
                  Mixed Breed
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalTab, modalMode === 'unknown' && styles.modalTabActive]}
                onPress={() => setModalMode('unknown')}
              >
                <Text style={[styles.modalTabText, modalMode === 'unknown' && styles.modalTabTextActive]}>
                  Unknown
                </Text>
              </TouchableOpacity>
            </View>

            {modalMode === 'unknown' ? (
              <View style={styles.modalUnknownBody}>
                <Ionicons name="help-circle-outline" size={40} color={colors.textMuted} />
                <Text style={styles.modalUnknownTitle}>Breed Uncertain / Unknown Breed</Text>
                <Text style={styles.modalUnknownDesc}>
                  Select this option if the dog's breed cannot be reliably identified from the photograph.
                </Text>
                <Button title="Confirm Unknown Breed" onPress={handleSaveUnknownBreed} />
              </View>
            ) : (
              <>
                {modalMode === 'mixed_breed' ? (
                  <View style={styles.mixedControlsBox}>
                    <TouchableOpacity
                      style={styles.unknownParentsToggle}
                      onPress={() => {
                        const next = !parentBreedsUnknownManual;
                        setParentBreedsUnknownManual(next);
                        if (next) setSelectedParents([]);
                      }}
                    >
                      <Ionicons
                        name={parentBreedsUnknownManual ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={parentBreedsUnknownManual ? '#F59E0B' : colors.textMuted}
                      />
                      <Text style={styles.unknownParentsToggleText}>Parent Breeds Unknown</Text>
                    </TouchableOpacity>

                    {selectedParents.length > 0 ? (
                      <View style={styles.selectedParentsWrap}>
                        {selectedParents.map((p) => (
                          <TouchableOpacity
                            key={p}
                            style={styles.parentChip}
                            onPress={() => handleToggleParentBreed(p)}
                          >
                            <Text style={styles.parentChipText}>{p}</Text>
                            <Ionicons name="close" size={14} color="#08131F" />
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : !parentBreedsUnknownManual ? (
                      <Text style={styles.mixedHintText}>
                        Select up to 3 possible parent breeds below, or check "Parent Breeds Unknown".
                      </Text>
                    ) : null}

                    <Button
                      title={
                        parentBreedsUnknownManual || selectedParents.length === 0
                          ? 'Save as Mixed Breed – Parent Breeds Unknown'
                          : `Save Mixed Breed (${selectedParents.join(' × ')})`
                      }
                      onPress={handleSaveMixedBreed}
                    />
                  </View>
                ) : null}

                {!(modalMode === 'mixed_breed' && parentBreedsUnknownManual) ? (
                  <>
                    <View style={styles.modalSearchBox}>
                      <Ionicons name="search" size={16} color={colors.textMuted} />
                      <TextInput
                        style={styles.modalSearchInput}
                        placeholder={
                          modalMode === 'mixed_breed'
                            ? 'Search parent breeds (e.g. Labrador, German Shepherd, Spitz)...'
                            : 'Search all breeds (e.g. Pomeranian, Indie, German Shepherd)...'
                        }
                        placeholderTextColor={colors.textMuted}
                        value={breedSearchQuery}
                        onChangeText={setBreedSearchQuery}
                      />
                      {breedSearchQuery ? (
                        <TouchableOpacity onPress={() => setBreedSearchQuery('')}>
                          <Ionicons name="close" size={16} color={colors.textMuted} />
                        </TouchableOpacity>
                      ) : null}
                    </View>

                    <ScrollView style={styles.modalBreedList} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                      {filteredBreeds.map((b) => {
                        const isSelected =
                          modalMode === 'mixed_breed'
                            ? selectedParents.includes(b)
                            : activeSelectedBreed === b && activeBreedType === 'purebred';
                        return (
                          <TouchableOpacity
                            key={b}
                            style={[styles.breedItem, isSelected && styles.breedItemActive]}
                            onPress={() =>
                              modalMode === 'mixed_breed'
                                ? handleToggleParentBreed(b)
                                : applyManualBreedSelection(b, 'purebred', [], false)
                            }
                          >
                            <Text style={[styles.breedItemText, isSelected && styles.breedItemTextActive]}>
                              {b}
                            </Text>
                            {isSelected ? (
                              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                            ) : modalMode === 'mixed_breed' ? (
                              <Ionicons name="add-circle-outline" size={18} color={colors.textMuted} />
                            ) : null}
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </>
                ) : null}
              </>
            )}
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
  detectionColTagFound: {
    borderColor: '#00D29E',
    backgroundColor: 'rgba(0, 210, 158, 0.08)',
  },
  detectionColGenderFound: {
    borderColor: '#A78BFA',
    backgroundColor: 'rgba(167, 139, 250, 0.08)',
  },
  detectedBadgeTag: {
    backgroundColor: 'rgba(0, 210, 158, 0.2)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 'auto',
  },
  detectedBadgeGender: {
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 'auto',
  },
  detectedBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#FFFFFF',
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
  topBreedsCardSection: {
    backgroundColor: 'rgba(8, 19, 31, 0.6)',
    borderRadius: borderRadius.md,
    padding: 10,
    marginBottom: 10,
  },
  topBreedsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  topBreedsSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  changeBreedLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00D29E',
  },
  breedPredictionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(15, 36, 56, 0.4)',
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 5,
  },
  breedPredictionRowSelected: {
    borderColor: '#00D29E',
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
  },
  predictionRank: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    width: 18,
  },
  predictionName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  predictionNameSelected: {
    color: '#00D29E',
    fontWeight: '700',
  },
  predictionPct: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginRight: 8,
  },
  selectedPill: {
    backgroundColor: '#00D29E',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  selectedPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#08131F',
  },
  tapToChoose: {
    fontSize: 11,
    color: colors.primaryLight,
    textDecorationLine: 'underline',
  },
  detectionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  detectionCol: {
    flex: 1,
    backgroundColor: 'rgba(8, 19, 31, 0.6)',
    borderRadius: borderRadius.md,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(98, 125, 152, 0.2)',
  },
  detectionColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  detectionColTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  detectionStatusText: {
    fontSize: 12,
    fontWeight: '700',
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
  breedTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  breedTypeBadgePurebred: {
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    borderColor: 'rgba(0, 210, 158, 0.45)',
  },
  breedTypeBadgeMixed: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  breedTypeBadgeUnknown: {
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    borderColor: 'rgba(148, 163, 184, 0.4)',
  },
  breedTypeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#00D29E',
    letterSpacing: 0.4,
  },
  selectedSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(15, 36, 56, 0.45)',
  },
  selectedSummaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  selectedSummaryValue: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  subSectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 2,
  },
  parentBreedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    marginBottom: 5,
  },
  parentBreedName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  parentBreedPct: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F59E0B',
  },
  overallConfidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(98, 125, 152, 0.2)',
  },
  overallConfidenceLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  overallConfidenceVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F59E0B',
  },
  altCombosSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(98, 125, 152, 0.2)',
  },
  altComboRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(15, 36, 56, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(98, 125, 152, 0.2)',
    marginBottom: 4,
  },
  altComboName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  unknownBreedBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.28)',
  },
  unknownBreedTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F59E0B',
  },
  unknownBreedSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  limitationNote: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 6,
    lineHeight: 14,
  },
  modalTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  modalTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
  },
  modalTabActive: {
    borderColor: '#00D29E',
    backgroundColor: 'rgba(0, 210, 158, 0.14)',
  },
  modalTabActiveMixed: {
    borderColor: '#F59E0B',
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
  },
  modalTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  modalTabTextActive: {
    color: '#00D29E',
  },
  modalUnknownBody: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: 10,
  },
  modalUnknownTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  modalUnknownDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: spacing.sm,
  },
  mixedControlsBox: {
    backgroundColor: 'rgba(8, 19, 31, 0.55)',
    borderRadius: borderRadius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    marginBottom: spacing.sm,
    gap: 8,
  },
  unknownParentsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unknownParentsToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  selectedParentsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  parentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  parentChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#08131F',
  },
  mixedHintText: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 15,
  },
  dropZoneTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  dropZoneSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryLight,
    marginTop: 4,
    textAlign: 'center',
  },
  dropZoneFormats: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 8,
    textAlign: 'center',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.status.red,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  retryBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
