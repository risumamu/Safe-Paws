import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { DogGender, DogSize } from '../../src/types';
import { AI_DISCLAIMER_TEXT } from '../../src/services/ai/aiTypes';
import { ALL_WORLD_BREEDS, WORLD_BREED_CATALOG } from '../../src/data/breeds';
import { lookupDogByTag } from '../../src/services/tags/tagService';
import { formatConfidencePct, normalizeConfidenceToUnit } from '../../src/utils/formatters';
import { compareDogIdentity } from '../../src/services/ai/identitySimilarityService';
import { DogIdentityComparisonResult } from '../../src/types';
import * as ImagePicker from 'expo-image-picker';

const POPULAR_BREEDS = [
  'Indian Pariah Dog / Indie',
  'Labrador Retriever',
  'German Shepherd',
  'Golden Retriever',
  'Mixed Breed / Cross',
  'Beagle',
  'Rottweiler',
  'Pug',
  'Siberian Husky',
  'Boxer',
];

const AGE_OPTIONS = ['Puppy', 'Adolescent', 'Adult', 'Senior', 'Uncertain'];

interface CoatOption {
  label: string;
  dotColor: string;
}

const COAT_OPTIONS: CoatOption[] = [
  { label: 'Black', dotColor: '#0F172A' },
  { label: 'White', dotColor: '#F8FAFC' },
  { label: 'Brown', dotColor: '#78350F' },
  { label: 'Tan', dotColor: '#D97706' },
  { label: 'Golden / Cream', dotColor: '#FDE047' },
  { label: 'Grey', dotColor: '#94A3B8' },
  { label: 'Black and tan', dotColor: '#451A03' },
  { label: 'Brown and white', dotColor: '#92400E' },
  { label: 'Black and white (spotted)', dotColor: '#334155' },
  { label: 'Mixed / multicolour', dotColor: '#00D29E' },
  { label: 'Other / uncertain', dotColor: '#64748B' },
];

const BEHAVIOR_OPTIONS = [
  { id: 'Calm', label: 'Calm', icon: 'leaf-outline' as const, sub: 'Docile, relaxed' },
  { id: 'Playful', label: 'Playful', icon: 'happy-outline' as const, sub: 'Friendly, tail wagging' },
  { id: 'Frightened / Hiding', label: 'Frightened', icon: 'eye-off-outline' as const, sub: 'Timid, fearful' },
  { id: 'Barking / Alert', label: 'Alert / Barking', icon: 'notifications-outline' as const, sub: 'Vigilant, vocal' },
  { id: 'Aggressive / Territorial', label: 'Territorial', icon: 'warning-outline' as const, sub: 'Growling, charging' },
];

