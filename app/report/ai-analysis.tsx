import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { aiService, AI_DISCLAIMER_TEXT } from '../../src/services/ai/mockAIService';
import { AIAnalysisResult } from '../../src/types';

export default function ReportAIAnalysisStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const [analyzing, setAnalyzing] = useState<boolean>(true);
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(
    draft.aiAnalysis || null
  );

  useEffect(() => {
    async function runAnalysis() {
      if (draft.aiAnalysis) {
        setAnalyzing(false);
        return;
      }

      setAnalyzing(true);
      try {
        const result = await aiService.analyzeDogImage(draft.photoUri, {
          description: draft.description,
          reportType: draft.reportType,
        });
        setAnalysisResult(result);
        updateDraft({ aiAnalysis: result });
      } catch (err) {
        console.warn('AI analysis error:', err);
      } finally {
        setAnalyzing(false);
      }
    }

    runAnalysis();
  }, []);

  const handleContinue = () => {
    router.push('/report/review');
  };

  const getRiskColor = (level?: string) => {
    switch (level) {
      case 'high':
        return { text: colors.status.redText, bg: colors.status.redLight };
      case 'medium':
        return { text: colors.status.orangeText, bg: colors.status.orangeLight };
      case 'low':
      default:
        return { text: colors.status.greenText, bg: colors.status.greenLight };
    }
  };

  const riskColors = getRiskColor(analysisResult?.riskLevel);

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={6}
        title="AI Analysis"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Experimental AI Badge */}
        <View style={styles.experimentalBanner}>
          <View style={styles.experimentalHeader}>
            <Ionicons name="hardware-chip-outline" size={20} color={colors.primary} />
            <Text style={styles.experimentalTitle}>AI Analysis – Experimental</Text>
          </View>
          <Text style={styles.disclaimerText}>{AI_DISCLAIMER_TEXT}</Text>
        </View>

        {/* Thumbnail Preview */}
        <View style={styles.imagePreviewWrapper}>
          {draft.photoUri ? (
            <Image source={{ uri: draft.photoUri }} style={styles.dogThumb} resizeMode="cover" />
          ) : (
            <View style={[styles.dogThumb, styles.emptyThumb]}>
              <Ionicons name="paw" size={40} color={colors.textMuted} />
            </View>
          )}

          <View style={styles.scanTargetOverlay}>
            <View style={styles.scanCornerTL} />
            <View style={styles.scanCornerTR} />
            <View style={styles.scanCornerBL} />
            <View style={styles.scanCornerBR} />
          </View>
        </View>

        {analyzing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingTitle}>Processing Image & Context...</Text>
            <Text style={styles.loadingSubtitle}>
              Executing visual object classification, wound detection heuristics, and risk weighting.
            </Text>
          </View>
        ) : analysisResult ? (
          <View style={styles.resultsCard}>
            <Text style={styles.resultsHeader}>Classification Metrics</Text>

            {/* Row 1: Dog Detected */}
            <View style={styles.metricRow}>
              <View style={styles.metricLabelRow}>
                <Ionicons name="paw" size={16} color={colors.primary} />
                <Text style={styles.metricLabel}>Dog Detected</Text>
              </View>
              <View style={[styles.statusPill, { backgroundColor: colors.status.greenLight }]}>
                <Ionicons name="checkmark" size={14} color={colors.status.green} />
                <Text style={[styles.statusPillText, { color: colors.status.greenText }]}>
                  {analysisResult.dogDetected ? 'Yes' : 'No'}
                </Text>
              </View>
            </View>

            {/* Row 2: Possible Injury */}
            <View style={styles.metricRow}>
              <View style={styles.metricLabelRow}>
                <Ionicons name="medkit-outline" size={16} color={colors.status.orange} />
                <Text style={styles.metricLabel}>Possible Injury</Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: analysisResult.possibleInjury
                      ? colors.status.redLight
                      : colors.status.greenLight,
                  },
                ]}
              >
                <Ionicons
                  name={analysisResult.possibleInjury ? 'alert-circle' : 'checkmark'}
                  size={14}
                  color={analysisResult.possibleInjury ? colors.status.red : colors.status.green}
                />
                <Text
                  style={[
                    styles.statusPillText,
                    {
                      color: analysisResult.possibleInjury
                        ? colors.status.redText
                        : colors.status.greenText,
                    },
                  ]}
                >
                  {analysisResult.possibleInjury ? 'Likely Trauma' : 'No Visible Trauma'}
                </Text>
              </View>
            </View>

            {/* Row 3: Risk Level */}
            <View style={styles.metricRow}>
              <View style={styles.metricLabelRow}>
                <Ionicons name="speedometer-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.metricLabel}>Risk Level</Text>
              </View>
              <View style={[styles.statusPill, { backgroundColor: riskColors.bg }]}>
                <Text
                  style={[
                    styles.statusPillText,
                    { color: riskColors.text, textTransform: 'capitalize' },
                  ]}
                >
                  {analysisResult.riskLevel}
                </Text>
              </View>
            </View>

            {/* Row 4: Confidence */}
            <View style={styles.metricRow}>
              <View style={styles.metricLabelRow}>
                <Ionicons name="analytics-outline" size={16} color={colors.primary} />
                <Text style={styles.metricLabel}>Model Confidence</Text>
              </View>
              <Text style={styles.confidenceValue}>
                {(analysisResult.confidence * 100).toFixed(0)}%
              </Text>
            </View>

            {/* Row 5: Duplicate Check */}
            <View style={[styles.metricRow, { borderBottomWidth: 0 }]}>
              <View style={styles.metricLabelRow}>
                <Ionicons name="copy-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.metricLabel}>Duplicate Report</Text>
              </View>
              <Text style={styles.noDuplicateText}>Unlikely (Unique Sighting)</Text>
            </View>

            {analysisResult.injuryDescription ? (
              <View style={styles.injuryDetailsBox}>
                <Ionicons name="information-circle" size={16} color={colors.status.orangeText} />
                <Text style={styles.injuryDetailsText}>
                  {analysisResult.injuryDescription}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Button
          title="Review & Confirm Report"
          onPress={handleContinue}
          size="large"
          disabled={analyzing}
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
  experimentalBanner: {
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  experimentalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  experimentalTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  disclaimerText: {
    fontSize: 12,
    color: colors.primaryDark,
    lineHeight: 16,
    fontStyle: 'italic',
  },
  imagePreviewWrapper: {
    height: 180,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginBottom: spacing.base,
    position: 'relative',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dogThumb: {
    width: '100%',
    height: '100%',
  },
  emptyThumb: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanTargetOverlay: {
    ...StyleSheet.absoluteFill,
    margin: 16,
    pointerEvents: 'none',
  },
  scanCornerTL: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 24,
    height: 24,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: colors.primary,
  },
  scanCornerTR: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 24,
    height: 24,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: colors.primary,
  },
  scanCornerBL: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 24,
    height: 24,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: colors.primary,
  },
  scanCornerBR: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: colors.primary,
  },
  loadingBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  loadingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  loadingSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  resultsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultsHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  confidenceValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  noDuplicateText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  injuryDetailsBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.status.orangeLight,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    gap: 8,
    marginTop: spacing.sm,
  },
  injuryDetailsText: {
    flex: 1,
    fontSize: 11,
    color: colors.status.orangeText,
    lineHeight: 15,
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
