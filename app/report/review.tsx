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
} from '../../src/utils/formatters';
import { isRawCoordinates } from '../../src/services/location/locationService';

export default function ReportReviewStep() {
  const router = useRouter();
  const { draft, resetDraft } = useReportDraft();
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrorMsg('');

    try {
      // 1. Upload photo to storage if needed
      let photoUrl = draft.photoUri;
      if (photoUrl) {
        photoUrl = await uploadImage(
          draft.photoUri,
          `reports/${Date.now()}_dog_photo.jpg`
        );
      }

      // 2. Persist to Firestore / Local store
      const finalAddress =
        draft.address && !isRawCoordinates(draft.address)
          ? draft.address
          : `Live GPS Incident Zone (${draft.latitude.toFixed(4)}° N, ${draft.longitude.toFixed(4)}° E)`;

      const newReport = await createReport({
        reportedBy: user?.uid || 'anonymous-citizen',
        reporterName: user?.name || 'Community Citizen',
        reporterPhone: user?.phone || '',
        photoUrl,
        latitude: draft.latitude,
        longitude: draft.longitude,
        address: finalAddress,
        reportType: draft.reportType,
        priority: draft.priority,
        dogDetails: draft.dogDetails,
        aiAnalysis: draft.aiAnalysis,
        description: draft.description,
      });

      // Clear draft
      resetDraft();

      // Navigate to success screen with report ID
      router.replace({
        pathname: '/report/success',
        params: {
          reportId: newReport.reportId,
          reportType: newReport.reportType,
          address: newReport.address,
        },
      });
    } catch (e: any) {
      setErrorMsg('Failed to submit report: ' + (e.message || 'Unknown error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={7}
        title="Review & Confirm"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.instruction}>
          Please verify all incident parameters before dispatching this report to municipal responders.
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
              {draft.dogDetails.approximateAge} • {draft.dogDetails.gender} • {draft.dogDetails.size}
            </Text>
          </View>
        </View>

        {/* Location Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="location" size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Incident Location</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/report/location')}>
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.sectionValue}>
            {draft.address && !isRawCoordinates(draft.address)
              ? draft.address
              : `Live GPS Incident Zone (${draft.latitude.toFixed(4)}° N, ${draft.longitude.toFixed(4)}° E)`}
          </Text>
          <Text style={styles.gpsCoordsText}>
            GPS: {draft.latitude.toFixed(4)}° N, {draft.longitude.toFixed(4)}° E
          </Text>
        </View>

        {/* Dog Details Section */}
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
              <Text style={styles.detailLabel}>Color</Text>
              <Text style={styles.detailVal}>{draft.dogDetails.color || 'Unspecified'}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Count</Text>
              <Text style={styles.detailVal}>{draft.dogDetails.numberOfDogs} dog(s)</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Injury</Text>
              <Text
                style={[
                  styles.detailVal,
                  draft.dogDetails.visibleInjury && { color: colors.status.red, fontWeight: '700' },
                ]}
              >
                {draft.dogDetails.visibleInjury ? 'Yes (Visible)' : 'None'}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Sterilized</Text>
              <Text style={styles.detailVal}>
                {draft.dogDetails.sterilizationStatus ? 'Ear Notched' : 'Unknown'}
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

        {/* AI Analysis Summary */}
        {draft.aiAnalysis && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="hardware-chip" size={18} color={colors.primary} />
                <Text style={styles.sectionTitle}>AI Preliminary Scan</Text>
              </View>
              <View style={styles.experimentalSmallBadge}>
                <Text style={styles.experimentalSmallText}>Experimental</Text>
              </View>
            </View>
            <View style={styles.aiSummaryRow}>
              <Text style={styles.aiSummaryItem}>
                Dog Detected: <Text style={styles.boldVal}>Yes</Text>
              </Text>
              <Text style={styles.aiSummaryItem}>
                Confidence: <Text style={styles.boldVal}>{(draft.aiAnalysis.confidence * 100).toFixed(0)}%</Text>
              </Text>
            </View>
            <Text style={styles.aiSummaryItem}>
              Trauma Detected:{' '}
              <Text style={[styles.boldVal, draft.aiAnalysis.possibleInjury && { color: colors.status.red }]}>
                {draft.aiAnalysis.possibleInjury ? 'Possible Trauma Flagged' : 'No Visible Trauma'}
              </Text>
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Button
          title="Submit Report"
          onPress={handleSubmit}
          loading={submitting}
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
  gpsCoordsText: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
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
  experimentalSmallBadge: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  experimentalSmallText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  aiSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  aiSummaryItem: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  boldVal: {
    fontWeight: '700',
    color: colors.textPrimary,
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