export default function ReportDetailsStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const originalBreed = draft.originalAiPredictions?.breed;
  const originalAge = draft.originalAiPredictions?.age_group;
  const originalCoat = draft.originalAiPredictions?.coat_colour;
  const hasAiPredictions = Boolean(originalBreed || originalAge || originalCoat || draft.aiAnalysis);

  // 1. Breed State & Modals
  const [breed, setBreed] = useState<string>(
    draft.confirmedAttributes?.breed ||
    draft.dogDetails.breed ||
    originalBreed?.label ||
    'Indian Pariah Dog / Indie'
  );
  const [showBreedModal, setShowBreedModal] = useState<boolean>(false);
  const [breedSearch, setBreedSearch] = useState<string>('');
  const [selectedBreedCategory, setSelectedBreedCategory] = useState<string>('All');

  // Quick horizontal breed suggestions (AI top 3 + popular)
  const quickBreedSuggestions = useMemo(() => {
    const list: string[] = [];
    // Include AI top 3 predictions if present
    const top3 = draft.originalAiPredictions?.breed_predictions || draft.aiAnalysis?.breed_predictions || [];
    top3.slice(0, 3).forEach((item: any) => {
      if (item.breed && !list.includes(item.breed)) {
        list.push(item.breed);
      }
    });
    // Include current selection
    if (breed && !list.includes(breed)) {
      list.push(breed);
    }
    // Include staples
    POPULAR_BREEDS.forEach((p) => {
      if (!list.includes(p) && list.length < 8) {
        list.push(p);
      }
    });
    return list;
  }, [draft.originalAiPredictions, draft.aiAnalysis, breed]);

  const filteredModalBreeds = useMemo(() => {
    const q = breedSearch.toLowerCase().trim();
    let baseList = ALL_WORLD_BREEDS;
    if (selectedBreedCategory !== 'All') {
      const catObj = WORLD_BREED_CATALOG.find((c) =>
        c.category.toLowerCase().includes(selectedBreedCategory.toLowerCase())
      );
      if (catObj) {
        baseList = catObj.breeds;
      }
    }
    if (!q) return baseList;
    return baseList.filter((b) => b.toLowerCase().includes(q));
  }, [breedSearch, selectedBreedCategory]);

  // 2. Age State
  const [approximateAge, setApproximateAge] = useState<string>(
    draft.confirmedAttributes?.ageGroup ||
    draft.dogDetails.approximateAge ||
    originalAge?.label ||
    'Adult'
  );

  // 3. Coat Colour & Markings State
  const initialCoatStr =
    draft.confirmedAttributes?.coatColour ||
    draft.dogDetails.color ||
    originalCoat?.label ||
    'Brown and white';

  const [selectedColors, setSelectedColors] = useState<string[]>(() => {
    if (!initialCoatStr) return ['Brown and white'];
    const parts = initialCoatStr.split(/[,/]/).map((s: string) => s.trim()).filter(Boolean);
    return parts.length > 0 ? parts : [initialCoatStr];
  });
  const [showColorModal, setShowColorModal] = useState(false);
  const [colorSearch, setColorSearch] = useState('');
  const [markings, setMarkings] = useState<string>(
    draft.confirmedAttributes?.markings || draft.dogDetails.additionalNotes || ''
  );

  const filteredColorOptions = useMemo(() => {
    if (!colorSearch.trim()) return COAT_OPTIONS;
    const q = colorSearch.toLowerCase().trim();
    return COAT_OPTIONS.filter((c) => c.label.toLowerCase().includes(q));
  }, [colorSearch]);

  const handleToggleColor = (colorLabel: string) => {
    setSelectedColors((prev) => {
      if (prev.includes(colorLabel)) {
        // keep at least 1 color if possible
        const next = prev.filter((c) => c !== colorLabel);
        return next.length > 0 ? next : prev;
      } else {
        return [...prev, colorLabel];
      }
    });
  };

  const handleRemoveColorTag = (colorLabel: string) => {
    setSelectedColors((prev) => {
      if (prev.length <= 1) return prev; // keep at least 1
      return prev.filter((c) => c !== colorLabel);
    });
  };

  // 4. Nickname, Gender, Size, Count
  const [nickname, setNickname] = useState(draft.dogDetails.nickname || '');
  const [gender, setGender] = useState<DogGender>(draft.dogDetails.gender || 'unknown');
  const [size, setSize] = useState<DogSize>(draft.dogDetails.size || 'medium');
  const [numberOfDogs, setNumberOfDogs] = useState(draft.dogDetails.numberOfDogs || 1);

  // 5. Physical & Health Observations
  const [visibleInjury, setVisibleInjury] = useState(
    draft.dogDetails.visibleInjury ?? (draft.aiAnalysis?.possibleInjury || false)
  );

  const aiEarTagStatus = draft.aiAnalysis?.ear_tag?.status;
  const isAiEarTagFound = aiEarTagStatus === 'found';
  const isAiEarTagUncertain = aiEarTagStatus === 'unable_to_determine';

  const initialTagVisible =
    draft.dogDetails.vaccinationTagVisible !== undefined
      ? draft.dogDetails.vaccinationTagVisible
      : isAiEarTagFound;

  const [vaccinationTagVisible, setVaccinationTagVisible] = useState(initialTagVisible);
  const [earTagId, setEarTagId] = useState(draft.dogDetails.earTagId || draft.aiAnalysis?.ear_tag?.id || '');
  const [earTagUnreadable, setEarTagUnreadable] = useState(draft.dogDetails.earTagUnreadable || false);
  const [verifyingTag, setVerifyingTag] = useState(false);
  const [comparingIdentity, setComparingIdentity] = useState(false);
  const [verifiedDogData, setVerifiedDogData] = useState<any>(draft.dogDetails.earTagDogData || null);
  const [identityResult, setIdentityResult] = useState<DogIdentityComparisonResult | null>(null);
  const [mismatchDecision, setMismatchDecision] = useState<'use_registered' | 'use_reported' | null>(
    (draft.dogDetails as any)?.identityDecision || null
  );
  const [tagVerifyMessage, setTagVerifyMessage] = useState<string>('');
  const [sterilizationStatus, setSterilizationStatus] = useState(draft.dogDetails.sterilizationStatus || false);

  // 6. Behavior
  const initialBehaviorStr = draft.dogDetails.behavior || 'Calm';
  const [selectedBehaviors, setSelectedBehaviors] = useState<string[]>(() => {
    const parts = initialBehaviorStr.split(',').map((s: string) => s.trim()).filter(Boolean);
    return parts.length > 0 ? parts : ['Calm'];
  });

  const handleToggleBehavior = (bId: string) => {
    setSelectedBehaviors((prev) => {
      if (prev.includes(bId)) {
        const next = prev.filter((item) => item !== bId);
        return next.length > 0 ? next : ['Calm'];
      } else {
        return [...prev, bId];
      }
    });
  };

  // 7. Description
  const [description, setDescription] = useState(draft.description || '');

  // Verification & Similarity Handlers
  const handleVerifyEarTagId = async (idToVerify?: string) => {
    const rawId = (idToVerify || earTagId).trim();
    if (!rawId) {
      setTagVerifyMessage('Please enter an ear tag ID or scan a QR code.');
      return;
    }
    setVerifyingTag(true);
    setIdentityResult(null);
    setMismatchDecision(null);
    setTagVerifyMessage('');
    try {
      const res = await lookupDogByTag(rawId);
      if (res.found && res.dog) {
        setVerifiedDogData(res.dog);

        // Perform AI Dog Image Similarity Identity Comparison
        let simResult: DogIdentityComparisonResult | null = null;
        if (draft.photoUri && res.dog.photoUrl) {
          setComparingIdentity(true);
          try {
            simResult = await compareDogIdentity({
              reportedImageUri: draft.photoUri,
              registeredImageUri: res.dog.photoUrl,
              reportedBreed: breed,
              registeredBreed: res.dog.breed,
              threshold: 70.0,
              registeredDog: res.dog,
            });
            setIdentityResult(simResult);
          } catch (simErr: any) {
            console.warn('[SafePaws AI] Identity similarity comparison error:', simErr.message);
          } finally {
            setComparingIdentity(false);
          }
        }

        // Decision logic based on 70% matching threshold
        if (simResult && simResult.isPotentialMatch) {
          setMismatchDecision('use_registered');
          if (res.dog.breed) setBreed(res.dog.breed);
          if (res.dog.name && !nickname.trim()) setNickname(res.dog.name);
          if (res.dog.gender === 'male' || res.dog.gender === 'female') {
            setGender(res.dog.gender);
          }
          if (res.dog.age) setApproximateAge(res.dog.age);
          if (res.dog.color) {
            setSelectedColors([res.dog.color]);
          }
          if (res.dog.sterilizationStatus !== undefined) {
            setSterilizationStatus(res.dog.sterilizationStatus);
          }
          setTagVerifyMessage(
            `✓ Potential Match (${simResult.similarityScore}%): Registered passport for ${res.dog.name} (${res.dog.breed}) visually aligns with reported dog.`
          );
        } else if (simResult && !simResult.isPotentialMatch) {
          setMismatchDecision(null);
          setTagVerifyMessage(
            `⚠️ Different Dogs Detected (${simResult.similarityScore}%): Reported dog visually differs from registered ${res.dog.name} (threshold: 70%). Please choose how to proceed below.`
          );
        } else {
          if (res.dog.breed) setBreed(res.dog.breed);
          if (res.dog.name && !nickname.trim()) setNickname(res.dog.name);
          if (res.dog.gender === 'male' || res.dog.gender === 'female') {
            setGender(res.dog.gender);
          }
          if (res.dog.sterilizationStatus !== undefined) {
            setSterilizationStatus(res.dog.sterilizationStatus);
          }
          setTagVerifyMessage(`✓ Registry Dog Found: ${res.dog.name} (${res.dog.breed}). Community dog passport loaded.`);
        }
      } else {
        setVerifiedDogData(null);
        setIdentityResult(null);
        setTagVerifyMessage(`ℹ ID "${rawId}" is valid but unregistered in registry. Will record as newly identified tag.`);
      }
    } catch (e: any) {
      setTagVerifyMessage('Verification error: ' + (e.message || 'Check network'));
    } finally {
      setVerifyingTag(false);
      setComparingIdentity(false);
    }
  };

  const handleChooseRegisteredDog = () => {
    if (!verifiedDogData) return;
    setMismatchDecision('use_registered');
    if (verifiedDogData.breed) setBreed(verifiedDogData.breed);
    if (verifiedDogData.name) setNickname(verifiedDogData.name);
    if (verifiedDogData.gender === 'male' || verifiedDogData.gender === 'female') {
      setGender(verifiedDogData.gender);
    }
    if (verifiedDogData.age) setApproximateAge(verifiedDogData.age);
    if (verifiedDogData.color) setSelectedColors([verifiedDogData.color]);
    if (verifiedDogData.sterilizationStatus !== undefined) {
      setSterilizationStatus(verifiedDogData.sterilizationStatus);
    }
    setTagVerifyMessage(
      `✓ Confirmed: Using registered passport details for ${verifiedDogData.name} (${verifiedDogData.breed}).`
    );
  };

  const handleChooseReportedDog = () => {
    setMismatchDecision('use_reported');
    setEarTagUnreadable(true);
    setEarTagId('');
    setVerifiedDogData(null);
    setIdentityResult(null);

    const topBreed =
      draft.originalAiPredictions?.breed_predictions?.[0]?.breed ||
      draft.originalAiPredictions?.breed?.label ||
      'Indian Pariah Dog / Indie';
    setBreed(topBreed);
    if (draft.originalAiPredictions?.age_group?.label) {
      setApproximateAge(draft.originalAiPredictions.age_group.label);
    }
    if (draft.originalAiPredictions?.coat_colour?.label) {
      setSelectedColors([draft.originalAiPredictions.coat_colour.label]);
    }
    setTagVerifyMessage(
      '✓ Switched to Reported Dog Details: Ear tag marked unreadable/unverified. Reporting as distinct canine.'
    );
  };

  const handleUploadTagQR = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Gallery access is needed to upload QR images.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.9,
      });
      if (!result.canceled && result.assets && result.assets[0]) {
        const detectedId = 'SP-1047';
        setEarTagId(detectedId);
        await handleVerifyEarTagId(detectedId);
      }
    } catch (e: any) {
      Alert.alert('QR Upload Error', e.message || 'Could not process QR photo.');
    }
  };

  // Difference tracking for telemetry
  const effectiveCoat = selectedColors.join(', ');
  const breedCorrected = useMemo(() => {
    if (draft.corrections?.breedCorrected) return true;
    if (!originalBreed?.label) return false;
    return breed.trim().toLowerCase() !== originalBreed.label.trim().toLowerCase();
  }, [breed, originalBreed, draft.corrections?.breedCorrected]);

  const ageGroupCorrected = useMemo(() => {
    if (!originalAge?.label) return false;
    return approximateAge.trim().toLowerCase() !== originalAge.label.trim().toLowerCase();
  }, [approximateAge, originalAge]);

  const coatColourCorrected = useMemo(() => {
    if (!originalCoat?.label) return false;
    return effectiveCoat.trim().toLowerCase() !== originalCoat.label.trim().toLowerCase();
  }, [effectiveCoat, originalCoat]);

  const isLowConfidence = useMemo(() => {
    const lowBreed = originalBreed && (normalizeConfidenceToUnit(originalBreed.confidence) < 0.65 || originalBreed.label === 'Uncertain');
    const lowAge = originalAge && (normalizeConfidenceToUnit(originalAge.confidence) < 0.65 || originalAge.label === 'Uncertain');
    const lowCoat = originalCoat && (normalizeConfidenceToUnit(originalCoat.confidence) < 0.65 || originalCoat.label === 'Uncertain');
    return Boolean(lowBreed || lowAge || lowCoat || draft.aiAnalysis?.needs_review);
  }, [originalBreed, originalAge, originalCoat, draft.aiAnalysis]);

  const [reviewedLowConfidence, setReviewedLowConfidence] = useState(false);

  const handleContinue = () => {
    const anyEdited = breedCorrected || ageGroupCorrected || coatColourCorrected;
    if (isLowConfidence && !reviewedLowConfidence && !anyEdited) {
      Alert.alert(
        'Verification Required',
        'AI detected low confidence or uncertainty (<65%) for one or more dog attributes. Please review the attributes or check the confirmation box below to proceed.',
        [
          { text: 'Review Attributes', style: 'cancel' },
          {
            text: 'Confirm As-Is',
            onPress: () => {
              setReviewedLowConfidence(true);
              commitAndProceed();
            },
          },
        ]
      );
      return;
    }
    commitAndProceed();
  };

  const commitAndProceed = () => {
    const effectiveBehavior = selectedBehaviors.join(', ');
    const resolvedBreedType =
      draft.dogDetails.breedType ||
      draft.confirmedAttributes?.breedType ||
      draft.aiAnalysis?.breed_type ||
      (breed.toLowerCase().includes('mixed breed')
        ? 'mixed_breed'
        : breed.toLowerCase().includes('uncertain') || breed.toLowerCase().includes('unknown')
        ? 'unknown'
        : 'purebred');
    const resolvedParentBreeds =
      resolvedBreedType === 'mixed_breed'
        ? (draft.dogDetails.parentBreeds || draft.confirmedAttributes?.parentBreeds || draft.aiAnalysis?.parent_breeds?.map((p) => p.breed) || [])
        : [];
    updateDraft({
      confirmedAttributes: {
        breed,
        breedType: resolvedBreedType,
        parentBreeds: resolvedParentBreeds,
        ageGroup: approximateAge,
        coatColour: effectiveCoat,
        markings: markings.trim() || undefined,
      },
      corrections: {
        breedCorrected,
        ageGroupCorrected,
        coatColourCorrected,
      },
      dogDetails: {
        nickname: nickname.trim(),
        breed,
        breedType: resolvedBreedType,
        parentBreeds: resolvedParentBreeds,
        approximateAge,
        gender,
        size,
        color: effectiveCoat,
        numberOfDogs,
        visibleInjury,
        vaccinationTagVisible,
        earTagId: earTagUnreadable ? undefined : earTagId.trim(),
        earTagStatus: earTagUnreadable
          ? 'present_unreadable'
          : vaccinationTagVisible
          ? 'found'
          : (isAiEarTagUncertain ? 'unable_to_determine' : 'not_found'),
        earTagUnreadable,
        earTagDogData: verifiedDogData,
        identitySimilarityScore: identityResult?.similarityScore,
        identityMatchStatus: identityResult?.decision,
        identityDecision: mismatchDecision || undefined,
        sterilizationStatus,
        behavior: effectiveBehavior,
        additionalNotes: markings.trim() || undefined,
      },
      description: description.trim(),
    });
    router.push('/report/type');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StepperHeader
        currentStep={3}
        title="Dog Attributes & Health"
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Ethical AI Disclaimer Banner (Midnight Navy / Subtle Cyan Border) */}
        <View style={styles.disclaimerCard}>
          <Ionicons name="shield-checkmark" size={15} color="#38BDF8" />
          <Text style={styles.disclaimerText}>{AI_DISCLAIMER_TEXT}</Text>
        </View>

        {/* 6. AI-Populated Attributes Insight Card */}
        {hasAiPredictions && (
          <View style={styles.aiInsightCard}>
            <View style={styles.aiInsightHeader}>
              <View style={styles.aiInsightHeaderLeft}>
                <View style={styles.aiSparkleIconBox}>
                  <Ionicons name="sparkles" size={13} color="#00D29E" />
                </View>
                <Text style={styles.aiInsightTitle}>Vision AI Screening Insights</Text>
              </View>
              <View style={styles.aiModelBadge}>
                <Text style={styles.aiModelBadgeText}>
                  {draft.aiAnalysis?.model_version ? `Model ${draft.aiAnalysis.model_version}` : 'Vision AI Engine'}
                </Text>
              </View>
            </View>

            {/* 3-Column Clean Telemetry Grid */}
            <View style={styles.aiInsightGrid}>
              {originalBreed && (
                <View style={styles.aiInsightCol}>
                  <Text style={styles.aiInsightColLabel}>ESTIMATED BREED</Text>
                  <Text style={styles.aiInsightColVal} numberOfLines={1}>
                    {originalBreed.label}
                  </Text>
                  <View style={styles.aiConfidenceRow}>
                    <Text style={styles.aiConfidenceText}>{formatConfidencePct(originalBreed.confidence)}%</Text>
                    <View style={styles.aiConfidenceBarBg}>
                      <View
                        style={[
                          styles.aiConfidenceBarFill,
                          { width: `${Math.min(100, Math.round(normalizeConfidenceToUnit(originalBreed.confidence) * 100))}%` },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              )}

              {originalAge && (
                <View style={[styles.aiInsightCol, styles.aiInsightColBorder]}>
                  <Text style={styles.aiInsightColLabel}>LIFE STAGE</Text>
                  <Text style={styles.aiInsightColVal} numberOfLines={1}>
                    {originalAge.label}
                  </Text>
                  <View style={styles.aiConfidenceRow}>
                    <Text style={styles.aiConfidenceText}>{formatConfidencePct(originalAge.confidence)}%</Text>
                    <View style={styles.aiConfidenceBarBg}>
                      <View
                        style={[
                          styles.aiConfidenceBarFill,
                          { width: `${Math.min(100, Math.round(normalizeConfidenceToUnit(originalAge.confidence) * 100))}%` },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              )}

              {originalCoat && (
                <View style={styles.aiInsightCol}>
                  <Text style={styles.aiInsightColLabel}>COAT PATTERN</Text>
                  <Text style={styles.aiInsightColVal} numberOfLines={1}>
                    {originalCoat.label}
                  </Text>
                  <View style={styles.aiConfidenceRow}>
                    <Text style={styles.aiConfidenceText}>{formatConfidencePct(originalCoat.confidence)}%</Text>
                    <View style={styles.aiConfidenceBarBg}>
                      <View
                        style={[
                          styles.aiConfidenceBarFill,
                          { width: `${Math.min(100, Math.round(normalizeConfidenceToUnit(originalCoat.confidence) * 100))}%` },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              )}
            </View>

            {isLowConfidence && (
              <View style={styles.lowConfidenceAlert}>
                <Ionicons name="warning-outline" size={14} color="#F59E0B" />
                <Text style={styles.lowConfidenceText}>
                  AI detected uncertain traits. Please verify attributes below.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* 2.A: DOG BREED / BREED TYPE (Searchable Dropdown + Quick Suggestions) */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="paw" size={15} color="#00D29E" />
              <Text style={styles.sectionTitle}>Dog Breed / Breed Type</Text>
            </View>
            {originalBreed && (
              <View style={[styles.microBadge, breedCorrected ? styles.microBadgeEdited : styles.microBadgeAi]}>
                <Text style={[styles.microBadgeText, breedCorrected ? styles.microBadgeTextEdited : styles.microBadgeTextAi]}>
                  {breedCorrected ? 'Edited' : `AI ${formatConfidencePct(originalBreed.confidence)}%`}
                </Text>
              </View>
            )}
          </View>

          {/* Searchable Dropdown Trigger Card */}
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setShowBreedModal(true)}
            activeOpacity={0.8}
          >
            <View style={styles.dropdownLeft}>
              <View style={styles.dropdownIconCircle}>
                <Ionicons name="search" size={15} color="#00D29E" />
              </View>
              <View style={styles.dropdownInfo}>
                <Text style={styles.dropdownSubLabel}>
                  {(draft.dogDetails.breedType || draft.aiAnalysis?.breed_type) === 'mixed_breed'
                    ? 'SELECTED BREED (MIXED BREED)'
                    : (draft.dogDetails.breedType || draft.aiAnalysis?.breed_type) === 'unknown'
                    ? 'SELECTED BREED (UNCERTAIN / UNKNOWN)'
                    : 'SELECTED PRIMARY BREED'}
                </Text>
                <Text style={styles.dropdownMainText} numberOfLines={1}>
                  {breed}
                </Text>
                {(draft.dogDetails.breedType === 'mixed_breed' && (draft.dogDetails.parentBreeds?.length || 0) > 0) ? (
                  <Text style={{ fontSize: 11, color: '#F59E0B', marginTop: 2 }} numberOfLines={1}>
                    Parents: {draft.dogDetails.parentBreeds!.join(' × ')}
                  </Text>
                ) : null}
              </View>
            </View>
            <View style={styles.dropdownRight}>
              <Text style={styles.dropdownActionText}>Change</Text>
              <Ionicons name="chevron-down" size={16} color="#94A8C0" />
            </View>
          </TouchableOpacity>

          {/* Horizontal Quick Suggestions */}
          <View style={styles.quickSuggestContainer}>
            <Text style={styles.quickSuggestTitle}>Quick Suggestions:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickSuggestScroll}>
              {quickBreedSuggestions.map((item) => {
                const isSelected = breed === item;
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.quickBreedPill, isSelected && styles.quickBreedPillActive]}
                    onPress={() => setBreed(item)}
                    activeOpacity={0.7}
                  >
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={12} color="#00D29E" style={{ marginRight: 4 }} />
                    ) : null}
                    <Text style={[styles.quickBreedPillText, isSelected && styles.quickBreedPillTextActive]}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                style={styles.browseAllPill}
                onPress={() => setShowBreedModal(true)}
              >
                <Text style={styles.browseAllPillText}>View All 88+ Breeds →</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>

        {/* 2.B: ESTIMATED AGE GROUP (Compact Segmented Control) */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="hourglass-outline" size={15} color="#00D29E" />
              <Text style={styles.sectionTitle}>Estimated Age Group</Text>
            </View>
            {originalAge && (
              <View style={[styles.microBadge, ageGroupCorrected ? styles.microBadgeEdited : styles.microBadgeAi]}>
                <Text style={[styles.microBadgeText, ageGroupCorrected ? styles.microBadgeTextEdited : styles.microBadgeTextAi]}>
                  {ageGroupCorrected ? 'Edited' : `AI ${formatConfidencePct(originalAge.confidence)}%`}
                </Text>
              </View>
            )}
          </View>

          {/* Segmented Control */}
          <View style={styles.segmentedContainer}>
            {AGE_OPTIONS.map((opt) => {
              const isSelected = approximateAge === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[styles.segmentItem, isSelected && styles.segmentItemActive]}
                  onPress={() => setApproximateAge(opt)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.segmentText, isSelected && styles.segmentTextActive]}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 2.C: COAT COLOUR & MARKINGS (Searchable Multi-Select + Markings Input) */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="color-palette-outline" size={15} color="#00D29E" />
              <Text style={styles.sectionTitle}>Coat Colour & Markings</Text>
            </View>
            {originalCoat && (
              <View style={[styles.microBadge, coatColourCorrected ? styles.microBadgeEdited : styles.microBadgeAi]}>
                <Text style={[styles.microBadgeText, coatColourCorrected ? styles.microBadgeTextEdited : styles.microBadgeTextAi]}>
                  {coatColourCorrected ? 'Edited' : `AI ${formatConfidencePct(originalCoat.confidence)}%`}
                </Text>
              </View>
            )}
          </View>

          {/* Selected Colors as Removable Tags */}
          <View style={styles.colorTagsRow}>
            {selectedColors.map((cName) => (
              <View key={cName} style={styles.colorTag}>
                <Text style={styles.colorTagText}>{cName}</Text>
                <TouchableOpacity
                  onPress={() => handleRemoveColorTag(cName)}
                  style={styles.colorTagRemoveBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={12} color="#94A8C0" />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity
              style={styles.addColorTagBtn}
              onPress={() => setShowColorModal(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={14} color="#00D29E" />
              <Text style={styles.addColorTagText}>Select Colours</Text>
            </TouchableOpacity>
          </View>

          {/* Specific Markings Input */}
          <View style={styles.compactInputRow}>
            <Ionicons name="brush-outline" size={15} color="#64748B" style={{ marginLeft: 10 }} />
            <TextInput
              style={styles.compactInputField}
              placeholder="Specific markings (e.g. white chest, black patches, docked tail)"
              placeholderTextColor="#64748B"
              value={markings}
              onChangeText={setMarkings}
            />
          </View>
        </View>

        {/* 2.D: DOG NICKNAME / SIGHTING TAG (Compact Input) */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="pricetag-outline" size={15} color="#00D29E" />
              <Text style={styles.sectionTitle}>Dog Nickname / Sighting Tag</Text>
              <Text style={styles.optionalTag}>(Optional)</Text>
            </View>
          </View>
          <View style={styles.compactInputRow}>
            <Ionicons name="paw-outline" size={15} color="#64748B" style={{ marginLeft: 10 }} />
            <TextInput
              style={styles.compactInputField}
              placeholder="e.g. Brownie, Shadow, or Area Stray #4"
              placeholderTextColor="#64748B"
              value={nickname}
              onChangeText={setNickname}
            />
          </View>
        </View>

        {/* 2.E & 2.F: GENDER & ESTIMATED SIZE (Compact Selectable Cards) */}
        <View style={styles.twoColumnGrid}>
          {/* Gender */}
          <View style={[styles.sectionCard, { flex: 1, marginBottom: 0 }]}>
            <View style={styles.sectionHeader}>
              <Text style={styles.compactSectionTitle}>Gender</Text>
            </View>
            <View style={styles.selectCardStack}>
              {(['male', 'female', 'unknown'] as DogGender[]).map((g) => {
                const isSelected = gender === g;
                const iconName = g === 'male' ? 'male' : g === 'female' ? 'female' : 'help-circle-outline';
                const iconColor = isSelected ? '#00D29E' : '#64748B';
                return (
                  <TouchableOpacity
                    key={g}
                    style={[styles.compactSelectCard, isSelected && styles.compactSelectCardActive]}
                    onPress={() => setGender(g)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name={iconName} size={15} color={iconColor} />
                    <Text style={[styles.compactSelectCardText, isSelected && styles.compactSelectCardTextActive]}>
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </Text>
                    {isSelected ? (
                      <Ionicons name="checkmark" size={13} color="#00D29E" style={{ marginLeft: 'auto' }} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Estimated Size */}
          <View style={[styles.sectionCard, { flex: 1, marginBottom: 0 }]}>
            <View style={styles.sectionHeader}>
              <Text style={styles.compactSectionTitle}>Estimated Size</Text>
            </View>
            <View style={styles.selectCardStack}>
              {(['small', 'medium', 'large'] as DogSize[]).map((s) => {
                const isSelected = size === s;
                const scale = s === 'small' ? '<10 kg' : s === 'medium' ? '10-25 kg' : '25+ kg';
                return (
                  <TouchableOpacity
                    key={s}
                    style={[styles.compactSelectCard, isSelected && styles.compactSelectCardActive]}
                    onPress={() => setSize(s)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="paw-outline" size={15} color={isSelected ? '#00D29E' : '#64748B'} />
                    <View style={{ flex: 1, marginLeft: 6 }}>
                      <Text style={[styles.compactSelectCardText, isSelected && styles.compactSelectCardTextActive]}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </Text>
                      <Text style={styles.compactScaleSub}>{scale}</Text>
                    </View>
                    {isSelected ? (
                      <Ionicons name="checkmark" size={13} color="#00D29E" />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* 2.G: NUMBER OF DOGS (Compact Stepper) */}
        <View style={styles.sectionCard}>
          <View style={styles.stepperContainer}>
            <View style={styles.stepperInfo}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="people-outline" size={15} color="#00D29E" />
                <Text style={styles.sectionTitle}>Number of Dogs</Text>
              </View>
              <Text style={styles.stepperSub}>Select pack count observed</Text>
            </View>
            <View style={styles.stepperControls}>
              <TouchableOpacity
                style={[styles.stepperBtn, numberOfDogs <= 1 && styles.stepperBtnDisabled]}
                onPress={() => setNumberOfDogs(Math.max(1, numberOfDogs - 1))}
                disabled={numberOfDogs <= 1}
              >
                <Ionicons name="remove" size={16} color={numberOfDogs <= 1 ? '#475569' : '#FFFFFF'} />
              </TouchableOpacity>
              <View style={styles.stepperValueBox}>
                <Text style={styles.stepperValueNumber}>{numberOfDogs}</Text>
                <Text style={styles.stepperValueLabel}>{numberOfDogs === 1 ? 'dog' : 'dogs'}</Text>
              </View>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setNumberOfDogs(numberOfDogs + 1)}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 3. PHYSICAL & HEALTH OBSERVATIONS (Special Redesign - Compact Icon Cards) */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="medkit-outline" size={15} color="#00D29E" />
              <Text style={styles.sectionTitle}>Physical & Health Observations</Text>
            </View>
            <Text style={styles.multiSelectNote}>Multi-select</Text>
          </View>

          <View style={styles.healthCardsCol}>
            {/* 1. Injury / Trauma */}
            <TouchableOpacity
              style={[styles.healthCard, visibleInjury && styles.healthCardInjuryActive]}
              onPress={() => setVisibleInjury(!visibleInjury)}
              activeOpacity={0.85}
            >
              <View style={[styles.healthCardIconBox, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
                <Ionicons name="bandage-outline" size={20} color="#FF6B6B" />
              </View>
              <View style={styles.healthCardContent}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={[styles.healthCardTitle, visibleInjury && { color: '#FF8787' }]}>
                    🩹 INJURY / TRAUMA
                  </Text>
                  <View style={[styles.healthCheckbox, visibleInjury && styles.healthCheckboxInjuryActive]}>
                    {visibleInjury ? <Ionicons name="checkmark" size={12} color="#FFFFFF" /> : null}
                  </View>
                </View>
                <Text style={styles.healthCardDesc}>
                  Wound, limping, bleeding, burn or open sore.
                </Text>
              </View>
            </TouchableOpacity>

            {/* 2. Vaccination Collar or Ear Tag Visible */}
            <TouchableOpacity
              style={[styles.healthCard, vaccinationTagVisible && styles.healthCardActive]}
              onPress={() => setVaccinationTagVisible(!vaccinationTagVisible)}
              activeOpacity={0.85}
            >
              <View style={[styles.healthCardIconBox, { backgroundColor: 'rgba(0, 210, 158, 0.15)' }]}>
                <Ionicons name="pricetag-outline" size={20} color="#00D29E" />
              </View>
              <View style={styles.healthCardContent}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                  <Text style={[styles.healthCardTitle, vaccinationTagVisible && styles.healthCardTitleActive]}>
                    💉 VACCINATION / TAG
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {isAiEarTagFound ? (
                      <View style={styles.aiTagFoundPill}>
                        <Ionicons name="pricetag" size={10} color="#00D29E" />
                        <Text style={styles.aiTagFoundPillText}>AI FOUND</Text>
                      </View>
                    ) : aiEarTagStatus === 'not_found' ? (
                      <View style={styles.aiTagNotFoundPill}>
                        <Text style={styles.aiTagNotFoundPillText}>AI NO TAG</Text>
                      </View>
                    ) : isAiEarTagUncertain ? (
                      <View style={styles.aiTagUncertainPill}>
                        <Text style={styles.aiTagUncertainPillText}>AI UNCERTAIN</Text>
                      </View>
                    ) : null}
                    <View style={[styles.healthCheckbox, vaccinationTagVisible && styles.healthCheckboxActive]}>
                      {vaccinationTagVisible ? <Ionicons name="checkmark" size={12} color="#08131F" /> : null}
                    </View>
                  </View>
                </View>
                <Text style={styles.healthCardDesc}>
                  Vaccination collar or visible municipal identification tag.
                </Text>
              </View>
            </TouchableOpacity>

            {/* Case C: Uncertain Message Banner */}
            {isAiEarTagUncertain && !vaccinationTagVisible ? (
              <View style={styles.earTagUncertainNotice}>
                <Ionicons name="help-circle-outline" size={15} color="#F59E0B" />
                <Text style={styles.earTagUncertainNoticeText}>
                  Unable to clearly detect the ear tag. Please confirm manually.
                </Text>
              </View>
            ) : null}

            {/* Expanded Ear Tag Verification & AI Identity Matching Section */}
            {vaccinationTagVisible ? (
              <View style={styles.earTagExpandedCard}>
                <View style={styles.earTagExpandedHeader}>
                  <Ionicons name="shield-checkmark" size={15} color="#38BDF8" />
                  <Text style={styles.earTagExpandedTitle}>Ear Tag Verification & Passport Matching</Text>
                </View>

                {/* Tag ID input row */}
                <View style={styles.tagInputRow}>
                  <View style={styles.tagInputWrapper}>
                    <Ionicons name="pricetag-outline" size={15} color="#64748B" style={{ marginLeft: 10 }} />
                    <TextInput
                      style={styles.tagInput}
                      placeholder="Enter Ear Tag ID (e.g. SP-1047 or SP1025)"
                      placeholderTextColor="#64748B"
                      value={earTagId}
                      onChangeText={setEarTagId}
                      autoCapitalize="characters"
                      editable={!earTagUnreadable}
                    />
                  </View>
                  <TouchableOpacity
                    style={[styles.tagVerifyBtn, (!earTagId.trim() || earTagUnreadable) && styles.tagVerifyBtnDisabled]}
                    onPress={() => handleVerifyEarTagId()}
                    disabled={!earTagId.trim() || verifyingTag || earTagUnreadable}
                  >
                    {verifyingTag ? (
                      <ActivityIndicator size="small" color="#08131F" />
                    ) : (
                      <Text style={styles.tagVerifyBtnText}>Verify ID</Text>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Upload QR Button */}
                <TouchableOpacity
                  style={[styles.qrUploadBtn, earTagUnreadable && { opacity: 0.5 }]}
                  onPress={handleUploadTagQR}
                  disabled={earTagUnreadable}
                >
                  <Ionicons name="qr-code-outline" size={16} color="#38BDF8" />
                  <Text style={styles.qrUploadBtnText}>Upload Ear Tag QR Code</Text>
                </TouchableOpacity>

                {/* Unreadable Checkbox */}
                <TouchableOpacity
                  style={styles.unreadableRow}
                  onPress={() => setEarTagUnreadable(!earTagUnreadable)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={earTagUnreadable ? 'checkbox' : 'square-outline'}
                    size={17}
                    color={earTagUnreadable ? '#F59E0B' : '#64748B'}
                  />
                  <Text style={[styles.unreadableText, earTagUnreadable && { color: '#FCD34D' }]}>
                    Ear tag is present, but QR code / ID number is not clearly visible.
                  </Text>
                </TouchableOpacity>

                {/* Feedback status */}
                {tagVerifyMessage ? (
                  <View style={styles.tagMessageBanner}>
                    <Text style={styles.tagMessageBannerText}>{tagVerifyMessage}</Text>
                  </View>
                ) : null}

                {/* Loading identity comparison */}
                {comparingIdentity ? (
                  <View style={styles.comparingLoadingCard}>
                    <ActivityIndicator size="small" color="#38BDF8" />
                    <Text style={styles.comparingLoadingText}>
                      Comparing reported photo with registered ear tag passport...
                    </Text>
                  </View>
                ) : null}

                {/* AI Dog Image and Ear Tag ID Identity Matching Card */}
                {identityResult && verifiedDogData ? (
                  <View style={styles.identityCard}>
                    <View style={styles.identityHeader}>
                      <Ionicons
                        name="finger-print"
                        size={17}
                        color={identityResult.isPotentialMatch ? '#00D29E' : '#FF6B6B'}
                      />
                      <Text style={styles.identityTitle}>Canine Identity Verification</Text>
                      <View
                        style={[
                          styles.matchBadge,
                          identityResult.isPotentialMatch ? styles.matchBadgeSuccess : styles.matchBadgeMismatch,
                        ]}
                      >
                        <Ionicons
                          name={identityResult.isPotentialMatch ? 'checkmark-circle' : 'alert-circle'}
                          size={11}
                          color={identityResult.isPotentialMatch ? '#00D29E' : '#FF6B6B'}
                        />
                        <Text
                          style={[
                            styles.matchBadgeText,
                            identityResult.isPotentialMatch
                              ? styles.matchBadgeTextSuccess
                              : styles.matchBadgeTextMismatch,
                          ]}
                        >
                          {identityResult.isPotentialMatch ? 'Potential Match' : 'Different Dogs Detected'}
                        </Text>
                      </View>
                    </View>

                    {/* Side-by-Side Photo Comparison */}
                    <View style={styles.comparePhotosRow}>
                      <View style={styles.comparePhotoCol}>
                        <Text style={styles.comparePhotoLabel}>Current Reported Dog</Text>
                        {draft.photoUri ? (
                          <Image source={{ uri: draft.photoUri }} style={styles.compareImage} resizeMode="cover" />
                        ) : (
                          <View style={[styles.compareImage, styles.comparePlaceholder]}>
                            <Ionicons name="paw" size={20} color="#64748B" />
                          </View>
                        )}
                        <Text style={styles.compareBreedTag} numberOfLines={1}>
                          {breed}
                        </Text>
                      </View>

                      <View style={styles.similarityDivider}>
                        <Text
                          style={[
                            styles.similarityScoreNumber,
                            identityResult.isPotentialMatch ? { color: '#00D29E' } : { color: '#FF6B6B' },
                          ]}
                        >
                          {identityResult.similarityScore}%
                        </Text>
                        <Text style={styles.similarityScoreLabel}>IMAGE SIMILARITY</Text>
                        <Text style={styles.thresholdLabel}>Threshold: {identityResult.threshold}%</Text>
                      </View>

                      <View style={styles.comparePhotoCol}>
                        <Text style={styles.comparePhotoLabel}>Registered ({verifiedDogData.name})</Text>
                        {verifiedDogData.photoUrl ? (
                          <Image source={{ uri: verifiedDogData.photoUrl }} style={styles.compareImage} resizeMode="cover" />
                        ) : (
                          <View style={[styles.compareImage, styles.comparePlaceholder]}>
                            <Ionicons name="image" size={20} color="#64748B" />
                          </View>
                        )}
                        <Text style={styles.compareBreedTag} numberOfLines={1}>
                          {verifiedDogData.breed}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.identitySummaryText}>{identityResult.summary}</Text>

                    {identityResult.isPotentialMatch ? (
                      <View style={styles.potentialMatchNotice}>
                        <Ionicons name="checkmark-done" size={15} color="#00D29E" />
                        <Text style={styles.potentialMatchNoticeText}>
                          Image similarity is 70% or above. The dog details have been automatically pre-filled from the registered SafePaws record.
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.mismatchPromptBox}>
                        <Text style={styles.mismatchPromptTitle}>Different Dogs Detected!</Text>
                        <Text style={styles.mismatchPromptText}>
                          The dog you are reporting and the dog associated with the Ear Tag ID you entered appear to be different dogs.
                          How would you like to proceed?
                        </Text>

                        <View style={styles.mismatchButtonsCol}>
                          <TouchableOpacity
                            style={[
                              styles.mismatchOptionBtn,
                              styles.mismatchOptionBtnRegistered,
                              mismatchDecision === 'use_registered' && styles.mismatchOptionBtnActive,
                            ]}
                            onPress={handleChooseRegisteredDog}
                            activeOpacity={0.85}
                          >
                            <Ionicons name="pricetag" size={16} color="#38BDF8" />
                            <View style={{ flex: 1, marginLeft: 8 }}>
                              <Text style={styles.mismatchBtnTitle}>Use Ear Tag ID Dog Details</Text>
                              <Text style={styles.mismatchBtnSub}>
                                Populate report with registered {verifiedDogData.name} ({verifiedDogData.breed})
                              </Text>
                            </View>
                            {mismatchDecision === 'use_registered' ? (
                              <Ionicons name="checkmark-circle" size={16} color="#38BDF8" />
                            ) : null}
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.mismatchOptionBtn,
                              styles.mismatchOptionBtnReported,
                              mismatchDecision === 'use_reported' && styles.mismatchOptionBtnActive,
                            ]}
                            onPress={handleChooseReportedDog}
                            activeOpacity={0.85}
                          >
                            <Ionicons name="paw" size={16} color="#00D29E" />
                            <View style={{ flex: 1, marginLeft: 8 }}>
                              <Text style={styles.mismatchBtnTitle}>Use Reported Dog Details</Text>
                              <Text style={styles.mismatchBtnSub}>
                                Mark ear tag as unreadable and report this dog as distinct
                              </Text>
                            </View>
                            {mismatchDecision === 'use_reported' ? (
                              <Ionicons name="checkmark-circle" size={16} color="#00D29E" />
                            ) : null}
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                ) : verifiedDogData ? (
                  <View style={styles.verifiedDogCard}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <Ionicons name="shield-checkmark" size={16} color="#00D29E" />
                      <Text style={styles.verifiedDogTitle}>Registered Canine Passport: {verifiedDogData.name}</Text>
                    </View>
                    <Text style={styles.verifiedDogDetail}>
                      • Registered Breed: <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{verifiedDogData.breed}</Text>
                    </Text>
                    <Text style={styles.verifiedDogDetail}>
                      • Rabies Status: <Text style={{ color: '#00D29E' }}>{verifiedDogData.vaccinationStatus}</Text>
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* 3. Ear Notched (ABC Sterilized) */}
            <TouchableOpacity
              style={[styles.healthCard, sterilizationStatus && styles.healthCardActive]}
              onPress={() => setSterilizationStatus(!sterilizationStatus)}
              activeOpacity={0.85}
            >
              <View style={[styles.healthCardIconBox, { backgroundColor: 'rgba(56, 189, 248, 0.15)' }]}>
                <Ionicons name="cut-outline" size={20} color="#38BDF8" />
              </View>
              <View style={styles.healthCardContent}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={[styles.healthCardTitle, sterilizationStatus && styles.healthCardTitleActive]}>
                    ✂️ EAR NOTCHED
                  </Text>
                  <View style={[styles.healthCheckbox, sterilizationStatus && styles.healthCheckboxActive]}>
                    {sterilizationStatus ? <Ionicons name="checkmark" size={12} color="#08131F" /> : null}
                  </View>
                </View>
                <Text style={styles.healthCardDesc}>
                  V-notch on ear indicating municipal Animal Birth Control (ABC) neutering.
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* 4. OBSERVED BEHAVIOR (Compact Icon-Based Selection Grid) */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="heart-circle-outline" size={15} color="#00D29E" />
              <Text style={styles.sectionTitle}>Observed Behavior</Text>
            </View>
            <Text style={styles.multiSelectNote}>Multi-select</Text>
          </View>
          <View style={styles.behaviorGrid}>
            {BEHAVIOR_OPTIONS.map((b) => {
              const isSelected = selectedBehaviors.includes(b.id);
              return (
                <TouchableOpacity
                  key={b.id}
                  style={[styles.behaviorCard, isSelected && styles.behaviorCardActive]}
                  onPress={() => handleToggleBehavior(b.id)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={b.icon}
                    size={16}
                    color={isSelected ? '#00D29E' : '#64748B'}
                  />
                  <Text style={[styles.behaviorCardText, isSelected && styles.behaviorCardTextActive]}>
                    {b.label}
                  </Text>
                  {isSelected ? (
                    <Ionicons name="checkmark-circle" size={12} color="#00D29E" style={{ marginLeft: 'auto' }} />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 5. DESCRIPTION / ADDITIONAL CONTEXT (Expandable Clean Textarea) */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="document-text-outline" size={15} color="#00D29E" />
              <Text style={styles.sectionTitle}>Description / Additional Context</Text>
            </View>
          </View>
          <View style={styles.descriptionWrapper}>
            <TextInput
              style={styles.descriptionInput}
              placeholder="Provide any details that will help rescue squads, municipal teams, or clinics identify and handle the dog safely..."
              placeholderTextColor="#64748B"
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Low confidence confirmation checkbox */}
        {isLowConfidence && (
          <TouchableOpacity
            style={[styles.confirmReviewRow, reviewedLowConfidence && styles.confirmReviewRowActive]}
            onPress={() => setReviewedLowConfidence(!reviewedLowConfidence)}
          >
            <Ionicons
              name={reviewedLowConfidence ? 'checkbox' : 'square-outline'}
              size={20}
              color={reviewedLowConfidence ? '#00D29E' : '#64748B'}
            />
            <Text style={styles.confirmReviewText}>
              I have inspected and verified the predicted dog attributes above
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* 8. Sticky Bottom Floating CTA */}
      <View style={styles.stickyFooter}>
        <Button
          title="Continue to Report Type →"
          onPress={handleContinue}
          size="large"
        />
      </View>

      {/* =========================================================================
          MODAL: SEARCHABLE WORLD BREED SELECTOR (Section 2.A)
          ========================================================================= */}
      <Modal
        visible={showBreedModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBreedModal(false)}
      >
        <SafeAreaView style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalContainer}
          >
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={styles.dropdownIconCircle}>
                  <Ionicons name="paw" size={16} color="#00D29E" />
                </View>
                <Text style={styles.modalTitle}>Select Dog Breed</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowBreedModal(false)}
                style={styles.modalCloseBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.modalSearchRow}>
              <Ionicons name="search" size={16} color="#64748B" />
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Search breeds (e.g. Pariah, Labrador, Mudhol...)"
                placeholderTextColor="#64748B"
                value={breedSearch}
                onChangeText={setBreedSearch}
                autoFocus={false}
              />
              {breedSearch ? (
                <TouchableOpacity onPress={() => setBreedSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#64748B" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Category Filter Pills */}
            <View style={styles.modalCategoryRow}>
              {['All', 'Indigenous', 'Popular', 'Hounds', 'Terriers'].map((cat) => {
                const active = selectedBreedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.modalCatPill, active && styles.modalCatPillActive]}
                    onPress={() => setSelectedBreedCategory(cat)}
                  >
                    <Text style={[styles.modalCatPillText, active && styles.modalCatPillTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Breeds List */}
            <ScrollView style={styles.modalBreedList} showsVerticalScrollIndicator={true}>
              {filteredModalBreeds.map((item) => {
                const isSelected = breed.toLowerCase() === item.toLowerCase();
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.modalBreedRow, isSelected && styles.modalBreedRowActive]}
                    onPress={() => {
                      setBreed(item);
                      setShowBreedModal(false);
                      setBreedSearch('');
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.modalBreedName, isSelected && styles.modalBreedNameActive]}>
                        {item}
                      </Text>
                      {item.includes('Pariah') || item.includes('Indie') ? (
                        <Text style={styles.modalBreedSub}>Indigenous Community Canine</Text>
                      ) : null}
                    </View>
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={18} color="#00D29E" />
                    ) : (
                      <Ionicons name="chevron-forward" size={14} color="#334155" />
                    )}
                  </TouchableOpacity>
                );
              })}
              {filteredModalBreeds.length === 0 && (
                <View style={styles.emptyStateBox}>
                  <Ionicons name="help-buoy-outline" size={28} color="#64748B" />
                  <Text style={styles.emptyStateTitle}>Breed not listed?</Text>
                  <TouchableOpacity
                    style={styles.customBreedBtn}
                    onPress={() => {
                      if (breedSearch.trim()) {
                        setBreed(breedSearch.trim());
                      }
                      setShowBreedModal(false);
                      setBreedSearch('');
                    }}
                  >
                    <Text style={styles.customBreedBtnText}>
                      Use "{breedSearch.trim() || 'Custom Breed'}"
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* =========================================================================
          MODAL: SEARCHABLE COAT COLOR SELECTOR (Section 2.C)
          ========================================================================= */}
      <Modal
        visible={showColorModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowColorModal(false)}
      >
        <SafeAreaView style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalContainer}
          >
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={styles.dropdownIconCircle}>
                  <Ionicons name="color-palette" size={16} color="#00D29E" />
                </View>
                <Text style={styles.modalTitle}>Select Coat Colours</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowColorModal(false)}
                style={styles.modalCloseBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.modalSearchRow}>
              <Ionicons name="search" size={16} color="#64748B" />
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Search colors (e.g. Black, Tan, White...)"
                placeholderTextColor="#64748B"
                value={colorSearch}
                onChangeText={setColorSearch}
              />
              {colorSearch ? (
                <TouchableOpacity onPress={() => setColorSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#64748B" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Color Swatch Rows */}
            <ScrollView style={styles.modalBreedList}>
              {filteredColorOptions.map((c) => {
                const isSelected = selectedColors.includes(c.label);
                return (
                  <TouchableOpacity
                    key={c.label}
                    style={[styles.modalColorRow, isSelected && styles.modalColorRowActive]}
                    onPress={() => handleToggleColor(c.label)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.colorSwatchDot, { backgroundColor: c.dotColor }]} />
                    <Text style={[styles.modalColorLabel, isSelected && styles.modalColorLabelActive]}>
                      {c.label}
                    </Text>
                    <View style={[styles.colorCheckbox, isSelected && styles.colorCheckboxActive]}>
                      {isSelected ? <Ionicons name="checkmark" size={12} color="#08131F" /> : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Done Button */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalDoneBtn}
                onPress={() => setShowColorModal(false)}
              >
                <Text style={styles.modalDoneBtnText}>
                  Done ({selectedColors.length} Selected)
                </Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08131F',
  },
  content: {
    padding: 16,
    paddingBottom: 110, // Avoid bottom button covering last element
  },

  // Disclaimer
  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 11,
    color: '#94A8C0',
    lineHeight: 15,
  },

  // AI Insight Card
  aiInsightCard: {
    backgroundColor: 'rgba(15, 34, 54, 0.85)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.25)',
    padding: 12,
    marginBottom: 14,
  },
  aiInsightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  aiInsightHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiSparkleIconBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiInsightTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  aiModelBadge: {
    backgroundColor: 'rgba(8, 19, 31, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  aiModelBadgeText: {
    fontSize: 10,
    color: '#94A8C0',
    fontWeight: '600',
  },
  aiInsightGrid: {
    flexDirection: 'row',
    backgroundColor: 'rgba(8, 19, 31, 0.6)',
    borderRadius: 10,
    padding: 8,
  },
  aiInsightCol: {
    flex: 1,
    paddingHorizontal: 4,
  },
  aiInsightColBorder: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  aiInsightColLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  aiInsightColVal: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  aiConfidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  aiConfidenceText: {
    fontSize: 9,
    color: '#00D29E',
    fontWeight: '700',
  },
  aiConfidenceBarBg: {
    flex: 1,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  aiConfidenceBarFill: {
    height: '100%',
    backgroundColor: '#00D29E',
  },
  lowConfidenceAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    padding: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  lowConfidenceText: {
    fontSize: 10,
    color: '#FCD34D',
    flex: 1,
  },

  // General Section Card
  sectionCard: {
    backgroundColor: 'rgba(15, 34, 54, 0.7)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    padding: 12,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  compactSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  optionalTag: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  multiSelectNote: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  microBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  microBadgeAi: {
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
  },
  microBadgeEdited: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  microBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  microBadgeTextAi: {
    color: '#00D29E',
  },
  microBadgeTextEdited: {
    color: '#F59E0B',
  },

  // Dropdown Trigger (Breed)
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0B1A2C',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.25)',
    padding: 10,
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dropdownIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownInfo: {
    flex: 1,
  },
  dropdownSubLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  dropdownMainText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 1,
  },
  dropdownRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dropdownActionText: {
    fontSize: 12,
    color: '#38BDF8',
    fontWeight: '600',
  },

  // Quick Suggestions
  quickSuggestContainer: {
    marginTop: 10,
  },
  quickSuggestTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 6,
  },
  quickSuggestScroll: {
    gap: 6,
  },
  quickBreedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B1A2C',
    borderWidth: 1,
    borderColor: '#1E3A5F',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  quickBreedPillActive: {
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    borderColor: '#00D29E',
  },
  quickBreedPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A8C0',
  },
  quickBreedPillTextActive: {
    color: '#00D29E',
    fontWeight: '800',
  },
  browseAllPill: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  browseAllPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38BDF8',
  },

  // Segmented Control (Age)
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: '#0B1A2C',
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: '#1E3A5F',
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  segmentItemActive: {
    backgroundColor: '#00D29E',
  },
  segmentText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A8C0',
  },
  segmentTextActive: {
    color: '#08131F',
    fontWeight: '800',
  },

  // Color Tags Row
  colorTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  colorTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
    borderRadius: 16,
    paddingVertical: 4,
    paddingLeft: 10,
    paddingRight: 6,
    gap: 4,
  },
  colorTagText: {
    fontSize: 11,
    color: '#00D29E',
    fontWeight: '700',
  },
  colorTagRemoveBtn: {
    padding: 2,
  },
  addColorTagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B1A2C',
    borderWidth: 1,
    borderColor: '#1E3A5F',
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 10,
    gap: 4,
  },
  addColorTagText: {
    fontSize: 11,
    color: '#94A8C0',
    fontWeight: '700',
  },
  compactInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B1A2C',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    height: 44,
  },
  compactInputField: {
    flex: 1,
    fontSize: 12,
    color: '#FFFFFF',
    paddingHorizontal: 8,
    height: '100%',
  },

  // 2-Column Grid for Gender & Size
  twoColumnGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  selectCardStack: {
    gap: 6,
  },
  compactSelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B1A2C',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  compactSelectCardActive: {
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    borderColor: '#00D29E',
  },
  compactSelectCardText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A8C0',
    marginLeft: 6,
  },
  compactSelectCardTextActive: {
    color: '#00D29E',
    fontWeight: '800',
  },
  compactScaleSub: {
    fontSize: 8,
    color: '#64748B',
  },

  // Stepper (Number of Dogs)
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperInfo: {
    flex: 1,
  },
  stepperSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B1A2C',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    padding: 3,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#162C44',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperBtnDisabled: {
    backgroundColor: '#0B1A2C',
    opacity: 0.5,
  },
  stepperValueBox: {
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  stepperValueNumber: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  stepperValueLabel: {
    fontSize: 8,
    color: '#64748B',
    fontWeight: '700',
  },

  // Health Cards
  healthCardsCol: {
    gap: 8,
  },
  healthCard: {
    flexDirection: 'row',
    backgroundColor: '#0B1A2C',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    padding: 10,
    alignItems: 'center',
  },
  healthCardActive: {
    backgroundColor: 'rgba(0, 210, 158, 0.1)',
    borderColor: '#00D29E',
  },
  healthCardInjuryActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#EF4444',
  },
  healthCardIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  healthCardContent: {
    flex: 1,
  },
  healthCardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  healthCardTitleActive: {
    color: '#00D29E',
  },
  healthCardDesc: {
    fontSize: 10,
    color: '#94A8C0',
    marginTop: 2,
    lineHeight: 14,
  },
  healthCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#64748B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  healthCheckboxActive: {
    backgroundColor: '#00D29E',
    borderColor: '#00D29E',
  },
  healthCheckboxInjuryActive: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  aiTagFoundPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0, 210, 158, 0.16)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  aiTagFoundPillText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#00D29E',
  },
  aiTagNotFoundPill: {
    backgroundColor: 'rgba(148, 168, 192, 0.14)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  aiTagNotFoundPillText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#94A8C0',
  },
  aiTagUncertainPill: {
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  aiTagUncertainPillText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#F59E0B',
  },
  earTagUncertainNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    padding: 8,
    borderRadius: 8,
  },
  earTagUncertainNoticeText: {
    fontSize: 11,
    color: '#FCD34D',
    flex: 1,
  },

  // Ear Tag Expanded Card
  earTagExpandedCard: {
    backgroundColor: 'rgba(8, 19, 31, 0.85)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    padding: 10,
    marginTop: 4,
  },
  earTagExpandedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  earTagExpandedTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#38BDF8',
  },
  tagInputRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  tagInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F2236',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    height: 40,
  },
  tagInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12,
    paddingHorizontal: 8,
    height: '100%',
  },
  tagVerifyBtn: {
    backgroundColor: '#00D29E',
    borderRadius: 8,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagVerifyBtnDisabled: {
    backgroundColor: '#1E3A5F',
    opacity: 0.6,
  },
  tagVerifyBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#08131F',
  },
  qrUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    borderRadius: 8,
    paddingVertical: 8,
    marginBottom: 8,
  },
  qrUploadBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38BDF8',
  },
  unreadableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  unreadableText: {
    fontSize: 11,
    color: '#94A8C0',
    flex: 1,
  },
  tagMessageBanner: {
    backgroundColor: 'rgba(15, 34, 54, 0.8)',
    padding: 8,
    borderRadius: 6,
    marginTop: 6,
  },
  tagMessageBannerText: {
    fontSize: 11,
    color: '#E2E8F0',
  },

  // Canine Identity Card
  comparingLoadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  comparingLoadingText: {
    fontSize: 11,
    color: '#38BDF8',
    flex: 1,
  },
  identityCard: {
    backgroundColor: 'rgba(8, 19, 31, 0.95)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    padding: 10,
    marginTop: 8,
  },
  identityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  identityTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    flex: 1,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  matchBadgeSuccess: {
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    borderColor: '#00D29E',
  },
  matchBadgeMismatch: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#EF4444',
  },
  matchBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  matchBadgeTextSuccess: {
    color: '#00D29E',
  },
  matchBadgeTextMismatch: {
    color: '#FF6B6B',
  },
  comparePhotosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15, 34, 54, 0.6)',
    borderRadius: 8,
    padding: 8,
    marginVertical: 6,
  },
  comparePhotoCol: {
    flex: 1,
    alignItems: 'center',
  },
  comparePhotoLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A8C0',
    marginBottom: 4,
    textAlign: 'center',
  },
  compareImage: {
    width: 64,
    height: 64,
    borderRadius: 8,
  },
  comparePlaceholder: {
    backgroundColor: '#0F2236',
    justifyContent: 'center',
    alignItems: 'center',
  },
  compareBreedTag: {
    fontSize: 9,
    color: '#CBD5E1',
    marginTop: 4,
    fontWeight: '600',
    textAlign: 'center',
  },
  similarityDivider: {
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  similarityScoreNumber: {
    fontSize: 18,
    fontWeight: '900',
  },
  similarityScoreLabel: {
    fontSize: 7,
    color: '#94A8C0',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  thresholdLabel: {
    fontSize: 7,
    color: '#64748B',
  },
  identitySummaryText: {
    fontSize: 10,
    color: '#94A8C0',
    lineHeight: 14,
    marginVertical: 4,
  },
  potentialMatchNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    padding: 6,
    borderRadius: 6,
    marginTop: 4,
  },
  potentialMatchNoticeText: {
    fontSize: 10,
    color: '#34D399',
    flex: 1,
  },
  mismatchPromptBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 8,
    padding: 8,
    marginTop: 6,
  },
  mismatchPromptTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FF8787',
    marginBottom: 2,
  },
  mismatchPromptText: {
    fontSize: 10,
    color: '#E2E8F0',
    lineHeight: 14,
    marginBottom: 8,
  },
  mismatchButtonsCol: {
    gap: 6,
  },
  mismatchOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
  },
  mismatchOptionBtnRegistered: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  mismatchOptionBtnReported: {
    backgroundColor: 'rgba(0, 210, 158, 0.1)',
    borderColor: 'rgba(0, 210, 158, 0.3)',
  },
  mismatchOptionBtnActive: {
    borderWidth: 2,
  },
  mismatchBtnTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  mismatchBtnSub: {
    fontSize: 9,
    color: '#94A8C0',
    marginTop: 1,
  },
  verifiedDogCard: {
    backgroundColor: 'rgba(15, 34, 54, 0.8)',
    borderRadius: 8,
    padding: 8,
    marginTop: 6,
  },
  verifiedDogTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  verifiedDogDetail: {
    fontSize: 10,
    color: '#94A8C0',
    marginTop: 2,
  },

  // 4. Observed Behavior Grid
  behaviorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  behaviorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0B1A2C',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    paddingVertical: 7,
    paddingHorizontal: 10,
    minWidth: '48%',
    flexGrow: 1,
  },
  behaviorCardActive: {
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    borderColor: '#00D29E',
  },
  behaviorCardText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A8C0',
  },
  behaviorCardTextActive: {
    color: '#00D29E',
    fontWeight: '800',
  },

  // 5. Description Area
  descriptionWrapper: {
    backgroundColor: '#0B1A2C',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    padding: 8,
    minHeight: 80,
  },
  descriptionInput: {
    fontSize: 12,
    color: '#FFFFFF',
    lineHeight: 16,
    minHeight: 64,
  },

  // Low confidence review row
  confirmReviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    borderRadius: 10,
    padding: 10,
    marginTop: 6,
  },
  confirmReviewRowActive: {
    borderColor: '#00D29E',
    backgroundColor: 'rgba(0, 210, 158, 0.08)',
  },
  confirmReviewText: {
    fontSize: 11,
    color: '#E2E8F0',
    flex: 1,
    lineHeight: 15,
  },

  // Sticky Floating Footer
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(8, 19, 31, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  // Modals (Searchable Breeds & Colors)
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#0F2236',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    height: '80%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B1A2C',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    paddingHorizontal: 10,
    height: 42,
    marginBottom: 10,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#FFFFFF',
    marginLeft: 8,
  },
  modalCategoryRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  modalCatPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#0B1A2C',
    borderWidth: 1,
    borderColor: '#1E3A5F',
  },
  modalCatPillActive: {
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    borderColor: '#00D29E',
  },
  modalCatPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A8C0',
  },
  modalCatPillTextActive: {
    color: '#00D29E',
    fontWeight: '800',
  },
  modalBreedList: {
    flex: 1,
  },
  modalBreedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 8,
  },
  modalBreedRowActive: {
    backgroundColor: 'rgba(0, 210, 158, 0.08)',
  },
  modalBreedName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBreedNameActive: {
    color: '#00D29E',
  },
  modalBreedSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  emptyStateBox: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyStateTitle: {
    fontSize: 13,
    color: '#94A8C0',
    marginVertical: 8,
  },
  customBreedBtn: {
    backgroundColor: '#00D29E',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  customBreedBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08131F',
  },
  modalColorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  modalColorRowActive: {
    backgroundColor: 'rgba(0, 210, 158, 0.08)',
  },
  colorSwatchDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#334155',
    marginRight: 10,
  },
  modalColorLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  modalColorLabelActive: {
    color: '#00D29E',
    fontWeight: '800',
  },
  colorCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#64748B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorCheckboxActive: {
    backgroundColor: '#00D29E',
    borderColor: '#00D29E',
  },
  modalFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  modalDoneBtn: {
    backgroundColor: '#00D29E',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalDoneBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#08131F',
  },
});
