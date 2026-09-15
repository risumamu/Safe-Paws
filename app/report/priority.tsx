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
import { ReportPriority } from '../../src/types';

interface PriorityOption {
  level: ReportPriority;
  title: string;
  subtitle: string;
  responseWindow: string;
  color: string;
  bg: string;
  border: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const PRIORITIES: PriorityOption[] = [
  {
    level: 'low',
    title: 'Low Priority',
    subtitle: 'Routine census, healthy stray sighting, general observation',
    responseWindow: 'Reviewed within 48–72 hours',
    color: colors.status.green,
    bg: colors.status.greenLight,
    border: '#A7F3D0',
    icon: 'checkmark-circle-outline',
  },
  {
    level: 'medium',
    title: 'Medium Priority',
    subtitle: 'Non-fatal ailment, minor limp, stray pack gathering near school',
    responseWindow: 'Action within 12–24 hours',
    color: colors.status.orange,
    bg: colors.status.orangeLight,
    border: '#FDE68A',
    icon: 'time-outline',
  },
  {
    level: 'high',
    title: 'High Priority',
    subtitle: 'Visible open wound, severe trauma, aggressive territorial lunges',
    responseWindow: 'Dispatched within 2–4 hours',
    color: colors.status.red,
    bg: '#FEE2E2',
    border: '#FECACA',
    icon: 'warning-outline',
  },
  {
    level: 'emergency',
    title: 'Critical Emergency',
    subtitle: 'Active human bite incident, rabies symptoms, vehicular accident',
    responseWindow: 'Immediate dispatch / First response',
    color: '#991B1B',
    bg: '#7F1D1D',
    border: '#991B1B',
    icon: 'flash-outline',
  },
];

export default function ReportPriorityStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();
  const [priority, setPriority] = useState<ReportPriority>(draft.priority || 'medium');

  const isAutoElevated =
    ['dog_bite', 'accident', 'injured_dog', 'aggressive_dog'].includes(draft.reportType) ||
    draft.dogDetails.visibleInjury;

  const handleContinue = () => {
    updateDraft({ priority });
    router.push('/report/ai-analysis');
  };

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={5}
        title="Set Incident Priority"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.instruction}>
          Prioritization ensures municipal patrol and emergency ambulance units triage urgent life-safety and welfare incidents first.
        </Text>

        {isAutoElevated && (
          <View style={styles.autoElevateBanner}>
            <Ionicons name="sparkles" size={20} color={colors.status.orangeText} />
            <View style={styles.autoElevateText}>
              <Text style={styles.autoElevateTitle}>Auto-Suggested Higher Priority</Text>
              <Text style={styles.autoElevateDesc}>
                Based on your selected report category or visible injury observation, SafePaws has preset a higher triage tier.
              </Text>
            </View>
          </View>
        )}

        <View style={styles.priorityList}>
          {PRIORITIES.map((p) => {
            const isSelected = priority === p.level;
            const isEmergencyOption = p.level === 'emergency';

            return (
              <TouchableOpacity
                key={p.level}
                activeOpacity={0.85}
                onPress={() => setPriority(p.level)}
                style={[
                  styles.priorityCard,
                  { borderColor: isSelected ? p.color : colors.border },
                  isSelected && {
                    backgroundColor: isEmergencyOption ? '#450A0A' : p.bg,
                    borderWidth: 2,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    {
                      backgroundColor: isSelected
                        ? p.color
                        : colors.surfaceSubtle,
                    },
                  ]}
                >
                  <Ionicons
                    name={p.icon}
                    size={22}
                    color={isSelected ? '#FFFFFF' : p.color}
                  />
                </View>

                <View style={styles.cardTextContainer}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[
                        styles.priorityTitle,
                        { color: isSelected && isEmergencyOption ? '#FFFFFF' : colors.textPrimary },
                      ]}
                    >
                      {p.title}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.prioritySubtitle,
                      { color: isSelected && isEmergencyOption ? '#FCA5A5' : colors.textSecondary },
                    ]}
                  >
                    {p.subtitle}
                  </Text>
                  <View style={styles.windowRow}>
                    <Ionicons
                      name="timer-outline"
                      size={12}
                      color={isSelected && isEmergencyOption ? '#FCA5A5' : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.windowText,
                        { color: isSelected && isEmergencyOption ? '#FCA5A5' : colors.textMuted },
                      ]}
                    >
                      {p.responseWindow}
                    </Text>
                  </View>
                </View>

                <Ionicons
                  name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={isSelected ? (isEmergencyOption ? '#F87171' : p.color) : colors.border}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Button
          title="Continue to AI Analysis"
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
  autoElevateBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.status.orangeLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.base,
    gap: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  autoElevateText: {
    flex: 1,
  },
  autoElevateTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.status.orangeText,
  },
  autoElevateDesc: {
    fontSize: 11,
    color: colors.status.orangeText,
    marginTop: 2,
    lineHeight: 15,
  },
  priorityList: {
    gap: 12,
  },
  priorityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  cardTextContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  priorityTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  prioritySubtitle: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 4,
  },
  windowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  windowText: {
    fontSize: 11,
    fontWeight: '500',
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
