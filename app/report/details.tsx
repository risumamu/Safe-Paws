import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { DogGender, DogSize } from '../../src/types';
import { AI_DISCLAIMER_TEXT } from '../../src/services/ai/aiTypes';
import { ALL_WORLD_BREEDS } from '../../src/data/breeds';

const POPULAR_BREED_SHORTLIST = [
  'Indian Pariah Dog / Indie',
  'Dalmatian',
  'Golden Retriever',
  'Labrador Retriever',
  'German Shepherd',
  'Siberian Husky',
  'Rottweiler',
  'Beagle',
  'Pug',
  'Boxer',
  'Doberman Pinscher',
  'French Bulldog',
  'Shih Tzu',
  'Pomeranian',
  'Chihuahua',
  'Great Dane',
  'Border Collie',
  'Mixed Breed / Cross',
];

const AGE_OPTIONS = [
  'Puppy',
  'Adolescent',
  'Adult',
  'Senior',
  'Uncertain',
];

const COAT_OPTIONS = [
  'Black and white (spotted)',
  'Brown and white',
  'Black',
  'White',
  'Golden / Cream',
  'Tan',
  'Brown',
  'Grey',
  'Black and tan',
  'Mixed / multicolour',
  'Other / uncertain',
];

export default function ReportDetailsStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const originalBreed = draft.originalAiPredictions?.breed;
  const originalAge = draft.originalAiPredictions?.age_group;
  const originalCoat = draft.originalAiPredictions?.coat_colour;
  const hasAiPredictions = Boolean(originalBreed || originalAge || originalCoat || draft.aiAnalysis);

  // Initial field states pre-populated from AI or draft
  const [breed, setBreed] = useState<string>(
    draft.confirmedAttributes?.breed ||
    draft.dogDetails.breed ||
    originalBreed?.label ||
    'Indian Pariah Dog / Indie'
  );
  const [customBreedName, setCustomBreedName] = useState<string>('');
  const [breedSearch, setBreedSearch] = useState<string>('');
  const [showAllBreeds, setShowAllBreeds] = useState<boolean>(false);

  const displayedBreeds = useMemo(() => {
    if (breedSearch.trim()) {
      const q = breedSearch.toLowerCase().trim();
      return ALL_WORLD_BREEDS.filter((b) => b.toLowerCase().includes(q));
    }
    const list = [...POPULAR_BREED_SHORTLIST];
    if (originalBreed?.label && !list.includes(originalBreed.label)) {
      list.unshift(originalBreed.label);
    }
    if (breed && !list.includes(breed)) {
      list.unshift(breed);
    }
    if (showAllBreeds) {
      return ALL_WORLD_BREEDS;
    }
    return list;
  }, [breedSearch, originalBreed?.label, breed, showAllBreeds]);

  const [approximateAge, setApproximateAge] = useState<string>(
    draft.confirmedAttributes?.ageGroup ||
    draft.dogDetails.approximateAge ||
    originalAge?.label ||
    'Adult'
  );

  const [color, setColor] = useState<string>(
    draft.confirmedAttributes?.coatColour ||
    draft.dogDetails.color ||
    originalCoat?.label ||
    'Brown and white'
  );
  const [markings, setMarkings] = useState<string>(draft.confirmedAttributes?.markings || '');

  const [nickname, setNickname] = useState(draft.dogDetails.nickname || '');
  const [gender, setGender] = useState<DogGender>(draft.dogDetails.gender || 'unknown');
  const [size, setSize] = useState<DogSize>(draft.dogDetails.size || 'medium');
  const [numberOfDogs, setNumberOfDogs] = useState(draft.dogDetails.numberOfDogs || 1);
  const [visibleInjury, setVisibleInjury] = useState(
    draft.dogDetails.visibleInjury ?? (draft.aiAnalysis?.possibleInjury || false)
  );
  const [vaccinationTagVisible, setVaccinationTagVisible] = useState(draft.dogDetails.vaccinationTagVisible || false);
  const [sterilizationStatus, setSterilizationStatus] = useState(draft.dogDetails.sterilizationStatus || false);
  const [behavior, setBehavior] = useState(draft.dogDetails.behavior || 'Calm');
  const [description, setDescription] = useState(draft.description || '');

  // Detect whether each attribute has been user-modified from original AI prediction
  const effectiveBreed = breed === 'Recognised breed' && customBreedName.trim()
    ? `Recognised breed (${customBreedName.trim()})`
    : breed;

  const breedCorrected = useMemo(() => {
    if (!originalBreed?.label) return false;
    return effectiveBreed.trim().toLowerCase() !== originalBreed.label.trim().toLowerCase();
  }, [effectiveBreed, originalBreed]);

  const ageGroupCorrected = useMemo(() => {
    if (!originalAge?.label) return false;
    return approximateAge.trim().toLowerCase() !== originalAge.label.trim().toLowerCase();
  }, [approximateAge, originalAge]);

  const coatColourCorrected = useMemo(() => {
    if (!originalCoat?.label) return false;
    return color.trim().toLowerCase() !== originalCoat.label.trim().toLowerCase();
  }, [color, originalCoat]);

  // Low confidence detection (< 65% or uncertain label or backend flag)
  const isLowConfidence = useMemo(() => {
    const lowBreed = originalBreed && (originalBreed.confidence < 0.65 || originalBreed.label === 'Uncertain');
    const lowAge = originalAge && (originalAge.confidence < 0.65 || originalAge.label === 'Uncertain');
    const lowCoat = originalCoat && (originalCoat.confidence < 0.65 || originalCoat.label === 'Uncertain');
    return Boolean(lowBreed || lowAge || lowCoat || draft.aiAnalysis?.needs_review);
  }, [originalBreed, originalAge, originalCoat, draft.aiAnalysis]);

  const [reviewedLowConfidence, setReviewedLowConfidence] = useState(false);

  const handleContinue = () => {
    // If low confidence is active, require user confirmation or edit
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
    updateDraft({
      confirmedAttributes: {
        breed: effectiveBreed,
        ageGroup: approximateAge,
        coatColour: color,
        markings: markings.trim() || undefined,
      },
      corrections: {
        breedCorrected,
        ageGroupCorrected,
        coatColourCorrected,
      },
      dogDetails: {
        nickname: nickname.trim(),
        breed: effectiveBreed,
        approximateAge,
        gender,
        size,
        color,
        numberOfDogs,
        visibleInjury,
        vaccinationTagVisible,
        sterilizationStatus,
        behavior,
        additionalNotes: markings.trim() || undefined,
      },
      description: description.trim(),
    });
    router.push('/report/type');
  };

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={3}
        title="Dog Attributes & Health"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Ethical AI Disclaimer Banner */}
        <View style={styles.disclaimerCard}>
          <Ionicons name="information-circle-outline" size={16} color={colors.primaryDark} />
          <Text style={styles.disclaimerText}>{AI_DISCLAIMER_TEXT}</Text>
        </View>

        {/* AI Prediction Summary & Low-Confidence Warning Card */}
        {hasAiPredictions && (
          <View style={styles.aiSummaryCard}>
            <View style={styles.aiSummaryHeader}>
              <View style={styles.aiSummaryTitleRow}>
                <Ionicons name="sparkles" size={16} color={colors.primary} />
                <Text style={styles.aiSummaryTitle}>Vision AI Pre-Populated Attributes</Text>
              </View>
              <Text style={styles.aiModelVersion}>
                Model {draft.aiAnalysis?.model_version || 'v1.2.0'}
              </Text>
            </View>

            {/* Prediction pills row */}
            <View style={styles.predictionsPillRow}>
              {originalBreed && (
                <View style={styles.predPill}>
                  <Text style={styles.predPillLabel}>Breed</Text>
                  <Text style={styles.predPillValue}>{originalBreed.label}</Text>
                  <Text style={styles.predPillConf}>{(originalBreed.confidence * 100).toFixed(0)}%</Text>
                </View>
              )}
              {originalAge && (
                <View style={styles.predPill}>
                  <Text style={styles.predPillLabel}>Age Group</Text>
                  <Text style={styles.predPillValue}>{originalAge.label}</Text>
                  <Text style={styles.predPillConf}>{(originalAge.confidence * 100).toFixed(0)}%</Text>
                </View>
              )}
              {originalCoat && (
                <View style={styles.predPill}>
                  <Text style={styles.predPillLabel}>Coat</Text>
                  <Text style={styles.predPillValue}>{originalCoat.label}</Text>
                  <Text style={styles.predPillConf}>{(originalCoat.confidence * 100).toFixed(0)}%</Text>
                </View>
              )}
            </View>

            {/* Low-confidence alert */}
            {isLowConfidence && (
              <View style={styles.lowConfidenceAlert}>
                <Ionicons name="warning-outline" size={18} color="#D97706" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.lowConfidenceTitle}>Low-Confidence / Uncertain Prediction</Text>
                  <Text style={styles.lowConfidenceText}>
                    {draft.aiAnalysis?.uncertainty_warning ||
                      'One or more visual estimates have confidence below 65%. Please verify or adjust the values below.'}
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* 1. BREED / TYPE ESTIMATION (AI Populated + Editable) */}
        <View style={styles.inputGroup}>
          <View style={styles.attributeHeader}>
            <Text style={styles.label}>Dog Breed / Breed-Type</Text>
            {originalBreed && (
              <View style={[styles.sourceBadge, breedCorrected ? styles.userEditedBadge : styles.aiPredictedBadge]}>
                <Ionicons
                  name={breedCorrected ? 'create-outline' : 'sparkles'}
                  size={12}
                  color={breedCorrected ? '#B45309' : colors.primaryDark}
                />
                <Text style={[styles.sourceBadgeText, breedCorrected ? styles.userEditedText : styles.aiPredictedText]}>
                  {breedCorrected ? 'User-Corrected' : `AI (${(originalBreed.confidence * 100).toFixed(0)}%)`}
                </Text>
              </View>
            )}
          </View>

          {/* Currently Selected Breed Banner */}
          <View style={styles.selectedBreedPill}>
            <Ionicons name="paw" size={15} color={colors.primary} />
            <Text style={styles.selectedBreedLabel}>
              Selected: <Text style={{ fontWeight: '800', color: colors.textPrimary }}>{breed}</Text>
            </Text>
          </View>

          {/* Search Box to Find Any Breed in the World */}
          <View style={styles.breedSearchRow}>
            <Ionicons name="search" size={15} color={colors.textMuted} />
            <TextInput
              style={styles.breedSearchInput}
              placeholder="Search all 120+ world breeds (e.g. Dalmatian, Husky...)"
              placeholderTextColor={colors.textMuted}
              value={breedSearch}
              onChangeText={setBreedSearch}
            />
            {breedSearch ? (
              <TouchableOpacity onPress={() => setBreedSearch('')}>
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Breed Chips */}
          <View style={styles.chipRow}>
            {displayedBreeds.slice(0, breedSearch ? 40 : showAllBreeds ? 120 : 18).map((opt) => {
              const sel = breed === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => setBreed(opt)}
                  style={[styles.chip, sel && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, sel && styles.chipTextSelected]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {!breedSearch && (
            <TouchableOpacity
              onPress={() => setShowAllBreeds((prev) => !prev)}
              style={styles.toggleMoreBreedsBtn}
            >
              <Text style={styles.toggleMoreBreedsText}>
                {showAllBreeds ? 'Show Fewer Breeds' : `Browse All ${ALL_WORLD_BREEDS.length} Worldwide Breeds →`}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 2. ESTIMATED AGE GROUP (AI Populated + Editable) */}
        <View style={styles.inputGroup}>
          <View style={styles.attributeHeader}>
            <Text style={styles.label}>Estimated Age Group</Text>
            {originalAge && (
              <View style={[styles.sourceBadge, ageGroupCorrected ? styles.userEditedBadge : styles.aiPredictedBadge]}>
                <Ionicons
                  name={ageGroupCorrected ? 'create-outline' : 'sparkles'}
                  size={12}
                  color={ageGroupCorrected ? '#B45309' : colors.primaryDark}
                />
                <Text style={[styles.sourceBadgeText, ageGroupCorrected ? styles.userEditedText : styles.aiPredictedText]}>
                  {ageGroupCorrected ? 'User-Corrected' : `AI (${(originalAge.confidence * 100).toFixed(0)}%)`}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.chipRow}>
            {AGE_OPTIONS.map((opt) => {
              const sel = approximateAge === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => setApproximateAge(opt)}
                  style={[styles.chip, sel && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, sel && styles.chipTextSelected]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 3. COAT COLOUR & MARKINGS (AI Populated + Editable) */}
        <View style={styles.inputGroup}>
          <View style={styles.attributeHeader}>
            <Text style={styles.label}>Coat Colour & Markings</Text>
            {originalCoat && (
              <View style={[styles.sourceBadge, coatColourCorrected ? styles.userEditedBadge : styles.aiPredictedBadge]}>
                <Ionicons
                  name={coatColourCorrected ? 'create-outline' : 'sparkles'}
                  size={12}
                  color={coatColourCorrected ? '#B45309' : colors.primaryDark}
                />
                <Text style={[styles.sourceBadgeText, coatColourCorrected ? styles.userEditedText : styles.aiPredictedText]}>
                  {coatColourCorrected ? 'User-Corrected' : `AI (${(originalCoat.confidence * 100).toFixed(0)}%)`}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.chipRow}>
            {COAT_OPTIONS.map((opt) => {
              const sel = color.toLowerCase() === opt.toLowerCase();
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => setColor(opt)}
                  style={[styles.chip, sel && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, sel && styles.chipTextSelected]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.inputWrapper, { marginTop: 8 }]}>
            <TextInput
              style={styles.input}
              placeholder="Specific markings (e.g. white chest star, black patches, docked tail)"
              placeholderTextColor={colors.textMuted}
              value={markings}
              onChangeText={setMarkings}
            />
          </View>
        </View>

        {/* Low confidence review checkbox confirmation */}
        {isLowConfidence && (
          <TouchableOpacity
            style={[styles.confirmReviewRow, reviewedLowConfidence && styles.confirmReviewRowActive]}
            onPress={() => setReviewedLowConfidence(!reviewedLowConfidence)}
          >
            <Ionicons
              name={reviewedLowConfidence ? 'checkbox' : 'square-outline'}
              size={22}
              color={reviewedLowConfidence ? colors.primary : colors.textMuted}
            />
            <Text style={styles.confirmReviewText}>
              I have inspected and verified the predicted dog attributes above
            </Text>
          </TouchableOpacity>
        )}

        {/* Nickname / Tag */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Dog Nickname / Sighting Tag (Optional)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Brownie, Shadow, or Area Stray #4"
              placeholderTextColor={colors.textMuted}
              value={nickname}
              onChangeText={setNickname}
            />
          </View>
        </View>

        {/* Gender & Size in 2 Columns */}
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Gender</Text>
            <View style={styles.optionStack}>
              {(['male', 'female', 'unknown'] as DogGender[]).map((g) => {
                const sel = gender === g;
                return (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setGender(g)}
                    style={[styles.smallRadio, sel && styles.smallRadioSelected]}
                  >
                    <Ionicons
                      name={sel ? 'radio-button-on' : 'radio-button-off'}
                      size={16}
                      color={sel ? colors.primary : colors.textMuted}
                    />
                    <Text style={[styles.radioLabel, sel && styles.radioLabelSelected]}>
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.col}>
            <Text style={styles.label}>Estimated Size</Text>
            <View style={styles.optionStack}>
              {(['small', 'medium', 'large'] as DogSize[]).map((s) => {
                const sel = size === s;
                return (
                  <TouchableOpacity
                    key={s}
                    onPress={() => setSize(s)}
                    style={[styles.smallRadio, sel && styles.smallRadioSelected]}
                  >
                    <Ionicons
                      name={sel ? 'radio-button-on' : 'radio-button-off'}
                      size={16}
                      color={sel ? colors.primary : colors.textMuted}
                    />
                    <Text style={[styles.radioLabel, sel && styles.radioLabelSelected]}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Number of Dogs */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Number of Dogs</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={styles.counterBtn}
              onPress={() => setNumberOfDogs(Math.max(1, numberOfDogs - 1))}
            >
              <Ionicons name="remove" size={18} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.counterValue}>{numberOfDogs} dog(s)</Text>
            <TouchableOpacity
              style={styles.counterBtn}
              onPress={() => setNumberOfDogs(numberOfDogs + 1)}
            >
              <Ionicons name="add" size={18} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Physical Status Checkboxes */}
        <Text style={[styles.label, { marginTop: spacing.md }]}>Physical & Health Observations</Text>
        <View style={styles.checkboxGroup}>
          <TouchableOpacity
            style={[styles.checkRow, visibleInjury && styles.checkRowActive]}
            onPress={() => setVisibleInjury(!visibleInjury)}
          >
            <Ionicons
              name={visibleInjury ? 'checkbox' : 'square-outline'}
              size={22}
              color={visibleInjury ? colors.status.red : colors.textMuted}
            />
            <View style={styles.checkTextWrapper}>
              <Text style={styles.checkTitle}>Visible Injury / Trauma</Text>
              <Text style={styles.checkSubtitle}>Wound, limping, bleeding, burn, or open sore</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.checkRow, vaccinationTagVisible && styles.checkRowActive]}
            onPress={() => setVaccinationTagVisible(!vaccinationTagVisible)}
          >
            <Ionicons
              name={vaccinationTagVisible ? 'checkbox' : 'square-outline'}
              size={22}
              color={vaccinationTagVisible ? colors.primary : colors.textMuted}
            />
            <View style={styles.checkTextWrapper}>
              <Text style={styles.checkTitle}>Vaccination Collar or Ear Tag Visible</Text>
              <Text style={styles.checkSubtitle}>Plastic or metal identification tag visible</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.checkRow, sterilizationStatus && styles.checkRowActive]}
            onPress={() => setSterilizationStatus(!sterilizationStatus)}
          >
            <Ionicons
              name={sterilizationStatus ? 'checkbox' : 'square-outline'}
              size={22}
              color={sterilizationStatus ? colors.primary : colors.textMuted}
            />
            <View style={styles.checkTextWrapper}>
              <Text style={styles.checkTitle}>Ear Notched (ABC Sterilized)</Text>
              <Text style={styles.checkSubtitle}>V-notch on ear indicating municipal neutering</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Behavior */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Observed Behavior</Text>
          <View style={styles.chipRow}>
            {['Calm', 'Playful', 'Frightened / Hiding', 'Barking / Alert', 'Aggressive / Territorial'].map((b) => {
              const sel = behavior === b;
              return (
                <TouchableOpacity
                  key={b}
                  onPress={() => setBehavior(b)}
                  style={[styles.chip, sel && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, sel && styles.chipTextSelected]}>{b}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Detailed Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description / Additional Context</Text>
          <View style={[styles.inputWrapper, { minHeight: 75, alignItems: 'flex-start' }]}>
            <TextInput
              style={[styles.input, { height: '100%' }]}
              placeholder="Provide any details that will help responders identify the dog or respond safely..."
              placeholderTextColor={colors.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
            />
          </View>
        </View>
      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Button
          title="Continue to Report Type"
          onPress={handleContinue}
          size="large"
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
    paddingBottom: 90,
  },
  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 11,
    color: '#0369A1',
    lineHeight: 15,
  },
  aiSummaryCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  aiSummaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  aiSummaryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiSummaryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  aiModelVersion: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  predictionsPillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  predPill: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.md,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  predPillLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  predPillValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  predPillConf: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 2,
  },
  lowConfidenceAlert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: borderRadius.md,
    padding: 10,
    marginTop: 10,
  },
  lowConfidenceTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  lowConfidenceText: {
    fontSize: 11,
    color: '#B45309',
    marginTop: 2,
    lineHeight: 15,
  },
  confirmReviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  confirmReviewRowActive: {
    borderColor: colors.primary,
    backgroundColor: '#F0FDF4',
  },
  confirmReviewText: {
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  inputGroup: {
    marginBottom: spacing.base,
  },
  attributeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  aiPredictedBadge: {
    backgroundColor: colors.primaryMuted,
    borderColor: 'rgba(99, 102, 241, 0.4)',
  },
  aiPredictedText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  userEditedBadge: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
  },
  selectedBreedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
    marginBottom: 8,
  },
  selectedBreedLabel: {
    fontSize: 12,
    color: colors.primaryDark,
  },
  breedSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  breedSearchInput: {
    flex: 1,
    fontSize: 12,
    color: colors.textPrimary,
    padding: 0,
  },
  toggleMoreBreedsBtn: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingVertical: 4,
  },
  toggleMoreBreedsText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  userEditedText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400E',
  },
  sourceBadgeText: {
    fontSize: 10,
  },
  inputWrapper: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 48,
    justifyContent: 'center',
  },
  input: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
  },
  chipSelected: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  chipTextSelected: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: spacing.base,
  },
  col: {
    flex: 1,
  },
  optionStack: {
    gap: 6,
  },
  smallRadio: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    gap: 8,
  },
  smallRadioSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  radioLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  radioLabelSelected: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    height: 48,
    paddingHorizontal: 8,
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  checkboxGroup: {
    gap: 8,
    marginBottom: spacing.base,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: 10,
  },
  checkRowActive: {
    borderColor: colors.primary,
    backgroundColor: '#F0FDF4',
  },
  checkTextWrapper: {
    flex: 1,
  },
  checkTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  checkSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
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
