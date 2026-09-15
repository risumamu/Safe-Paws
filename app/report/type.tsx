import React, { useState } from 'react';
import {
  View,
  Text,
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
import { ReportType } from '../../src/types';

interface ReportTypeOption {
  type: ReportType;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  isUrgent?: boolean;
}

const REPORT_TYPE_OPTIONS: ReportTypeOption[] = [
  {
    type: 'injured_dog',
    title: 'Injured Dog',
    description: 'Visible wound, bleeding, fractured limb, or vehicular trauma',
    icon: 'bandage-outline',
    isUrgent: true,
  },
  {
    type: 'dog_bite',
    title: 'Dog Bite Incident',
    description: 'Human or domestic animal bite requiring rabies protocol & capture',
    icon: 'alert-circle-outline',
    isUrgent: true,
  },
  {
    type: 'aggressive_dog',
    title: 'Aggressive / Pack Threat',
    description: 'Charging, chasing vehicles, highly aggressive pack behavior',
    icon: 'warning-outline',
    isUrgent: true,
  },
  {
    type: 'rescue_required',
    title: 'Rescue Required',
    description: 'Trapped dog (drain, well, construction site) or abandoned pups',
    icon: 'shield-outline',
    isUrgent: true,
  },
  {
    type: 'sick_dog',
    title: 'Sick Dog / Disease Suspected',
    description: 'Lethargy, severe skin condition (mange), discharge, disorientation',
    icon: 'medkit-outline',
  },
  {
    type: 'accident',
    title: 'Road Accident',
    description: 'Hit-and-run or vehicular collision involving a dog',
    icon: 'car-outline',
    isUrgent: true,
  },
  {
    type: 'stray_sighting',
    title: 'Stray Dog Sighting (Census)',
    description: 'Routine neighborhood dog census, new stray pack observation',
    icon: 'paw-outline',
  },
  {
    type: 'other',
    title: 'Other Situation',
    description: 'General animal welfare inquiry or community conflict prevention',
    icon: 'help-circle-outline',
  },
];

export default function ReportTypeStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();
  const [selectedType, setSelectedType] = useState<ReportType>(draft.reportType || 'stray_sighting');

  const handleContinue = () => {
    updateDraft({ reportType: selectedType });
    router.push('/report/priority');
  };

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={4}
        title="Select Incident Type"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.instruction}>
          Categorizing the report accurately allows municipal authorities and animal welfare NGOs to prioritize equipment and vehicles.
        </Text>

        <View style={styles.optionsList}>
          {REPORT_TYPE_OPTIONS.map((item) => {
            const isSelected = selectedType === item.type;
            return (
              <TouchableOpacity
                key={item.type}
                activeOpacity={0.8}
                onPress={() => setSelectedType(item.type)}
                style={[
                  styles.optionCard,
                  isSelected && styles.optionCardSelected,
                  item.isUrgent && isSelected && styles.optionCardUrgentSelected,
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    isSelected && styles.iconCircleSelected,
                    item.isUrgent && isSelected && { backgroundColor: colors.status.red },
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={22}
                    color={isSelected ? '#FFFFFF' : colors.primary}
                  />
                </View>

                <View style={styles.textContainer}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[
                        styles.optionTitle,
                        isSelected && styles.optionTitleSelected,
                      ]}
                    >
                      {item.title}
                    </Text>
                    {item.isUrgent && (
                      <View style={styles.urgentBadge}>
                        <Text style={styles.urgentBadgeText}>URGENT</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.optionDescription}>{item.description}</Text>
                </View>

                <Ionicons
                  name={isSelected ? 'checkmark-circle' : 'chevron-forward'}
                  size={20}
                  color={isSelected ? colors.primary : colors.textMuted}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Button
          title="Continue to Priority"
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
  instruction: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.base,
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  optionCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  optionCardUrgentSelected: {
    borderColor: colors.status.red,
    backgroundColor: '#FEF2F2',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  iconCircleSelected: {
    backgroundColor: colors.primary,
  },
  textContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  optionTitleSelected: {
    color: colors.primaryDark,
  },
  urgentBadge: {
    backgroundColor: colors.status.redLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  urgentBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.status.redText,
    letterSpacing: 0.5,
  },
  optionDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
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
