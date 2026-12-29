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

  const hasVisibleInjury = !!draft.dogDetails?.visibleInjury;
  const isAggressive = draft.dogDetails?.behavior === 'Aggressive / Territorial';
  const isCensusTag = !!(draft.dogDetails?.vaccinationTagVisible || draft.dogDetails?.sterilizationStatus);

  // Compute filtered categories based on selected observations
  const getFilteredTypes = (): ReportType[] => {
    if (hasVisibleInjury) {
      return ['injured_dog', 'accident', 'rescue_required', 'sick_dog'];
    }
    if (isAggressive) {
      return ['dog_bite', 'aggressive_dog', 'rescue_required'];
    }
    if (isCensusTag) {
      return ['stray_sighting', 'other'];
    }
    return REPORT_TYPE_OPTIONS.map((o) => o.type);
  };

  const isFilterActive = hasVisibleInjury || isAggressive || isCensusTag;
  const [showAll, setShowAll] = useState<boolean>(!isFilterActive);

  // Initial auto-selection based on observations
  const defaultSelected: ReportType = (() => {
    if (draft.reportType) return draft.reportType;
    if (hasVisibleInjury) return 'injured_dog';
    if (isAggressive) return 'aggressive_dog';
    if (isCensusTag) return 'stray_sighting';
    return 'stray_sighting';
  })();

  const [selectedType, setSelectedType] = useState<ReportType>(defaultSelected);

  const displayedOptions = showAll
    ? REPORT_TYPE_OPTIONS
    : REPORT_TYPE_OPTIONS.filter((o) => getFilteredTypes().includes(o.type));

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

        {isFilterActive && (
          <View style={styles.filterBanner}>
            <View style={styles.filterBannerHeader}>
              <Ionicons name="funnel" size={16} color={colors.primary} />
              <Text style={styles.filterBannerTitle}>
                {hasVisibleInjury
                  ? 'Showing Injury & Emergency Categories'
                  : isAggressive
                  ? 'Showing Threat & Bite Categories'
                  : 'Showing Census & Sighting Categories'}
              </Text>
            </View>
            <Text style={styles.filterBannerSub}>
              Filtered based on your Physical & Health Observations (
              {hasVisibleInjury ? 'Visible Injury / Trauma' : isAggressive ? 'Aggressive Behavior' : 'Tag / Ear Notch'}
              ).
            </Text>
            <TouchableOpacity
              style={styles.toggleFilterBtn}
              onPress={() => setShowAll(!showAll)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={showAll ? 'filter' : 'list-outline'}
                size={14}
                color={colors.primary}
              />
              <Text style={styles.toggleFilterBtnText}>
                {showAll
                  ? `Show Filtered Categories (${getFilteredTypes().length})`
                  : `Show All 8 Categories`}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.optionsList}>
          {displayedOptions.map((item) => {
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
  filterBanner: {
    backgroundColor: 'rgba(0, 210, 158, 0.1)',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.3)',
    marginBottom: spacing.md,
  },
  filterBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  filterBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00D29E',
  },
  filterBannerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
    marginBottom: 8,
  },
  toggleFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    gap: 6,
  },
  toggleFilterBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00D29E',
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
    backgroundColor: 'rgba(0, 210, 158, 0.16)',
  },
  optionCardUrgentSelected: {
    borderColor: colors.status.red,
    backgroundColor: 'rgba(255, 107, 107, 0.16)',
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
    color: '#FFFFFF',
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
