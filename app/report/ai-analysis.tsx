import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { aiService, AI_DISCLAIMER_TEXT } from '../../src/services/ai/aiService';
import { AIAnalysisResult } from '../../src/types';
import { formatConfidencePct } from '../../src/utils/formatters';

export default function ReportAIAnalysisStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const [analyzing, setAnalyzing] = useState<boolean>(true);
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(
    draft.aiAnalysis || null
  );

  // Editable attributes allowing citizen confirmation
  const [confirmedBreed, setConfirmedBreed] = useState<string>('');
  const [confirmedAge, setConfirmedAge] = useState<string>('');
  const [confirmedColor, setConfirmedColor] = useState<string>('');
  const [confirmedInjury, setConfirmedInjury] = useState<boolean>(false);

  useEffect(() => {
    async function runAnalysis() {
      if (draft.aiAnalysis) {
        setAnalyzing(false);
        setConfirmedBreed(draft.aiAnalysis.breed?.label || 'Indian Pariah Dog / mixed breed');
        setConfirmedAge(draft.aiAnalysis.age_group?.label || 'Adult');
        setConfirmedColor(draft.aiAnalysis.coat_colour?.label || 'Brown and white');
        setConfirmedInjury(draft.aiAnalysis.possibleInjury);
        return;
      }

      setAnalyzing(true);
      try {
        const result = await aiService.analyzeDogImage(draft.photoUri, {
          description: draft.description,
          reportType: draft.reportType,
        });
        setAnalysisResult(result);
        setConfirmedBreed(result.breed?.label || 'Indian Pariah Dog / mixed breed');
        setConfirmedAge(result.age_group?.label || 'Adult');
        setConfirmedColor(result.coat_colour?.label || 'Brown and white');
        setConfirmedInjury(result.possibleInjury);

        updateDraft({
          aiAnalysis: result,
          dogDetails: {
            ...draft.dogDetails,
            color: result.coat_colour?.label || draft.dogDetails.color,
            approximateAge: result.age_group?.label || draft.dogDetails.approximateAge,
            visibleInjury: result.possibleInjury,
          },
        });
      } catch (err) {
        console.warn('AI analysis execution error:', err);
      } finally {
        setAnalyzing(false);
      }
    }

    runAnalysis();
  }, []);

  const handleContinue = () => {
    // Sync confirmed user edits back to draft details
    updateDraft({
      dogDetails: {
        ...draft.dogDetails,
        color: confirmedColor,
        approximateAge: confirmedAge,
        visibleInjury: confirmedInjury,
      },
    });
    router.push('/report/review');
  };

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={6}
        title="AI Vision Screening"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Model Pipeline Banner */}
        <View style={styles.experimentalBanner}>
          <View style={styles.bannerTopRow}>
            <View style={styles.bannerTitleRow}>
              <Ionicons name="hardware-chip-outline" size={18} color={colors.primaryLight} />
              <Text style={styles.experimentalTitle}>AI Computer Vision Screening</Text>
            </View>
            <View style={[styles.modelBadge, analysisResult?.isMock ? styles.mockBadge : styles.liveBadge]}>
              <View style={[styles.badgeDot, analysisResult?.isMock ? styles.dotOrange : styles.dotGreen]} />
              <Text style={styles.modelBadgeText}>
                {analysisResult?.model_version?.includes('gemini') ? 'Gemini Cloud Vision' : analysisResult?.isMock ? 'Development Model' : 'FastAPI CV Engine'}
              </Text>
            </View>
          </View>
          <Text style={styles.disclaimerText}>{AI_DISCLAIMER_TEXT}</Text>
        </View>

        {/* Thumbnail Preview with Scanner HUD */}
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
            <Text style={styles.loadingTitle}>Processing Image & Extracting Traits...</Text>
            <Text style={styles.loadingSubtitle}>
              Executing phenotypic breed estimation, coat color histogram extraction, and visible wound triage.
            </Text>
          </View>
        ) : analysisResult ? (
          <View style={styles.resultsContainer}>
            {/* Section 1: Estimated Breed */}
            <View style={styles.attributeCard}>
              <View style={styles.attributeHeader}>
                <View style={styles.attributeTitleRow}>
                  <Ionicons name="paw" size={17} color={colors.primaryLight} />
                  <Text style={styles.attributeName}>Likely Breed / Type Estimate</Text>
                </View>
                <View style={styles.confidencePill}>
                  <Text style={styles.confidenceText}>
                    {formatConfidencePct(analysisResult.breed?.confidence, 80)}% Match
                  </Text>
                </View>
              </View>

              <Text style={styles.predictedValue}>{analysisResult.breed?.label}</Text>
              {analysisResult.breed?.notes ? (
                <Text style={styles.notesText}>{analysisResult.breed.notes}</Text>
              ) : null}

              <Text style={styles.chipSelectionLabel}>Confirm or Select Type:</Text>
              <View style={styles.chipsRow}>
                {['Indian Pariah Dog / mixed breed', 'Indie Cross', 'Hound Mix', 'Unknown'].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setConfirmedBreed(opt)}
                    style={[styles.chip, confirmedBreed === opt && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, confirmedBreed === opt && styles.chipTextActive]}>
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Section 2: Estimated Life Stage */}
            <View style={styles.attributeCard}>
              <View style={styles.attributeHeader}>
                <View style={styles.attributeTitleRow}>
                  <Ionicons name="hourglass-outline" size={17} color={colors.accentSapphire} />
                  <Text style={styles.attributeName}>Age Group Estimation</Text>
                </View>
                <View style={styles.confidencePill}>
                  <Text style={styles.confidenceText}>
                    {formatConfidencePct(analysisResult.age_group?.confidence, 75)}% Match
                  </Text>
                </View>
              </View>

              <Text style={styles.predictedValue}>{analysisResult.age_group?.label}</Text>
              {analysisResult.age_group?.notes ? (
                <Text style={styles.notesText}>{analysisResult.age_group.notes}</Text>
              ) : null}

              <Text style={styles.chipSelectionLabel}>Confirm Life Stage:</Text>
              <View style={styles.chipsRow}>
                {['Puppy', 'Young', 'Adult', 'Senior', 'Unknown'].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setConfirmedAge(opt)}
                    style={[styles.chip, confirmedAge === opt && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, confirmedAge === opt && styles.chipTextActive]}>
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Section 3: Coat Color */}
            <View style={styles.attributeCard}>
              <View style={styles.attributeHeader}>
                <View style={styles.attributeTitleRow}>
                  <Ionicons name="color-palette-outline" size={17} color={colors.accentGold} />
                  <Text style={styles.attributeName}>Coat Color Classification</Text>
                </View>
                <View style={styles.confidencePill}>
                  <Text style={styles.confidenceText}>
                    {formatConfidencePct(analysisResult.coat_colour?.confidence, 90)}% Match
                  </Text>
                </View>
              </View>

              <Text style={styles.predictedValue}>{analysisResult.coat_colour?.label}</Text>
              {analysisResult.coat_colour?.notes ? (
                <Text style={styles.notesText}>{analysisResult.coat_colour.notes}</Text>
              ) : null}

              <Text style={styles.chipSelectionLabel}>Confirm Dominant Color:</Text>
              <View style={styles.chipsRow}>
                {['Brown and white', 'Black', 'White', 'Golden', 'Grey', 'Mixed', 'Other'].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setConfirmedColor(opt)}
                    style={[styles.chip, confirmedColor === opt && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, confirmedColor === opt && styles.chipTextActive]}>
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Section 4: Visible Trauma Triage */}
            <View style={styles.attributeCard}>
              <View style={styles.attributeHeader}>
                <View style={styles.attributeTitleRow}>
                  <Ionicons
                    name="medkit-outline"
                    size={17}
                    color={analysisResult.possibleInjury ? colors.status.red : colors.status.green}
                  />
                  <Text style={styles.attributeName}>Visible Trauma Screening</Text>
                </View>
                <View
                  style={[
                    styles.statusBadgePill,
                    {
                      backgroundColor: analysisResult.possibleInjury
                        ? colors.status.redLight
                        : colors.status.greenLight,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color: analysisResult.possibleInjury
                          ? colors.status.redText
                          : colors.status.greenText,
                      },
                    ]}
                  >
                    {analysisResult.visible_injury?.label || (analysisResult.possibleInjury ? 'Needs manual review' : 'No obvious trauma')}
                  </Text>
                </View>
              </View>

              {analysisResult.visible_injury?.notes ? (
                <Text style={styles.notesText}>{analysisResult.visible_injury.notes}</Text>
              ) : null}

              <TouchableOpacity
                onPress={() => setConfirmedInjury(!confirmedInjury)}
                style={[styles.injuryConfirmRow, confirmedInjury && styles.injuryConfirmRowActive]}
              >
                <Ionicons
                  name={confirmedInjury ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={confirmedInjury ? colors.status.red : colors.textMuted}
                />
                <Text style={styles.injuryConfirmText}>
                  Reporter confirms visible injury or trauma requiring rescue attention
                </Text>
              </TouchableOpacity>
            </View>

            {/* Section 5: Image Quality Report */}
            {analysisResult.image_quality ? (
              <View style={styles.qualityCard}>
                <View style={styles.qualityHeader}>
                  <Ionicons name="sparkles-outline" size={16} color={colors.primaryLight} />
                  <Text style={styles.qualityTitle}>Image Quality Telemetry</Text>
                </View>
                <View style={styles.qualityRow}>
                  <Text style={styles.qualityItem}>
                    Lighting:{' '}
                    <Text style={{ fontWeight: '700', color: colors.textPrimary, textTransform: 'capitalize' }}>
                      {analysisResult.image_quality.lighting}
                    </Text>
                  </Text>
                  <Text style={styles.qualityItem}>
                    Clarity:{' '}
                    <Text style={{ fontWeight: '700', color: colors.textPrimary }}>
                      {analysisResult.image_quality.is_acceptable ? 'Sufficient' : 'Sub-optimal'}
                    </Text>
                  </Text>
                </View>
                {analysisResult.image_quality.warnings.map((w, idx) => (
                  <Text key={idx} style={styles.warningText}>
                    ⚠️ {w}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Button
          title="Confirm Traits & Proceed to Review"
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
    paddingBottom: 95,
  },
  experimentalBanner: {
    backgroundColor: colors.surface,
    borderWidth: 1.2,
    borderColor: colors.borderGlow,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  bannerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  bannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  experimentalTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    gap: 5,
    borderWidth: 1,
  },
  liveBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  mockBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotGreen: {
    backgroundColor: colors.status.green,
  },
  dotOrange: {
    backgroundColor: colors.status.orange,
  },
  modelBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  disclaimerText: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  imagePreviewWrapper: {
    height: 190,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: spacing.base,
    borderWidth: 1.2,
    borderColor: colors.border,
  },
  dogThumb: {
    width: '100%',
    height: '100%',
  },
  emptyThumb: {
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanTargetOverlay: {
    position: 'absolute',
    top: 15,
    left: 15,
    right: 15,
    bottom: 15,
  },
  scanCornerTL: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 20,
    height: 20,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderColor: colors.primaryLight,
  },
  scanCornerTR: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 20,
    height: 20,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: colors.primaryLight,
  },
  scanCornerBL: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 20,
    height: 20,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderColor: colors.primaryLight,
  },
  scanCornerBR: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderColor: colors.primaryLight,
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
    marginBottom: 4,
  },
  loadingSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  resultsContainer: {
    gap: 12,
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
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  confidencePill: {
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  confidenceText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  predictedValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 3,
  },
  notesText: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 15,
    marginBottom: 8,
  },
  chipSelectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 4,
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
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  statusBadgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  injuryConfirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  injuryConfirmRowActive: {
    borderColor: colors.status.red,
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
  },
  injuryConfirmText: {
    fontSize: 12,
    color: colors.textPrimary,
    flex: 1,
    fontWeight: '500',
  },
  qualityCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  qualityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  qualityTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryLight,
    textTransform: 'uppercase',
  },
  qualityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  qualityItem: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  warningText: {
    fontSize: 11,
    color: colors.status.orangeText,
    marginTop: 4,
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
