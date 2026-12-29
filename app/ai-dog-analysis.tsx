import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
  SafeAreaView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../src/theme/colors';
import { Button } from '../src/components/Button';
import { useAuth } from '../src/context/AuthContext';
import { useReportDraft } from '../src/context/ReportDraftContext';
import { aiService, AI_DISCLAIMER_TEXT } from '../src/services/ai/aiService';
import { AIAnalysisResult, DogAnalysisReport } from '../src/types';
import { getCurrentLiveLocation } from '../src/services/location/locationService';
import { CloudSettingsModal } from '../src/components/CloudSettingsModal';
import { isCloudAIConfigured } from '../src/services/cloud/cloudConfig';
import { formatConfidencePct, normalizeConfidenceToUnit } from '../src/utils/formatters';

// Canonical selection choices per SafePaws AI specification
const BREED_OPTIONS = [
  'Indian Pariah-type',
  'Recognised breed (Labrador mix)',
  'Recognised breed (Spitz mix)',
  'Mixed breed / other',
  'Uncertain',
];

const AGE_OPTIONS = [
  'Puppy',
  'Adolescent',
  'Adult',
  'Senior',
  'Uncertain',
];

const COAT_OPTIONS = [
  'Brown and white',
  'Black',
  'White',
  'Brown',
  'Tan',
  'Golden',
  'Grey',
  'Mixed / multicolour',
  'Other / uncertain',
];

type ScreenStep = 'upload' | 'analyzing' | 'results' | 'review' | 'saved';

