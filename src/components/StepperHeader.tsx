import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../theme/colors';

interface StepperHeaderProps {
  currentStep: number;
  totalSteps?: number;
  title: string;
  onBack?: () => void;
}

const STEP_LABELS = [
  'Photo',
  'Location',
  'Details',
  'Type',
  'Priority',
  'AI Analysis',
  'Review',
];

export const StepperHeader: React.FC<StepperHeaderProps> = ({
  currentStep,
  totalSteps = 7,
  title,
  onBack,
}) => {
  const progressPercent = Math.min(Math.max((currentStep / totalSteps) * 100, 0), 100);

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        ) : (
          <View style={styles.placeholder} />
        )}
        <View style={styles.titleContainer}>
          <Text style={styles.stepCounter}>
            Step {currentStep} of {totalSteps}: {STEP_LABELS[currentStep - 1] || ''}
          </Text>
          <Text style={styles.title}>{title}</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      {/* Progress Bar */}
      <View style={styles.progressBarBackground}>
        <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    marginBottom: spacing.md,
  },
  backButton: {
    padding: spacing.xs,
    marginRight: spacing.sm,
  },
  placeholder: {
    width: 32,
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  stepCounter: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  progressBarBackground: {
    height: 4,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.full,
    marginHorizontal: spacing.base,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
  },
});
