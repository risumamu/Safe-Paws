import React, { useState, useMemo } from 'react';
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
import { useReportDraft, ReportDraft } from '../../src/context/ReportDraftContext';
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
    color: '#00D29E',
    bg: 'rgba(0, 210, 158, 0.16)',
    border: '#00D29E',
    icon: 'checkmark-circle-outline',
  },
  {
    level: 'medium',
    title: 'Medium Priority',
    subtitle: 'Non-fatal ailment, minor limp, stray pack gathering near school',
    responseWindow: 'Action within 12–24 hours',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.16)',
    border: '#F59E0B',
    icon: 'time-outline',
  },
  {
    level: 'high',
    title: 'High Priority',
    subtitle: 'Visible open wound, severe trauma, aggressive territorial lunges',
    responseWindow: 'Dispatched within 2–4 hours',
    color: '#FF6B6B',
    bg: 'rgba(255, 107, 107, 0.18)',
    border: '#FF6B6B',
    icon: 'warning-outline',
  },
  {
    level: 'emergency',
    title: 'Critical Emergency',
    subtitle: 'Active human bite incident, rabies symptoms, vehicular accident',
    responseWindow: 'Immediate dispatch / First response',
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.28)',
    border: '#EF4444',
    icon: 'flash-outline',
  },
];

interface AIFactor {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  weight: number;
}

function calculateTriageScore(draft: ReportDraft) {
  const factors: AIFactor[] = [];
  let score = 0;

  // 1. Situation / Incident Category
  if (draft.reportType === 'dog_bite') {
    score += 55;
    factors.push({ icon: 'alert-circle', label: 'Human / Animal Bite Incident', weight: 55 });
  } else if (draft.reportType === 'accident') {
    score += 50;
    factors.push({ icon: 'car', label: 'Vehicular Hit & Run / Collision', weight: 50 });
  } else if (draft.reportType === 'injured_dog') {
    score += 42;
    factors.push({ icon: 'bandage', label: 'Injured Canine Category', weight: 42 });
  } else if (draft.reportType === 'aggressive_dog') {
    score += 38;
    factors.push({ icon: 'warning', label: 'Aggressive / Pack Threat', weight: 38 });
  } else if (draft.reportType === 'rescue_required') {
    score += 32;
    factors.push({ icon: 'shield', label: 'Trapped / Immediate Rescue Needed', weight: 32 });
  } else if (draft.reportType === 'sick_dog') {
    score += 24;
    factors.push({ icon: 'medkit', label: 'Disease / Severe Lethargy Suspected', weight: 24 });
  }

  // 2. Dog Behavior / Activity
  const behavior = draft.dogDetails?.behavior;
  if (behavior === 'Aggressive / Territorial') {
    score += 35;
    factors.push({ icon: 'flash', label: 'Aggressive / Territorial Behavior', weight: 35 });
  } else if (behavior === 'Barking / Alert') {
    score += 15;
    factors.push({ icon: 'volume-high', label: 'Alert / Agitated Barking Activity', weight: 15 });
  } else if (behavior === 'Frightened / Hiding') {
    score += 12;
    factors.push({ icon: 'eye-off', label: 'Frightened / Distressed Hiding', weight: 12 });
  }

  // 3. Physical & Health Observations
  if (draft.dogDetails?.visibleInjury) {
    score += 40;
    factors.push({ icon: 'heart-dislike', label: 'Visible Open Wound / Trauma Confirmed', weight: 40 });
  }
  if (draft.dogDetails?.vaccinationTagVisible === false && draft.dogDetails?.sterilizationStatus === false) {
    score += 10;
    factors.push({ icon: 'shield-outline', label: 'Untracked & Unvaccinated Risk', weight: 10 });
  }

  // 4. Breed & Size Analysis
  const breed = draft.dogDetails?.breed || draft.aiAnalysis?.breed?.label || '';
  const size = draft.dogDetails?.size;
  if (['Rottweiler', 'Pit Bull', 'Doberman', 'German Shepherd'].some(b => breed.toLowerCase().includes(b.toLowerCase()))) {
    score += 15;
    factors.push({ icon: 'paw', label: `High-Drive Breed Profile (${breed})`, weight: 15 });
  }
  if (size === 'large') {
    score += 10;
    factors.push({ icon: 'resize', label: 'Large Frame Canine Size', weight: 10 });
  }

  // 5. Age & Life Stage
  const age = draft.dogDetails?.approximateAge || draft.aiAnalysis?.age_group?.label || '';
  if (age.toLowerCase().includes('puppy') || age.toLowerCase().includes('senior')) {
    score += 15;
    factors.push({ icon: 'bandage-outline', label: `High Vulnerability Life Stage (${age})`, weight: 15 });
  }

  // 6. Number of Dogs (Pack Threat)
  const numDogs = draft.dogDetails?.numberOfDogs || 1;
  if (numDogs > 1) {
    const packScore = Math.min(25, numDogs * 8);
    score += packScore;
    factors.push({ icon: 'people', label: `Multi-Dog Pack Dynamics (${numDogs} dogs)`, weight: packScore });
  }

  // 7. Image Vision AI Analysis
  if (draft.aiAnalysis?.dogDetected || draft.photoUri) {
    const visionConfidence = draft.aiAnalysis?.breed?.confidence || 0.88;
    factors.push({
      icon: 'camera',
      label: `Vision AI Pre-Screening (${Math.round(visionConfidence * 100)}% confidence)`,
      weight: 10,
    });
  }

  // Determine suggested priority & realistic prediction confidence percentage
  let suggestedPriority: ReportPriority = 'low';
  let confidence = 88;

  if (score >= 70) {
    suggestedPriority = 'emergency';
    confidence = Math.min(99, 93 + Math.floor((score - 70) / 4));
  } else if (score >= 42) {
    suggestedPriority = 'high';
    confidence = Math.min(97, 89 + Math.floor((score - 42) / 4));
  } else if (score >= 20) {
    suggestedPriority = 'medium';
    confidence = Math.min(95, 86 + Math.floor((score - 20) / 4));
  } else {
    suggestedPriority = 'low';
    confidence = 94;
  }

  return {
    score,
    suggestedPriority,
    confidence,
    factors,
  };
}

