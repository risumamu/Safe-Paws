import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Report } from '../../../src/types';
import { getReportById } from '../../../src/services/reports/reportService';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { StatusBadge } from '../../../src/components/StatusBadge';
import {
  formatDate,
  formatDateTime,
  getPriorityLabel,
  getReportTypeLabel,
  getStatusLabel,
} from '../../../src/utils/formatters';
import { isRawCoordinates } from '../../../src/services/location/locationService';

export default function ReportDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        const found = await getReportById(id);
        setReport(found);
      } catch (e) {
        console.warn('Error loading report details:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading report details...</Text>
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.textMuted} />
        <Text style={styles.errorTitle}>Report Not Found</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Return to Reports</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.topBackBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.topTitleContainer}>
          <Text style={styles.topReportId}>{report.reportId}</Text>
          <Text style={styles.topDate}>{formatDate(report.createdAt)}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Photo Header */}
        <View style={styles.imageContainer}>
          {report.photoUrl ? (
            <Image source={{ uri: report.photoUrl }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]}>
              <Ionicons name="paw" size={48} color={colors.textMuted} />
            </View>
          )}

          <View style={styles.badgesOverlay}>
            <StatusBadge
              label={getReportTypeLabel(report.reportType)}
              tone="blue"
              size="medium"
            />
            <StatusBadge
              label={getPriorityLabel(report.priority)}
              tone={report.priority === 'emergency' || report.priority === 'high' ? 'red' : 'orange'}
              size="medium"
            />
          </View>
        </View>

        {/* NGO Verification Proof Card */}
        {(report.arrivalPhotoUrl || report.treatmentPhotoUrl || report.status === 'resolved') && (
          <View style={styles.verifiedProofCard}>
            <View style={styles.proofHeaderRow}>
              <View style={styles.proofBadgeCircle}>
                <Ionicons name="shield-checkmark" size={24} color="#10B981" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <View style={styles.proofTagRow}>
                  <Text style={styles.proofTagText}>
                    {report.status === 'resolved'
                      ? '✓ RESCUE & TREATMENT VERIFIED'
                      : '📍 RESCUER ON-SITE PROOF'}
                  </Text>
                </View>
                <Text style={styles.proofTitle}>
                  {report.status === 'resolved'
                    ? 'Treatment Completed & Verified'
                    : 'Rescue Squad Reached Location'}
                </Text>
                <Text style={styles.proofSub}>
                  Verified by {report.assignedNgo || report.rescuedByNgo || 'Blue Cross Society'} • Rescuer: {report.rescuerName || 'Field Rescue Unit'}
                </Text>
              </View>
            </View>

            {/* Visual Photo Progression Showcase */}
            <Text style={styles.proofSectionTitle}>Visual Photographic Proof</Text>
            <View style={styles.photosShowcaseRow}>
              {/* Photo 1: Citizen Original Sighting */}
              <TouchableOpacity
                style={styles.photoItemCard}
                onPress={() => setPreviewPhotoUrl(report.photoUrl)}
              >
                <Image source={{ uri: report.photoUrl }} style={styles.photoItemImage} />
                <View style={styles.photoLabelBar}>
                  <Text style={styles.photoLabelText}>1. Sighting (Before)</Text>
                </View>
              </TouchableOpacity>

              {/* Photo 2: On-Site Arrival */}
              {report.arrivalPhotoUrl ? (
                <TouchableOpacity
                  style={styles.photoItemCard}
                  onPress={() => setPreviewPhotoUrl(report.arrivalPhotoUrl || null)}
                >
                  <Image source={{ uri: report.arrivalPhotoUrl }} style={styles.photoItemImage} />
                  <View style={[styles.photoLabelBar, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.photoLabelText, { color: '#FFFFFF' }]}>2. Location Reached</Text>
                  </View>
                </TouchableOpacity>
              ) : (
                <View style={[styles.photoItemCard, styles.photoItemPending]}>
                  <Ionicons name="location-outline" size={24} color={colors.textMuted} />
                  <Text style={styles.photoPendingText}>En Route</Text>
                </View>
              )}

              {/* Photo 3: Medical Treatment */}
              {report.treatmentPhotoUrl ? (
                <TouchableOpacity
                  style={styles.photoItemCard}
                  onPress={() => setPreviewPhotoUrl(report.treatmentPhotoUrl || null)}
                >
                  <Image source={{ uri: report.treatmentPhotoUrl }} style={styles.photoItemImage} />
                  <View style={[styles.photoLabelBar, { backgroundColor: 'rgba(16, 185, 129, 0.85)' }]}>
                    <Text style={styles.photoLabelText}>3. Treated (After)</Text>
                  </View>
                </TouchableOpacity>
              ) : (
                <View style={[styles.photoItemCard, styles.photoItemPending]}>
                  <Ionicons name="medkit-outline" size={24} color={colors.textMuted} />
                  <Text style={styles.photoPendingText}>Treatment In Progress</Text>
                </View>
              )}
            </View>

            {/* Arrival Log & Notes */}
            {report.arrivalNotes && (
              <View style={styles.logDetailBox}>
                <View style={styles.logDetailHeader}>
                  <Ionicons name="location" size={14} color={colors.primaryLight} />
                  <Text style={styles.logDetailTitle}>On-Site Location Arrival Log:</Text>
                  {report.arrivedAt ? (
                    <Text style={styles.logDetailTime}>{formatDateTime(report.arrivedAt)}</Text>
                  ) : null}
                </View>
                <Text style={styles.logDetailText}>{report.arrivalNotes}</Text>
              </View>
            )}

            {/* Treatment Care Log */}
            {report.treatmentNotes && (
              <View style={[styles.logDetailBox, { backgroundColor: 'rgba(16, 185, 129, 0.08)', borderColor: 'rgba(16, 185, 129, 0.25)' }]}>
                <View style={styles.logDetailHeader}>
                  <Ionicons name="medkit" size={14} color="#10B981" />
                  <Text style={[styles.logDetailTitle, { color: '#34D399' }]}>Clinical Treatment Administered:</Text>
                  {report.treatedAt ? (
                    <Text style={styles.logDetailTime}>{formatDateTime(report.treatedAt)}</Text>
                  ) : null}
                </View>
                <Text style={styles.logDetailText}>{report.treatmentNotes}</Text>
              </View>
            )}

            {/* Certified Seal Banner */}
            <View style={styles.certifiedSealRow}>
              <Ionicons name="ribbon" size={18} color="#F59E0B" />
              <Text style={styles.certifiedSealText}>
                Official NGO Animal Welfare Verification Stamp • SafePaws Registry
              </Text>
            </View>
          </View>
        )}

        {/* Status Timeline Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Rescue Lifecycle Timeline</Text>
          <Text style={styles.cardSubtitle}>Real-time status synced with responders</Text>

          <View style={styles.timelineContainer}>
            {report.timeline.map((event, idx) => {
              const isLast = idx === report.timeline.length - 1;
              const isCurrent = event.status === report.status;

              return (
                <View key={event.status} style={styles.timelineItem}>
                  {/* Left Column: Icon and connecting vertical line */}
                  <View style={styles.indicatorCol}>
                    <View
                      style={[
                        styles.timelineDot,
                        event.completed && styles.timelineDotCompleted,
                        isCurrent && styles.timelineDotCurrent,
                      ]}
                    >
                      {event.completed ? (
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                      ) : (
                        <View style={styles.timelineDotInner} />
                      )}
                    </View>
                    {!isLast && (
                      <View
                        style={[
                          styles.timelineLine,
                          event.completed && styles.timelineLineCompleted,
                        ]}
                      />
                    )}
                  </View>

                  {/* Right Column: Text Information */}
                  <View style={styles.timelineDetails}>
                    <View style={styles.timelineTitleRow}>
                      <Text
                        style={[
                          styles.timelineTitle,
                          event.completed && styles.timelineTitleCompleted,
                          isCurrent && styles.timelineTitleCurrent,
                        ]}
                      >
                        {event.label}
                      </Text>
                      {event.timestamp ? (
                        <Text style={styles.timelineTimestamp}>
                          {formatDateTime(event.timestamp)}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={styles.timelineDesc}>{event.description}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Assigned Responders */}
        {(report.assignedNgo || report.assignedVeterinarian) && (
          <View style={styles.card}>
            <Text style={styles.cardHeader}>Assigned Responders</Text>
            {report.assignedNgo && (
              <View style={styles.responderRow}>
                <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
                <View style={styles.responderText}>
                  <Text style={styles.responderRole}>Rescue Organization (NGO)</Text>
                  <Text style={styles.responderName}>{report.assignedNgo}</Text>
                </View>
              </View>
            )}

            {report.assignedVeterinarian && (
              <View style={[styles.responderRow, { marginTop: 10 }]}>
                <Ionicons name="medkit" size={18} color={colors.status.purple} />
                <View style={styles.responderText}>
                  <Text style={styles.responderRole}>Designated Veterinarian</Text>
                  <Text style={styles.responderName}>{report.assignedVeterinarian}</Text>
                </View>
              </View>
            )}

            {report.rescueNotes && (
              <View style={styles.rescueNotesBox}>
                <Text style={styles.rescueNotesLabel}>Field Status Log:</Text>
                <Text style={styles.rescueNotesText}>{report.rescueNotes}</Text>
              </View>
            )}
          </View>
        )}

        {/* Incident Location */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Incident Location</Text>
          <View style={styles.locationRow}>
            <Ionicons name="location" size={18} color={colors.primary} />
            <Text style={styles.locationAddress}>
              {report.address && !isRawCoordinates(report.address)
                ? report.address
                : `Live GPS Incident Zone (${report.latitude.toFixed(4)}° N, ${report.longitude.toFixed(4)}° E)`}
            </Text>
          </View>
          <Text style={styles.gpsText}>
            GPS: {report.latitude.toFixed(5)}° N, {report.longitude.toFixed(5)}° E
          </Text>
        </View>

        {/* Dog Attributes */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Dog Details & Observations</Text>
          <View style={styles.attributesGrid}>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Nickname</Text>
              <Text style={styles.attrValue}>{report.dogDetails.nickname || 'Unknown'}</Text>
            </View>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Age Group</Text>
              <Text style={styles.attrValue}>{report.dogDetails.approximateAge || 'Adult'}</Text>
            </View>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Size</Text>
              <Text style={styles.attrValue}>{report.dogDetails.size || 'Medium'}</Text>
            </View>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Color</Text>
              <Text style={styles.attrValue}>{report.dogDetails.color || 'Unspecified'}</Text>
            </View>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Injury</Text>
              <Text
                style={[
                  styles.attrValue,
                  report.dogDetails.visibleInjury && { color: colors.status.red, fontWeight: '700' },
                ]}
              >
                {report.dogDetails.visibleInjury ? 'Yes (Visible Trauma)' : 'None'}
              </Text>
            </View>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Behavior</Text>
              <Text style={styles.attrValue}>{report.dogDetails.behavior || 'Calm'}</Text>
            </View>
          </View>

          {report.description ? (
            <View style={styles.descBox}>
              <Text style={styles.descLabel}>Reporter Notes:</Text>
              <Text style={styles.descText}>{report.description}</Text>
            </View>
          ) : null}
        </View>

        {/* AI Analysis Summary */}
        {report.aiAnalysis && (
          <View style={styles.card}>
            <View style={styles.aiHeaderRow}>
              <Text style={styles.cardHeader}>AI Visual Analysis</Text>
              <View style={styles.aiBadge}>
                <Text style={styles.aiBadgeText}>Experimental</Text>
              </View>
            </View>
            <Text style={styles.aiConfidenceText}>
              Model Confidence: {(report.aiAnalysis.confidence * 100).toFixed(0)}% • Risk:{' '}
              <Text style={{ textTransform: 'capitalize', fontWeight: '700' }}>
                {report.aiAnalysis.riskLevel}
              </Text>
            </Text>
            {report.aiAnalysis.injuryDescription ? (
              <Text style={styles.aiInjuryText}>
                {report.aiAnalysis.injuryDescription}
              </Text>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* Full Photo Modal Preview */}
      <Modal
        visible={!!previewPhotoUrl}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setPreviewPhotoUrl(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setPreviewPhotoUrl(null)}
            >
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </TouchableOpacity>
            {previewPhotoUrl ? (
              <Image
                source={{ uri: previewPhotoUrl }}
                style={styles.fullModalImage}
                resizeMode="contain"
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  loadingText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.base,
  },
  backBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingTop: 48,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topBackBtn: {
    padding: spacing.xs,
  },
  topTitleContainer: {
    alignItems: 'center',
  },
  topReportId: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  topDate: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  imageContainer: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    height: 220,
    position: 'relative',
    marginBottom: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgesOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
  },
  cardHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  timelineContainer: {
    paddingLeft: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  indicatorCol: {
    alignItems: 'center',
    width: 24,
    marginRight: spacing.md,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  timelineDotCompleted: {
    backgroundColor: colors.status.green,
    borderColor: colors.status.green,
  },
  timelineDotCurrent: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  timelineDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    marginTop: 2,
    minHeight: 28,
  },
  timelineLineCompleted: {
    backgroundColor: colors.status.green,
  },
  timelineDetails: {
    flex: 1,
    paddingTop: 1,
  },
  timelineTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timelineTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  timelineTitleCompleted: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  timelineTitleCurrent: {
    color: colors.primary,
    fontWeight: '800',
  },
  timelineTimestamp: {
    fontSize: 10,
    color: colors.textMuted,
  },
  timelineDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  responderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  responderText: {
    flex: 1,
  },
  responderRole: {
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  responderName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 1,
  },
  rescueNotesBox: {
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.md,
  },
  rescueNotesLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  rescueNotesText: {
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 2,
    lineHeight: 18,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  locationAddress: {
    fontSize: 14,
    color: colors.textPrimary,
    flex: 1,
  },
  gpsText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  attributesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  attributeItem: {
    width: '46%',
  },
  attrLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  attrValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  descBox: {
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.md,
  },
  descLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  descText: {
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 2,
    lineHeight: 18,
  },
  aiHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  aiBadge: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  aiBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  aiConfidenceText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  aiInjuryText: {
    fontSize: 12,
    color: colors.status.orangeText,
  },
  verifiedProofCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.5,
    borderColor: '#10B981',
    marginBottom: spacing.base,
  },
  proofHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  proofBadgeCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  proofTagRow: {
    marginBottom: 2,
  },
  proofTagText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#10B981',
    letterSpacing: 0.5,
  },
  proofTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  proofSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  proofSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  photosShowcaseRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  photoItemCard: {
    flex: 1,
    height: 105,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoItemImage: {
    width: '100%',
    height: '100%',
  },
  photoLabelBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingVertical: 3,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  photoLabelText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  photoItemPending: {
    justifyContent: 'center',
    alignItems: 'center',
    borderStyle: 'dashed',
    padding: 6,
  },
  photoPendingText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  logDetailBox: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    borderRadius: borderRadius.md,
    marginBottom: 8,
  },
  logDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  logDetailTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryLight,
    flex: 1,
  },
  logDetailTime: {
    fontSize: 10,
    color: colors.textMuted,
  },
  logDetailText: {
    fontSize: 12,
    color: colors.textPrimary,
    lineHeight: 16,
  },
  certifiedSealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    padding: 8,
    borderRadius: borderRadius.sm,
    gap: 6,
    marginTop: 4,
  },
  certifiedSealText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FBBF24',
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    width: '100%',
    height: '80%',
    position: 'relative',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: -40,
    right: 0,
    zIndex: 10,
    padding: 6,
  },
  fullModalImage: {
    width: '100%',
    height: '100%',
    borderRadius: borderRadius.md,
  },
});