export default function AIDogAnalysisScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { updateDraft } = useReportDraft();

  const [step, setStep] = useState<ScreenStep>('upload');
  const [imageUri, setImageUri] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(null);

  // User confirmed attributes
  const [confirmedBreed, setConfirmedBreed] = useState<string>('');
  const [confirmedAge, setConfirmedAge] = useState<string>('');
  const [confirmedCoat, setConfirmedCoat] = useState<string>('');
  const [confirmedInjury, setConfirmedInjury] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');
  const [address, setAddress] = useState<string>('Live Street Geolocation (Tap to detect)');
  const [lat, setLat] = useState<number>(13.0827);
  const [lon, setLon] = useState<number>(80.2707);
  const [locating, setLocating] = useState<boolean>(false);

  // Saved report state
  const [savedReport, setSavedReport] = useState<DogAnalysisReport | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  // Cloud AI & Storage Connectivity
  const [hasCloudAI, setHasCloudAI] = useState<boolean>(false);
  const [cloudModalVisible, setCloudModalVisible] = useState<boolean>(false);

  useEffect(() => {
    checkCloudState();
  }, []);

  const checkCloudState = async () => {
    const ready = await isCloudAIConfigured();
    setHasCloudAI(ready);
  };

  // Step 1: Camera capture
  const handleTakePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Denied', 'Camera permission is required to photograph street dogs.');
        return;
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
        setImageUri(uri);
        setErrorMsg('');
      }
    } catch (e: any) {
      setErrorMsg('Failed to open camera: ' + e.message);
    }
  };

  // Step 1: Pick from Gallery
  const handlePickGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Denied', 'Media library permission is required to upload a dog photo.');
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
        setImageUri(uri);
        setErrorMsg('');
      }
    } catch (e: any) {
      setErrorMsg('Failed to select photo: ' + e.message);
    }
  };

  // Step 2: Trigger AI Analysis
  const handleStartAnalysis = async () => {
    if (!imageUri) {
      setErrorMsg('Please capture or select a photo first.');
      return;
    }
    setStep('analyzing');
    setErrorMsg('');

    try {
      const result = await aiService.analyzeDogImage(imageUri, {
        description: 'Citizen street dog photograph analysis',
      });
      setAnalysisResult(result);

      // Pre-fill confirmed attributes with initial AI estimates
      setConfirmedBreed(result.breed?.label || 'Indian Pariah-type');
      setConfirmedAge(result.age_group?.label || 'Adult');
      setConfirmedCoat(result.coat_colour?.label || 'Brown and white');
      setConfirmedInjury(result.possibleInjury);

      setStep('results');
    } catch (e: any) {
      setErrorMsg('AI Analysis encountered an error: ' + (e.message || 'Unknown'));
      setStep('upload');
    }
  };

  // Detect live GPS
  const handleAcquireLocation = async () => {
    setLocating(true);
    try {
      const loc = await getCurrentLiveLocation();
      setLat(loc.latitude);
      setLon(loc.longitude);
      setAddress(loc.address);
    } catch (e: any) {
      Alert.alert('Location Error', e.message || 'Could not lock live coordinates.');
    } finally {
      setLocating(false);
    }
  };

  // Step 4: Save Confirmed Report
  const handleSaveConfirmedReport = async () => {
    if (!analysisResult) return;
    setSaving(true);
    setErrorMsg('');

    const originalBreed = analysisResult.breed?.label || '';
    const originalAge = analysisResult.age_group?.label || '';
    const originalCoat = analysisResult.coat_colour?.label || '';

    const breedCorrected = confirmedBreed !== originalBreed;
    const ageGroupCorrected = confirmedAge !== originalAge;
    const coatColourCorrected = confirmedCoat !== originalCoat;

    try {
      const report = await aiService.saveDogAnalysisReport({
        userId: user?.uid || 'anonymous-citizen',
        imageUri,
        originalPredictions: {
          breed: analysisResult.breed,
          age_group: analysisResult.age_group,
          coat_colour: analysisResult.coat_colour,
          visible_injury: analysisResult.visible_injury,
        },
        confirmedAttributes: {
          breed: confirmedBreed,
          ageGroup: confirmedAge,
          coatColour: confirmedCoat,
        },
        corrections: {
          breedCorrected,
          ageGroupCorrected,
          coatColourCorrected,
        },
        notes,
        location: {
          latitude: lat,
          longitude: lon,
          address,
        },
        modelVersion: analysisResult.model_version,
      });

      setSavedReport(report);
      setStep('saved');
    } catch (e: any) {
      setErrorMsg('Failed to save report: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  // Bridge to complete 7-Step Report
  const handleTransferToFullReport = () => {
    updateDraft({
      photoUri: imageUri,
      latitude: lat,
      longitude: lon,
      address,
      aiAnalysis: analysisResult || undefined,
      dogDetails: {
        approximateAge: confirmedAge,
        color: confirmedCoat,
        visibleInjury: confirmedInjury,
      },
    });
    router.push('/report/location');
  };

  // Helper for confidence badge styling
  const renderConfidencePill = (conf: number, isUncertain?: boolean) => {
    const pct = formatConfidencePct(conf);
    const norm = normalizeConfidenceToUnit(conf);
    const isLow = isUncertain || norm < 0.65;
    return (
      <View style={[styles.confidenceBadge, isLow ? styles.confidenceBadgeLow : styles.confidenceBadgeHigh]}>
        <Ionicons
          name={isLow ? 'alert-circle-outline' : 'shield-checkmark-outline'}
          size={12}
          color={isLow ? colors.status.orangeText : colors.status.greenText}
        />
        <Text style={[styles.confidenceBadgeText, isLow ? styles.confidenceTextLow : styles.confidenceTextHigh]}>
          {pct}% {isLow ? 'Uncertain' : 'Confidence'}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {/* Screen Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>AI Dog Image Analysis</Text>
          <Text style={styles.headerSub}>Attribute Estimation & Verification</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Cloud AI Status / Config Bar */}
        <TouchableOpacity
          style={[
            styles.cloudAiBar,
            hasCloudAI ? styles.cloudAiBarActive : styles.cloudAiBarSetup,
          ]}
          onPress={() => setCloudModalVisible(true)}
          activeOpacity={0.88}
        >
          <View style={styles.cloudAiBarLeft}>
            <Ionicons
              name={hasCloudAI ? 'sparkles' : 'cloud-upload-outline'}
              size={18}
              color={hasCloudAI ? '#34D399' : '#FBBF24'}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.cloudAiBarTitle}>
                {hasCloudAI ? '⚡ Gemini Cloud Vision AI Active' : '☁️ Connect Free Cloud AI & Storage'}
              </Text>
              <Text style={styles.cloudAiBarSub}>
                {hasCloudAI
                  ? 'Cloud vision recognizing all 300+ dog breeds globally'
                  : 'Tap to connect free Gemini API key & Cloudinary in 30 seconds'}
              </Text>
            </View>
          </View>
          <Ionicons name="settings-outline" size={16} color={hasCloudAI ? '#34D399' : '#FBBF24'} />
        </TouchableOpacity>

        {/* Integrated Flow Callout Banner */}
        <TouchableOpacity
          style={styles.integratedBanner}
          onPress={() => router.replace('/report')}
          activeOpacity={0.88}
        >
          <Ionicons name="sparkles" size={20} color={colors.primaryLight} />
          <View style={{ flex: 1 }}>
            <Text style={styles.integratedBannerTitle}>Integrated Report a Dog Workflow</Text>
            <Text style={styles.integratedBannerSub}>
              Vision AI is directly embedded into the Report a Dog flow with worldwide location & auto-fill.
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.primaryLight} />
        </TouchableOpacity>

        {/* Error Banner */}
        {errorMsg ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* ================= STEP 1: UPLOAD / CAMERA ================= */}
        {step === 'upload' && (
          <View style={styles.sectionCard}>
            <View style={styles.bannerRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="hardware-chip-outline" size={24} color={colors.primaryLight} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Canine Visual Intelligence</Text>
                <Text style={styles.cardSub}>
                  Upload or photograph a street dog to estimate likely breed, life stage, coat coloration, and triage flags.
                </Text>
              </View>
            </View>

            {imageUri ? (
              <View style={styles.imagePreviewContainer}>
                <Image source={{ uri: imageUri }} style={styles.imagePreview} />
                <View style={styles.previewActionsRow}>
                  <TouchableOpacity style={styles.previewActionBtn} onPress={handleTakePhoto}>
                    <Ionicons name="camera-reverse" size={16} color={colors.primaryLight} />
                    <Text style={styles.previewActionText}>Retake</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.previewActionBtn} onPress={handlePickGallery}>
                    <Ionicons name="images" size={16} color={colors.primaryLight} />
                    <Text style={styles.previewActionText}>Replace</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.previewActionBtn, { borderColor: colors.status.red }]}
                    onPress={() => setImageUri('')}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.status.red} />
                    <Text style={[styles.previewActionText, { color: colors.status.red }]}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.uploadPlaceholder}>
                <Ionicons name="image-outline" size={48} color={colors.textMuted} />
                <Text style={styles.uploadPlaceholderText}>No image selected yet</Text>
                <Text style={styles.uploadPlaceholderSub}>
                  Clear, well-lit photos with visible canine face and body yield the highest accuracy.
                </Text>
                <View style={styles.buttonRow}>
                  <TouchableOpacity style={styles.captureBtn} onPress={handleTakePhoto} activeOpacity={0.85}>
                    <Ionicons name="camera" size={20} color="#FFFFFF" />
                    <Text style={styles.captureBtnText}>Open Camera</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.galleryBtn} onPress={handlePickGallery} activeOpacity={0.85}>
                    <Ionicons name="folder-open-outline" size={20} color={colors.textPrimary} />
                    <Text style={styles.galleryBtnText}>Choose Gallery</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {imageUri ? (
              <Button
                title="⚡ Run AI Vision Analysis"
                onPress={handleStartAnalysis}
                style={{ marginTop: spacing.md }}
              />
            ) : null}
          </View>
        )}

        {/* ================= STEP 2: ANALYZING STATE ================= */}
        {step === 'analyzing' && (
          <View style={[styles.sectionCard, { alignItems: 'center', paddingVertical: 40 }]}>
            <ActivityIndicator size="large" color={colors.primaryLight} />
            <Text style={styles.analyzingTitle}>Analysing Dog Image…</Text>
            <Text style={styles.analyzingSub}>
              Evaluating sharpness, extracting color clusters, and matching phenotypic morphology.
            </Text>
            <View style={styles.pulseBox}>
              <Text style={styles.pulseText}>Connecting to Vision Inference Pipeline</Text>
            </View>
          </View>
        )}

        {/* ================= STEP 3: AI RESULTS ================= */}
        {step === 'results' && analysisResult && (
          <View style={styles.containerGap}>
            {/* Disclaimer & Uncertainty Alerts */}
            {analysisResult.uncertainty_warning ? (
              <View style={styles.warningBox}>
                <Ionicons name="warning-outline" size={20} color={colors.status.orangeText} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.warningTitle}>Low Confidence Warning</Text>
                  <Text style={styles.warningSub}>{analysisResult.uncertainty_warning}</Text>
                </View>
              </View>
            ) : null}

            {/* Analyzed Image Preview Card */}
            <View style={styles.resultsImageCard}>
              <Image source={{ uri: imageUri }} style={styles.resultsThumbnail} />
              <View style={{ flex: 1, paddingLeft: 12 }}>
                <Text style={styles.pipelineBadge}>Pipeline: {analysisResult.model_version}</Text>
                <Text style={styles.imageAnalyzedTime}>
                  Analyzed {new Date(analysisResult.analyzedAt).toLocaleTimeString()}
                </Text>
                <TouchableOpacity style={styles.reanalyzeLink} onPress={() => setStep('upload')}>
                  <Ionicons name="refresh" size={14} color={colors.primaryLight} />
                  <Text style={styles.reanalyzeLinkText}>Retake / Re-upload</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* SECTION: DOG IMAGE ANALYSIS */}
            <View style={styles.analysisHeaderBanner}>
              <Ionicons name="hardware-chip-outline" size={18} color="#00D29E" />
              <Text style={styles.analysisHeaderTitle}>DOG IMAGE ANALYSIS</Text>
            </View>

            {/* 1. CANINE BREED PREDICTION - TOP 3 PREDICTIONS */}
            <View style={styles.attributeCard}>
              <View style={styles.attributeHeader}>
                <View style={styles.attributeTitleRow}>
                  <Ionicons name="paw" size={16} color={colors.primaryLight} />
                  <Text style={styles.attributeName}>Primary Breed</Text>
                </View>
                <View style={styles.primaryPercentPill}>
                  <Text style={styles.primaryPercentText}>
                    {formatConfidencePct(analysisResult.breed_predictions?.[0]?.confidence ?? analysisResult.breed.confidence)}%
                  </Text>
                </View>
              </View>
              <Text style={styles.predictedValue}>
                {analysisResult.breed_predictions?.[0]?.breed || analysisResult.breed.label}
              </Text>
              <Text style={styles.attributeNote}>{analysisResult.breed.notes}</Text>

              {/* Alternative Breed Predictions (2 and 3) */}
              {analysisResult.breed_predictions && analysisResult.breed_predictions.length > 1 ? (
                <View style={styles.alternativesSection}>
                  <Text style={styles.alternativesHeaderTitle}>Alternative Breed Predictions</Text>
                  {analysisResult.breed_predictions.slice(1, 3).map((pred, idx) => {
                    const isSelected = confirmedBreed === pred.breed;
                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[styles.alternativeCard, isSelected && styles.alternativeCardSelected]}
                        onPress={() => setConfirmedBreed(pred.breed)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.alternativeIndexText}>{idx + 1}.</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.alternativeBreedName, isSelected && styles.selectedBreedTextActive]}>
                            {pred.breed}
                          </Text>
                        </View>
                        <Text style={styles.alternativePercentText}>{formatConfidencePct(pred.confidence)}%</Text>
                        {isSelected ? (
                          <Ionicons name="checkmark-circle" size={18} color="#00D29E" style={{ marginLeft: 6 }} />
                        ) : (
                          <Text style={styles.tapToSelectHint}>Select</Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}

              {/* Selected Breed Display & Selector */}
              <View style={styles.selectedBreedRow}>
                <Text style={styles.selectedBreedLabel}>Selected Breed: </Text>
                <Text style={styles.selectedBreedHighlight}>{confirmedBreed}</Text>
                <TouchableOpacity
                  style={styles.changeBreedBtn}
                  onPress={() => {
                    const next = confirmedBreed === 'Indian Pariah Dog / Indie' ? 'Labrador Retriever' : 'Indian Pariah Dog / Indie';
                    setConfirmedBreed(next);
                  }}
                >
                  <Text style={styles.changeBreedBtnText}>[Change Breed]</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.chipSelectionLabel}>Or Choose Recognized Category:</Text>
              <View style={styles.chipsRow}>
                {BREED_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.chip, confirmedBreed === opt && styles.chipActive]}
                    onPress={() => setConfirmedBreed(opt)}
                  >
                    <Text style={[styles.chipText, confirmedBreed === opt && styles.chipTextActive]}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* 2. EAR TAG DETECTION */}
            <View style={styles.attributeCard}>
              <View style={styles.attributeHeader}>
                <View style={styles.attributeTitleRow}>
                  <Ionicons name="pricetag" size={16} color="#38BDF8" />
                  <Text style={styles.attributeName}>Ear Tag Detection</Text>
                </View>
                <View style={[
                  styles.earTagStatusBadge,
                  analysisResult.ear_tag?.status === 'found' ? styles.earTagFoundBadge :
                  analysisResult.ear_tag?.status === 'unable_to_determine' ? styles.earTagUncertainBadge : styles.earTagNotFoundBadge
                ]}>
                  <Ionicons
                    name={
                      analysisResult.ear_tag?.status === 'found' ? 'checkmark-circle' :
                      analysisResult.ear_tag?.status === 'unable_to_determine' ? 'help-circle' : 'close-circle'
                    }
                    size={14}
                    color={
                      analysisResult.ear_tag?.status === 'found' ? '#00D29E' :
                      analysisResult.ear_tag?.status === 'unable_to_determine' ? '#F59E0B' : '#94A8C0'
                    }
                  />
                  <Text style={[
                    styles.earTagStatusText,
                    analysisResult.ear_tag?.status === 'found' ? { color: '#00D29E' } :
                    analysisResult.ear_tag?.status === 'unable_to_determine' ? { color: '#F59E0B' } : { color: '#94A8C0' }
                  ]}>
                    Status: {
                      analysisResult.ear_tag?.status === 'found' ? 'Ear Tag Found' :
                      analysisResult.ear_tag?.status === 'unable_to_determine' ? 'Unable to Determine' : 'Ear Tag Not Found'
                    }
                  </Text>
                </View>
              </View>
              <Text style={styles.attributeNote}>
                {analysisResult.ear_tag?.status === 'found'
                  ? (analysisResult.ear_tag?.id ? `Municipal ear tag detected with readable ID: ${analysisResult.ear_tag.id}` : 'Visible ear tag detected on canine subject.')
                  : analysisResult.ear_tag?.status === 'unable_to_determine'
                  ? 'Unable to clearly determine ear tag presence. Please confirm manually.'
                  : 'Both ears evaluated; no visible ear tag or municipal notch detected.'}
              </Text>
            </View>

            {/* 3. GENDER DETECTION */}
            <View style={styles.attributeCard}>
              <View style={styles.attributeHeader}>
                <View style={styles.attributeTitleRow}>
                  <Ionicons name="male-female" size={16} color="#A78BFA" />
                  <Text style={styles.attributeName}>Gender Detection</Text>
                </View>
                <View style={styles.genderBadge}>
                  <Text style={styles.genderBadgeText}>
                    Gender: {analysisResult.gender ? (analysisResult.gender === 'male' ? 'Male' : analysisResult.gender === 'female' ? 'Female' : 'Unknown') : 'Unknown'}
                  </Text>
                </View>
              </View>
              <Text style={styles.attributeNote}>
                {analysisResult.gender === 'male' || analysisResult.gender === 'female'
                  ? `Visual evidence confirms canine is ${analysisResult.gender}.`
                  : 'Gender cannot be reliably determined from this image. (Never guessed)'}
              </Text>
            </View>

            {/* 2. Age Group Attribute */}
            <View style={styles.attributeCard}>
              <View style={styles.attributeHeader}>
                <View style={styles.attributeTitleRow}>
                  <Ionicons name="time" size={16} color={colors.accentSapphire} />
                  <Text style={styles.attributeName}>Life Stage Group</Text>
                </View>
                {renderConfidencePill(analysisResult.age_group.confidence, analysisResult.age_group.is_uncertain)}
              </View>
              <Text style={styles.predictedValue}>{confirmedAge}</Text>
              <Text style={styles.attributeNote}>{analysisResult.age_group.notes}</Text>

              <Text style={styles.chipSelectionLabel}>Correct / Confirm Age Group:</Text>
              <View style={styles.chipsRow}>
                {AGE_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.chip, confirmedAge === opt && styles.chipActive]}
                    onPress={() => setConfirmedAge(opt)}
                  >
                    <Text style={[styles.chipText, confirmedAge === opt && styles.chipTextActive]}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* 3. Coat Colour Attribute */}
            <View style={styles.attributeCard}>
              <View style={styles.attributeHeader}>
                <View style={styles.attributeTitleRow}>
                  <Ionicons name="color-palette" size={16} color={colors.accentTeal} />
                  <Text style={styles.attributeName}>Coat Colour & Pigment</Text>
                </View>
                {renderConfidencePill(analysisResult.coat_colour.confidence, analysisResult.coat_colour.is_uncertain)}
              </View>
              <Text style={styles.predictedValue}>{confirmedCoat}</Text>
              <Text style={styles.attributeNote}>{analysisResult.coat_colour.notes}</Text>

              <Text style={styles.chipSelectionLabel}>Correct / Confirm Coat Colour:</Text>
              <View style={styles.chipsRow}>
                {COAT_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.chip, confirmedCoat === opt && styles.chipActive]}
                    onPress={() => setConfirmedCoat(opt)}
                  >
                    <Text style={[styles.chipText, confirmedCoat === opt && styles.chipTextActive]}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Mandatory Ethical Notice */}
            <View style={styles.disclaimerBox}>
              <Ionicons name="information-circle-outline" size={18} color={colors.textSecondary} />
              <Text style={styles.disclaimerText}>{AI_DISCLAIMER_TEXT}</Text>
            </View>

            {/* Continue to Review & Confirmation */}
            <Button
              title="Proceed to Review & Confirm"
              onPress={() => setStep('review')}
              style={{ marginTop: spacing.xs }}
            />
          </View>
        )}

        {/* ================= STEP 4: REVIEW & CONFIRMATION ================= */}
        {step === 'review' && analysisResult && (
          <View style={styles.containerGap}>
            <View style={styles.sectionCard}>
              <Text style={styles.cardTitle}>Review & Verify Attributes</Text>
              <Text style={styles.cardSub}>
                Below is a side-by-side comparison of the original AI model estimates versus your confirmed attributes.
              </Text>

              {/* Comparison Table */}
              <View style={styles.comparisonTable}>
                {/* Breed Row */}
                <View style={styles.tableRow}>
                  <Text style={styles.tableLabel}>Breed / Type</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tableValue}>{confirmedBreed}</Text>
                    <Text style={styles.tableSub}>
                      {confirmedBreed === analysisResult.breed.label ? '🤖 AI Predicted' : '✏️ User Corrected'}
                      {` (Orig: ${analysisResult.breed.label} — ${formatConfidencePct(analysisResult.breed.confidence)}%)`}
                    </Text>
                  </View>
                </View>

                {/* Age Row */}
                <View style={styles.tableRow}>
                  <Text style={styles.tableLabel}>Age Group</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tableValue}>{confirmedAge}</Text>
                    <Text style={styles.tableSub}>
                      {confirmedAge === analysisResult.age_group.label ? '🤖 AI Predicted' : '✏️ User Corrected'}
                      {` (Orig: ${analysisResult.age_group.label} — ${formatConfidencePct(analysisResult.age_group.confidence)}%)`}
                    </Text>
                  </View>
                </View>

                {/* Coat Row */}
                <View style={styles.tableRow}>
                  <Text style={styles.tableLabel}>Coat Colour</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tableValue}>{confirmedCoat}</Text>
                    <Text style={styles.tableSub}>
                      {confirmedCoat === analysisResult.coat_colour.label ? '🤖 AI Predicted' : '✏️ User Corrected'}
                      {` (Orig: ${analysisResult.coat_colour.label} — ${formatConfidencePct(analysisResult.coat_colour.confidence)}%)`}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Location Input with Live GPS Lock */}
              <Text style={[styles.chipSelectionLabel, { marginTop: 14 }]}>Location / Sighting Zone:</Text>
              <View style={styles.locationInputRow}>
                <Ionicons name="location" size={18} color={colors.primaryLight} />
                <TextInput
                  style={styles.locationTextInput}
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Enter sighting address or landmark"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
              <TouchableOpacity
                style={styles.gpsLockBtn}
                onPress={handleAcquireLocation}
                disabled={locating}
              >
                {locating ? (
                  <ActivityIndicator size="small" color={colors.primaryLight} />
                ) : (
                  <>
                    <Ionicons name="navigate-circle-outline" size={16} color={colors.primaryLight} />
                    <Text style={styles.gpsLockText}>Lock Live GPS Address</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Notes Input */}
              <Text style={[styles.chipSelectionLabel, { marginTop: 14 }]}>Optional Field Notes:</Text>
              <TextInput
                style={styles.notesInput}
                value={notes}
                onChangeText={setNotes}
                placeholder="Distinctive ear notch, behavior, or landmark notes..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
              />

              {/* Confirm & Save Button */}
              <Button
                title={saving ? 'Saving Report...' : '💾 Confirm & Save Dog Report'}
                onPress={handleSaveConfirmedReport}
                loading={saving}
                style={{ marginTop: spacing.md }}
              />

              <TouchableOpacity
                style={styles.editAgainBtn}
                onPress={() => setStep('results')}
              >
                <Text style={styles.editAgainText}>← Back to Attribute Editor</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ================= STEP 5: SAVED DOG REPORT ================= */}
        {step === 'saved' && savedReport && (
          <View style={styles.containerGap}>
            <View style={styles.successBanner}>
              <Ionicons name="checkmark-circle" size={44} color={colors.status.green} />
              <Text style={styles.successTitle}>Dog Report Confirmed & Saved</Text>
              <Text style={styles.successReportId}>Report ID: {savedReport.reportId}</Text>
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.sectionCardTitle}>Confirmed Canine Profile</Text>

              {savedReport.imageUri ? (
                <Image source={{ uri: savedReport.imageUri }} style={styles.savedReportImage} />
              ) : null}

              <View style={styles.savedAttributeRow}>
                <Text style={styles.savedAttrLabel}>Breed / Type:</Text>
                <Text style={styles.savedAttrValue}>{savedReport.confirmedAttributes.breed}</Text>
                <Text style={styles.savedAttrBadge}>
                  {savedReport.corrections.breedCorrected ? '[User-Corrected]' : '[AI-Predicted]'}
                </Text>
              </View>

              <View style={styles.savedAttributeRow}>
                <Text style={styles.savedAttrLabel}>Age Group:</Text>
                <Text style={styles.savedAttrValue}>{savedReport.confirmedAttributes.ageGroup}</Text>
                <Text style={styles.savedAttrBadge}>
                  {savedReport.corrections.ageGroupCorrected ? '[User-Corrected]' : '[AI-Predicted]'}
                </Text>
              </View>

              <View style={styles.savedAttributeRow}>
                <Text style={styles.savedAttrLabel}>Coat Colour:</Text>
                <Text style={styles.savedAttrValue}>{savedReport.confirmedAttributes.coatColour}</Text>
                <Text style={styles.savedAttrBadge}>
                  {savedReport.corrections.coatColourCorrected ? '[User-Corrected]' : '[AI-Predicted]'}
                </Text>
              </View>

              {savedReport.location?.address ? (
                <View style={styles.savedAttributeRow}>
                  <Text style={styles.savedAttrLabel}>Location:</Text>
                  <Text style={[styles.savedAttrValue, { flex: 1 }]}>{savedReport.location.address}</Text>
                </View>
              ) : null}

              {/* Action Buttons */}
              <Button
                title="🐕 File Full Street Dog Report"
                onPress={handleTransferToFullReport}
                style={{ marginTop: spacing.md }}
              />

              <TouchableOpacity
                style={styles.newAnalysisBtn}
                onPress={() => {
                  setImageUri('');
                  setAnalysisResult(null);
                  setSavedReport(null);
                  setStep('upload');
                }}
              >
                <Ionicons name="add-circle-outline" size={18} color={colors.textPrimary} />
                <Text style={styles.newAnalysisText}>Analyze Another Dog Photo</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      <CloudSettingsModal
        visible={cloudModalVisible}
        onClose={() => {
          setCloudModalVisible(false);
          checkCloudState();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    backgroundColor: colors.surface,
    gap: 12,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerSub: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  containerGap: {
    gap: 14,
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
  cloudAiBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1.2,
    marginBottom: spacing.md,
  },
  cloudAiBarActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  cloudAiBarSetup: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  cloudAiBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    marginRight: spacing.sm,
  },
  cloudAiBarTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  cloudAiBarSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  integratedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.35)',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  integratedBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  integratedBannerSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.2,
    borderColor: colors.border,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.md,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardSub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  uploadPlaceholder: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surfaceAlt,
  },
  uploadPlaceholderText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  uploadPlaceholderSub: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
    marginBottom: spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  captureBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    gap: 6,
  },
  captureBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  galleryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    gap: 6,
  },
  galleryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  imagePreviewContainer: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  imagePreview: {
    width: '100%',
    height: 220,
    resizeMode: 'cover',
  },
  previewActionsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    padding: spacing.sm,
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  previewActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  analyzingTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  analyzingSub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
    maxWidth: 280,
  },
  pulseBox: {
    marginTop: spacing.lg,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pulseText: {
    fontSize: 11,
    color: colors.primaryLight,
    fontWeight: '700',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.status.orangeLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.status.orange,
  },
  warningTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.status.orangeText,
  },
  warningSub: {
    fontSize: 11,
    color: colors.status.orangeText,
    marginTop: 2,
    lineHeight: 16,
  },
  resultsImageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultsThumbnail: {
    width: 68,
    height: 68,
    borderRadius: borderRadius.md,
  },
  pipelineBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  imageAnalyzedTime: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  reanalyzeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  reanalyzeLinkText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primaryLight,
  },
  attributeCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.2,
    borderColor: colors.border,
  },
  attributeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  attributeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  attributeName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  confidenceBadgeHigh: {
    backgroundColor: colors.status.greenLight,
  },
  confidenceBadgeLow: {
    backgroundColor: colors.status.orangeLight,
  },
  confidenceBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  confidenceTextHigh: {
    color: colors.status.greenText,
  },
  confidenceTextLow: {
    color: colors.status.orangeText,
  },
  predictedValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  attributeNote: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 15,
    marginBottom: 10,
  },
  chipSelectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  disclaimerText: {
    fontSize: 11,
    color: colors.textMuted,
    flex: 1,
    lineHeight: 16,
  },
  analysisHeaderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0, 210, 158, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.25)',
    borderRadius: borderRadius.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  analysisHeaderTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#00D29E',
    letterSpacing: 0.8,
  },
  primaryPercentPill: {
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: '#00D29E',
  },
  primaryPercentText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00D29E',
  },
  alternativesSection: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(98, 125, 152, 0.2)',
  },
  alternativesHeaderTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  alternativeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 36, 56, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(98, 125, 152, 0.3)',
    borderRadius: borderRadius.md,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  alternativeCardSelected: {
    borderColor: '#00D29E',
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
  },
  alternativeIndexText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    marginRight: 6,
  },
  alternativeBreedName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  selectedBreedTextActive: {
    color: '#00D29E',
    fontWeight: '700',
  },
  alternativePercentText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginLeft: 6,
  },
  tapToSelectHint: {
    fontSize: 11,
    color: colors.primaryLight,
    marginLeft: 6,
    textDecorationLine: 'underline',
  },
  selectedBreedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 10,
    padding: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
  },
  selectedBreedLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  selectedBreedHighlight: {
    fontSize: 13,
    color: '#38BDF8',
    fontWeight: '700',
    flex: 1,
  },
  changeBreedBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  changeBreedBtnText: {
    fontSize: 12,
    color: '#00D29E',
    fontWeight: '700',
  },
  earTagStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  earTagFoundBadge: {
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    borderColor: '#00D29E',
  },
  earTagUncertainBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: '#F59E0B',
  },
  earTagNotFoundBadge: {
    backgroundColor: 'rgba(148, 168, 192, 0.15)',
    borderColor: 'rgba(148, 168, 192, 0.3)',
  },
  earTagStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  genderBadge: {
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    borderWidth: 1,
    borderColor: '#A78BFA',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  genderBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A78BFA',
  },

  comparisonTable: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  tableLabel: {
    width: 95,
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tableValue: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  tableSub: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  locationInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  locationTextInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 12,
    color: colors.textPrimary,
  },
  gpsLockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingVertical: 4,
  },
  gpsLockText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  notesInput: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 12,
    color: colors.textPrimary,
    textAlignVertical: 'top',
    height: 70,
  },
  editAgainBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 6,
  },
  editAgainText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryLight,
  },
  successBanner: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 8,
  },
  successReportId: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryLight,
    marginTop: 4,
  },
  sectionCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 10,
  },
  savedReportImage: {
    width: '100%',
    height: 180,
    borderRadius: borderRadius.md,
    marginBottom: 12,
  },
  savedAttributeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    gap: 6,
  },
  savedAttrLabel: {
    width: 90,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  savedAttrValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  savedAttrBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryLight,
    marginLeft: 'auto',
  },
  newAnalysisBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 10,
  },
  newAnalysisText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