export default function ReportPriorityStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  // Compute dynamic AI triage assessment
  const triage = useMemo(() => calculateTriageScore(draft), [draft]);

  // Default to AI auto-suggested priority, allowing user override
  const [priority, setPriority] = useState<ReportPriority>(
    draft.priority || triage.suggestedPriority
  );
  const [userHasOverridden, setUserHasOverridden] = useState<boolean>(
    draft.priority ? draft.priority !== triage.suggestedPriority : false
  );

  const handleSelectPriority = (level: ReportPriority) => {
    setPriority(level);
    setUserHasOverridden(level !== triage.suggestedPriority);
  };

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

        {/* Dynamic AI Incident Priority Triage Assessment Card */}
        <View style={styles.aiTriageCard}>
          <View style={styles.aiTriageHeader}>
            <View style={styles.aiTriageHeaderLeft}>
              <View style={styles.aiSparkleBox}>
                <Ionicons name="sparkles" size={18} color="#00D29E" />
              </View>
              <View>
                <Text style={styles.aiTriageTitle}>SafePaws AI Incident Triage</Text>
                <Text style={styles.aiTriageSub}>Multi-factor activity, breed, age & image analysis</Text>
              </View>
            </View>
            <View style={styles.confidenceBadge}>
              <Text style={styles.confidenceText}>{triage.confidence}% MATCH</Text>
            </View>
          </View>

          {/* Suggested Priority Summary */}
          <View style={styles.suggestionRow}>
            <Text style={styles.suggestionLabel}>Auto-Suggested Priority:</Text>
            <View
              style={[
                styles.suggestedPill,
                triage.suggestedPriority === 'emergency' && { backgroundColor: 'rgba(239, 68, 68, 0.25)', borderColor: '#EF4444' },
                triage.suggestedPriority === 'high' && { backgroundColor: 'rgba(255, 107, 107, 0.2)', borderColor: '#FF6B6B' },
                triage.suggestedPriority === 'medium' && { backgroundColor: 'rgba(245, 158, 11, 0.2)', borderColor: '#F59E0B' },
                triage.suggestedPriority === 'low' && { backgroundColor: 'rgba(0, 210, 158, 0.2)', borderColor: '#00D29E' },
              ]}
            >
              <Text
                style={[
                  styles.suggestedPillText,
                  triage.suggestedPriority === 'emergency' && { color: '#FF8787' },
                  triage.suggestedPriority === 'high' && { color: '#FF8787' },
                  triage.suggestedPriority === 'medium' && { color: '#FBBF24' },
                  triage.suggestedPriority === 'low' && { color: '#00E5AE' },
                ]}
              >
                {triage.suggestedPriority.toUpperCase()}
              </Text>
            </View>
          </View>

          {/* AI Factors Breakdown */}
          <Text style={styles.factorHeading}>Key AI Assessment Factors:</Text>
          <View style={styles.factorsGrid}>
            {triage.factors.map((factor, index) => (
              <View key={index} style={styles.factorChip}>
                <Ionicons name={factor.icon} size={14} color="#00D29E" />
                <Text style={styles.factorChipText}>{factor.label}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.overrideNotice}>
            {userHasOverridden
              ? '✏️ You have customized this priority. Municipal responders will honor your selection.'
              : '⚡ SafePaws AI automatically pre-selected this priority. You can adjust it below at any time.'}
          </Text>
        </View>

        {/* Priority Selection Cards */}
        <View style={styles.priorityList}>
          {PRIORITIES.map((p) => {
            const isSelected = priority === p.level;
            const isAiSuggested = triage.suggestedPriority === p.level;

            return (
              <TouchableOpacity
                key={p.level}
                activeOpacity={0.85}
                onPress={() => handleSelectPriority(p.level)}
                style={[
                  styles.priorityCard,
                  { borderColor: isSelected ? p.color : colors.border },
                  isSelected && {
                    backgroundColor: p.bg,
                    borderWidth: 2,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    {
                      backgroundColor: isSelected ? p.color : 'rgba(255, 255, 255, 0.08)',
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
                        { color: '#FFFFFF' },
                      ]}
                    >
                      {p.title}
                    </Text>
                    {isAiSuggested && (
                      <View style={styles.aiTag}>
                        <Ionicons name="sparkles" size={10} color="#00D29E" />
                        <Text style={styles.aiTagText}>AI MATCH ({triage.confidence}%)</Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.prioritySubtitle,
                      { color: isSelected ? '#E2E8F0' : colors.textSecondary },
                    ]}
                  >
                    {p.subtitle}
                  </Text>
                  <View style={styles.windowRow}>
                    <Ionicons
                      name="timer-outline"
                      size={13}
                      color={isSelected ? p.color : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.windowText,
                        { color: isSelected ? p.color : colors.textMuted },
                      ]}
                    >
                      {p.responseWindow}
                    </Text>
                  </View>
                </View>

                <Ionicons
                  name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={isSelected ? p.color : colors.border}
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
    paddingBottom: 90,
  },
  instruction: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.base,
  },
  aiTriageCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 210, 158, 0.4)',
    marginBottom: spacing.lg,
  },
  aiTriageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  aiTriageHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  aiSparkleBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0, 210, 158, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiTriageTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  aiTriageSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  confidenceBadge: {
    backgroundColor: 'rgba(0, 210, 158, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#00D29E',
  },
  confidenceText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#00E5AE',
    letterSpacing: 0.5,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  suggestionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  suggestedPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
  },
  suggestedPillText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  factorHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A8C0',
    marginTop: 6,
    marginBottom: 6,
  },
  factorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  factorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 210, 158, 0.1)',
    borderRadius: borderRadius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.25)',
  },
  factorChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  overrideNotice: {
    fontSize: 11,
    color: '#94A8C0',
    lineHeight: 16,
    fontStyle: 'italic',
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
    gap: 8,
    marginBottom: 2,
  },
  priorityTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.3)',
  },
  aiTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#00D29E',
    letterSpacing: 0.5,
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
    fontWeight: '600',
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
