import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { StatusBadge } from '../../src/components/StatusBadge';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { createReport } from '../../src/services/reports/reportService';
import { uploadImage } from '../../src/services/storage/storageService';
import {
  getPriorityLabel,
  getReportTypeLabel,
  formatConfidencePct,
} from '../../src/utils/formatters';
import { isRawCoordinates } from '../../src/services/location/locationService';
import { AI_DISCLAIMER_TEXT } from '../../src/services/ai/aiTypes';

export default function ReportReviewStep() {
  const router = useRouter();
  const { draft, resetDraft } = useReportDraft();
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const getLocationSourceLabel = (src?: string) => {
    switch (src) {
      case 'capture_gps':
        return 'Camera Capture GPS (Device)';
      case 'address_search':
        return 'Worldwide Address Search';
      case 'manual_map':
        return 'Interactive GIS Map Pin';
      case 'exif_metadata':
        return 'Photo EXIF Geotag';
      default:
        return 'User-Verified Coordinates';
    }
  };

  const handleSubmit = async () => {
    // Prevent duplicate submissions
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg('');

    try {
      // 1. Upload photo to cloud storage if needed
      let photoUrl = draft.photoUri;
      if (photoUrl && (photoUrl.startsWith('file://') || photoUrl.startsWith('data:'))) {
        try {
          photoUrl = await uploadImage(
            draft.photoUri,
            `reports/${Date.now()}_dog_photo.jpg`
          );
        } catch (uploadErr) {
          console.warn('Storage upload fallback to local URI:', uploadErr);
        }
      }

      // 2. Format final address
      const finalAddress =
        draft.address && !isRawCoordinates(draft.address)
          ? draft.address
          : `Incident Coordinates (${draft.latitude.toFixed(4)}° N, ${draft.longitude.toFixed(4)}° E)`;

      // 3. Create full persistent report with side-by-side AI vs Confirmed telemetry
      const newReport = await createReport({
        reportedBy: user?.uid || 'anonymous-citizen',
        reporterName: user?.name || 'Community Citizen',
        reporterPhone: user?.phone || '',
        photoUrl,
        latitude: draft.latitude,
        longitude: draft.longitude,
        address: finalAddress,
        locationSource: draft.locationSource || 'manual_map',
        locationConfirmationStatus: draft.locationConfirmationStatus || 'confirmed',
        sightingTimestamp: draft.sightingTimestamp || new Date().toISOString(),
        reportType: draft.reportType,
        priority: draft.priority,
        dogDetails: draft.dogDetails,
        aiAnalysis: draft.aiAnalysis,
        originalAiPredictions: draft.originalAiPredictions,
        confirmedAttributes: draft.confirmedAttributes,
        corrections: draft.corrections,
        modelVersion: draft.aiAnalysis?.model_version || '1.0.0',
        description: draft.description,
      });

      // Clear draft context
      resetDraft();

      // Navigate to success screen
      router.replace({
        pathname: '/report/success',
        params: {
          reportId: newReport.reportId,
          reportType: newReport.reportType,
          address: newReport.address,
        },
      });
    } catch (e: any) {
      setErrorMsg('Failed to submit report: ' + (e.message || 'Unknown network error. Please retry.'));
    } finally {
      setSubmitting(false);
    }
  };

  const originalBreed = draft.originalAiPredictions?.breed;
  const originalAge = draft.originalAiPredictions?.age_group;
  const originalCoat = draft.originalAiPredictions?.coat_colour;
  const confirmedBreed = draft.confirmedAttributes?.breed || draft.dogDetails.breed || 'Unspecified';
  const confirmedAge = draft.confirmedAttributes?.ageGroup || draft.dogDetails.approximateAge || 'Unspecified';
  const confirmedCoat = draft.confirmedAttributes?.coatColour || draft.dogDetails.color || 'Unspecified';

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={7}
        title="Review & Confirm"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.instruction}>
          Please verify all incident and canine parameters before dispatching this report to municipal responders.
        </Text>

        {errorMsg ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* Dog Photo & Quick Badges */}
        <View style={styles.photoSummaryCard}>
          {draft.photoUri ? (
            <Image source={{ uri: draft.photoUri }} style={styles.summaryImage} resizeMode="cover" />
          ) : (
            <View style={[styles.summaryImage, styles.placeholder]}>
              <Ionicons name="paw" size={40} color={colors.textMuted} />
            </View>
          )}

          <View style={styles.photoSummaryContent}>
            <View style={styles.badgesRow}>
              <StatusBadge
                label={getReportTypeLabel(draft.reportType)}
                tone="blue"
                size="small"
              />
              <StatusBadge
                label={getPriorityLabel(draft.priority)}
                tone={draft.priority === 'emergency' || draft.priority === 'high' ? 'red' : 'orange'}
                size="small"
              />
            </View>

            <Text style={styles.photoSummaryTitle}>
              {draft.dogDetails.nickname ? `Dog: "${draft.dogDetails.nickname}"` : 'Unregistered Street Dog'}
            </Text>
            <Text style={styles.photoSummarySub}>
              {confirmedBreed} • {confirmedAge} • {draft.dogDetails.gender}
            </Text>
          </View>
        </View>

        {/* 1. Incident Location & Timestamp Card */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="location" size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Sighting Location & Origin</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/report/location')}>
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionValue}>
            {draft.address && !isRawCoordinates(draft.address)
              ? draft.address
              : `Incident Coordinates (${draft.latitude.toFixed(4)}° N, ${draft.longitude.toFixed(4)}° E)`}
          </Text>

          <View style={styles.locationMetaRow}>
            <View style={styles.metaBadge}>
              <Ionicons name="compass-outline" size={12} color={colors.textMuted} />
              <Text style={styles.metaBadgeText}>
                GPS: {draft.latitude.toFixed(4)}°, {draft.longitude.toFixed(4)}°
              </Text>
            </View>
            <View style={[styles.metaBadge, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
              <Ionicons name="shield-checkmark" size={12} color="#16A34A" />
              <Text style={[styles.metaBadgeText, { color: '#16A34A', fontWeight: '700' }]}>
                {getLocationSourceLabel(draft.locationSource)}
              </Text>
            </View>
          </View>

          {draft.sightingTimestamp && (
            <Text style={styles.timestampText}>
              Sighting Time: {new Date(draft.sightingTimestamp).toLocaleString()}
            </Text>
          )}
        </View>

        {/* 2. Side-by-Side Dog Attributes: AI Predicted vs User Confirmed */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="hardware-chip-outline" size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>AI Predictions vs Verified Attributes</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/report/details')}>
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.comparisonSub}>
            Automated visual AI outputs tracked alongside your verified values:
          </Text>

          {/* Table / Comparison List */}
          <View style={styles.comparisonTable}>
            {/* Breed Row */}
            <View style={styles.comparisonRow}>
              <View style={styles.comparisonColLeft}>
                <Text style={styles.comparisonLabel}>Breed / Type</Text>
                <Text style={styles.aiValText}>
                  AI: {originalBreed
                    ? `${originalBreed.label}${originalBreed.confidence > 0 ? ` (${formatConfidencePct(originalBreed.confidence)}%)` : ''}`
                    : 'N/A'}
                </Text>
                {(draft.dogDetails.breedType === 'mixed_breed' && (draft.dogDetails.parentBreeds?.length || 0) > 0) ? (
                  <Text style={styles.aiValText}>
                    Parents: {draft.dogDetails.parentBreeds!.join(' × ')}
                  </Text>
                ) : draft.dogDetails.breedType === 'mixed_breed' ? (
                  <Text style={styles.aiValText}>Type: Mixed Breed</Text>
                ) : draft.dogDetails.breedType === 'unknown' ? (
                  <Text style={styles.aiValText}>Type: Unknown / Uncertain</Text>
                ) : null}
              </View>
              <View style={styles.comparisonColRight}>
                <View style={styles.confirmedValRow}>
                  <Text style={styles.confirmedValText}>{confirmedBreed}</Text>
                  <View style={[styles.corrPill, draft.corrections?.breedCorrected ? styles.corrPillEdited : styles.corrPillAi]}>
                    <Text style={[styles.corrPillText, draft.corrections?.breedCorrected ? styles.corrPillTextEdited : styles.corrPillTextAi]}>
                      {draft.corrections?.breedCorrected ? 'Corrected' : 'Kept AI'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Age Group Row */}
            <View style={styles.comparisonRow}>
              <View style={styles.comparisonColLeft}>
                <Text style={styles.comparisonLabel}>Age Group</Text>
                <Text style={styles.aiValText}>
                  AI: {originalAge ? `${originalAge.label} (${(originalAge.confidence * 100).toFixed(0)}%)` : 'N/A'}
                </Text>
              </View>
              <View style={styles.comparisonColRight}>
                <View style={styles.confirmedValRow}>
                  <Text style={styles.confirmedValText}>{confirmedAge}</Text>
                  <View style={[styles.corrPill, draft.corrections?.ageGroupCorrected ? styles.corrPillEdited : styles.corrPillAi]}>
                    <Text style={[styles.corrPillText, draft.corrections?.ageGroupCorrected ? styles.corrPillTextEdited : styles.corrPillTextAi]}>
                      {draft.corrections?.ageGroupCorrected ? 'Corrected' : 'Kept AI'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Coat Colour Row */}
            <View style={styles.comparisonRow}>
              <View style={styles.comparisonColLeft}>
                <Text style={styles.comparisonLabel}>Coat Colour</Text>
                <Text style={styles.aiValText}>
                  AI: {originalCoat ? `${originalCoat.label} (${(originalCoat.confidence * 100).toFixed(0)}%)` : 'N/A'}
                </Text>
              </View>
              <View style={styles.comparisonColRight}>
                <View style={styles.confirmedValRow}>
                  <Text style={styles.confirmedValText}>
                    {confirmedCoat}
                    {draft.confirmedAttributes?.markings ? ` (${draft.confirmedAttributes.markings})` : ''}
                  </Text>
                  <View style={[styles.corrPill, draft.corrections?.coatColourCorrected ? styles.corrPillEdited : styles.corrPillAi]}>
                    <Text style={[styles.corrPillText, draft.corrections?.coatColourCorrected ? styles.corrPillTextEdited : styles.corrPillTextAi]}>
                      {draft.corrections?.coatColourCorrected ? 'Corrected' : 'Kept AI'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Visible Injury Row */}
            <View style={styles.comparisonRow}>
              <View style={styles.comparisonColLeft}>
                <Text style={styles.comparisonLabel}>Injury / Trauma</Text>
                <Text style={styles.aiValText}>
                  AI: {draft.aiAnalysis?.possibleInjury ? 'Trauma Flagged' : 'No Trauma Detected'}
                </Text>
              </View>
              <View style={styles.comparisonColRight}>
                <Text
                  style={[
                    styles.confirmedValText,
                    draft.dogDetails.visibleInjury && { color: colors.status.red, fontWeight: '700' },
                  ]}
                >
                  {draft.dogDetails.visibleInjury ? 'Visible Injury' : 'None Reported'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* 3. Physical Attributes & Behavior Grid */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="paw" size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Physical Attributes & Health</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/report/details')}>
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.detailGrid}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Size</Text>
              <Text style={styles.detailVal}>{draft.dogDetails.size}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Gender</Text>
              <Text style={styles.detailVal}>{draft.dogDetails.gender}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Count</Text>
              <Text style={styles.detailVal}>{draft.dogDetails.numberOfDogs} dog(s)</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Ear Notched (ABC)</Text>
              <Text style={styles.detailVal}>
                {draft.dogDetails.sterilizationStatus ? 'Yes (Sterilized)' : 'Unknown'}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Vaccine Collar/Tag</Text>
              <Text style={styles.detailVal}>
                {draft.dogDetails.vaccinationTagVisible ? 'Visible' : 'Not Visible'}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Behavior</Text>
              <Text style={styles.detailVal}>{draft.dogDetails.behavior}</Text>
            </View>
          </View>

          {draft.description ? (
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>Reporter Notes:</Text>
              <Text style={styles.notesText}>{draft.description}</Text>
            </View>
          ) : null}
        </View>

        {/* AI Disclaimer Card */}
        <View style={styles.disclaimerCard}>
          <Ionicons name="information-circle-outline" size={16} color="#0369A1" />
          <Text style={styles.disclaimerText}>{AI_DISCLAIMER_TEXT}</Text>
        </View>
      </ScrollView>

      {/* Footer CTA with duplicate prevention */}
      <View style={styles.footer}>
        <Button
          title={submitting ? 'Submitting Report...' : 'Submit Report'}
          onPress={handleSubmit}
          loading={submitting}
          disabled={submitting}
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
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.redLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.base,
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    color: colors.status.redText,
    flex: 1,
  },
  photoSummaryCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
  },
  summaryImage: {
    width: '100%',
    height: 180,
    backgroundColor: colors.surfaceSubtle,
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoSummaryContent: {
    padding: spacing.md,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  photoSummaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  photoSummarySub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  editText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  sectionValue: {
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  locationMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  metaBadgeText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  timestampText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 8,
  },
  comparisonSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 10,
  },
  comparisonTable: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  comparisonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceSubtle,
  },
  comparisonColLeft: {
    flex: 1,
  },
  comparisonLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  aiValText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  comparisonColRight: {
    alignItems: 'flex-end',
  },
  confirmedValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  confirmedValText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  corrPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  corrPillText: {
    fontSize: 9,
    fontWeight: '700',
  },
  corrPillAi: {
    backgroundColor: colors.primaryMuted,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  corrPillTextAi: {
    color: colors.primaryDark,
  },
  corrPillEdited: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
  },
  corrPillTextEdited: {
    color: '#92400E',
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailItem: {
    width: '46%',
  },
  detailLabel: {
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  notesBox: {
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.md,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  notesText: {
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 2,
    lineHeight: 18,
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
    marginTop: 4,
    marginBottom: spacing.base,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 11,
    color: '#0369A1',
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
