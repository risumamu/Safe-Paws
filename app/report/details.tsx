import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { DogGender, DogSize } from '../../src/types';

export default function ReportDetailsStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const [nickname, setNickname] = useState(draft.dogDetails.nickname || '');
  const [approximateAge, setApproximateAge] = useState(draft.dogDetails.approximateAge || 'Adult (1-4 years)');
  const [gender, setGender] = useState<DogGender>(draft.dogDetails.gender || 'unknown');
  const [size, setSize] = useState<DogSize>(draft.dogDetails.size || 'medium');
  const [color, setColor] = useState(draft.dogDetails.color || '');
  const [numberOfDogs, setNumberOfDogs] = useState(draft.dogDetails.numberOfDogs || 1);
  const [visibleInjury, setVisibleInjury] = useState(draft.dogDetails.visibleInjury || false);
  const [vaccinationTagVisible, setVaccinationTagVisible] = useState(draft.dogDetails.vaccinationTagVisible || false);
  const [sterilizationStatus, setSterilizationStatus] = useState(draft.dogDetails.sterilizationStatus || false);
  const [behavior, setBehavior] = useState(draft.dogDetails.behavior || 'Calm');
  const [description, setDescription] = useState(draft.description || '');

  const handleContinue = () => {
    updateDraft({
      dogDetails: {
        nickname: nickname.trim(),
        approximateAge,
        gender,
        size,
        color: color.trim(),
        numberOfDogs,
        visibleInjury,
        vaccinationTagVisible,
        sterilizationStatus,
        behavior,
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
        {/* Nickname */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Dog Nickname / Tag (Optional)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Brownie, Shadow, or Unknown"
              placeholderTextColor={colors.textMuted}
              value={nickname}
              onChangeText={setNickname}
            />
          </View>
        </View>

        {/* Approximate Age Selection */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Approximate Age</Text>
          <View style={styles.chipRow}>
            {['Puppy (< 6 mos)', 'Young (6-12 mos)', 'Adult (1-4 years)', 'Senior (5+ years)'].map((opt) => {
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

        {/* Color & Count */}
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Color / Markings</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="e.g. Brown & White"
                placeholderTextColor={colors.textMuted}
                value={color}
                onChangeText={setColor}
              />
            </View>
          </View>

          <View style={styles.col}>
            <Text style={styles.label}>Number of Dogs</Text>
            <View style={styles.counterRow}>
              <TouchableOpacity
                style={styles.counterBtn}
                onPress={() => setNumberOfDogs(Math.max(1, numberOfDogs - 1))}
              >
                <Ionicons name="remove" size={18} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.counterValue}>{numberOfDogs}</Text>
              <TouchableOpacity
                style={styles.counterBtn}
                onPress={() => setNumberOfDogs(numberOfDogs + 1)}
              >
                <Ionicons name="add" size={18} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Physical Status Checkboxes */}
        <Text style={[styles.label, { marginTop: spacing.md }]}>Physical Observations</Text>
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
              <Text style={styles.checkSubtitle}>Wound, limping, bleeding, or burn marks</Text>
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
              <Text style={styles.checkSubtitle}>Plastic or metal tag on collar or ear</Text>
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
          <Text style={styles.label}>Dog Behavior</Text>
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
    paddingBottom: 80,
  },
  inputGroup: {
    marginBottom: spacing.base,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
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
