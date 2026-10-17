import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Report, ReportStatus } from '../../../src/types';
import {
  getReportById,
  updateReportStatus,
} from '../../../src/services/reports/reportService';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { StatusBadge } from '../../../src/components/StatusBadge';
import { Button } from '../../../src/components/Button';
import { formatDate, getPriorityLabel, getReportTypeLabel, getStatusLabel } from '../../../src/utils/formatters';
import { isRawCoordinates } from '../../../src/services/location/locationService';

export default function NgoCaseDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [fieldNotes, setFieldNotes] = useState('');

  const loadCase = async () => {
    if (!id) return;
    try {
      const found = await getReportById(id);
      setReport(found);
      if (found?.rescueNotes) {
        setFieldNotes(found.rescueNotes);
      }
    } catch (e) {
      console.warn('Error loading case:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCase();
  }, [id]);

  const handleAction = async (newStatus: ReportStatus, noteText?: string) => {
    if (!report) return;
    setUpdating(true);
    try {
      const updated = await updateReportStatus(
        report.reportId,
        newStatus,
        'ngo',
        'Blue Cross Rescuer',
        noteText || fieldNotes
      );
      if (updated) {
        setReport(updated);
      }
      Alert.alert('Status Updated', `Case marked as "${getStatusLabel(newStatus)}".`);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.center}>
        <Text>Case record not found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Case #{report.reportId}</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Photo & Badges */}
        <View style={styles.imageContainer}>
          {report.photoUrl ? (
            <Image source={{ uri: report.photoUrl }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={[styles.image, styles.emptyImage]}>
              <Ionicons name="paw" size={40} color={colors.textMuted} />
            </View>
          )}

          <View style={styles.badgesOverlay}>
            <StatusBadge label={getStatusLabel(report.status)} tone="blue" size="medium" />
            <StatusBadge
              label={getPriorityLabel(report.priority)}
              tone={report.priority === 'emergency' || report.priority === 'high' ? 'red' : 'orange'}
              size="medium"
            />
          </View>
        </View>

        {/* Action Controls Bar */}
        <View style={styles.actionCard}>
          <Text style={styles.actionCardTitle}>Field Rescue Operations</Text>

          <View style={styles.actionButtonsCol}>
            {report.status === 'submitted' || report.status === 'under_review' ? (
              <Button
                title="✓ Accept Case & Dispatch Van"
                onPress={() => handleAction('ngo_assigned', 'Case accepted by Blue Cross rescue van.')}
                loading={updating}
                size="medium"
              />
            ) : null}

            {report.status === 'ngo_assigned' ? (
              <Button
                title="🚗 Start Rescue (En Route)"
                onPress={() => handleAction('rescue_in_progress', 'Rescue van en route to target coordinates.')}
                loading={updating}
                size="medium"
              />
            ) : null}

            {report.status === 'rescue_in_progress' ? (
              <Button
                title="🏥 Secure Dog & Transfer to Clinic"
                onPress={() =>
                  handleAction('medical_treatment', 'Dog secured without incident. Delivered to clinic for veterinary triage.')
                }
                loading={updating}
                variant="secondary"
                size="medium"
              />
            ) : null}

            {report.status === 'medical_treatment' ? (
              <Button
                title="🎉 Complete Rescue & Close Case"
                onPress={() =>
                  handleAction('resolved', 'Treatment completed, vaccination booster administered. Dog stabilized.')
                }
                loading={updating}
                variant="secondary"
                size="medium"
              />
            ) : null}
          </View>
        </View>

        {/* Field Notes Input */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rescue Field Notes / Condition Log</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Log animal condition, traps used, food lures, or transport observations..."
            placeholderTextColor={colors.textMuted}
            value={fieldNotes}
            onChangeText={setFieldNotes}
            multiline
          />
          <Button
            title="Save Field Log"
            onPress={() => handleAction(report.status, fieldNotes)}
            variant="outline"
            size="small"
            style={{ marginTop: spacing.sm }}
          />
        </View>

        {/* Location Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dispatch Target Location</Text>
          <View style={styles.locRow}>
            <Ionicons name="location" size={18} color={colors.primary} />
            <Text style={styles.locAddress}>
              {report.address && !isRawCoordinates(report.address)
                ? report.address
                : `Live GPS Incident Zone (${report.latitude.toFixed(4)}° N, ${report.longitude.toFixed(4)}° E)`}
            </Text>
          </View>
          <Text style={styles.gpsCoords}>
            GPS: {report.latitude.toFixed(5)}° N, {report.longitude.toFixed(5)}° E
          </Text>
        </View>

        {/* Dog Details & AI Analysis */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dog Assessment & Attributes</Text>
          <Text style={styles.attributeLine}>
            <Text style={styles.bold}>Nickname / Tag: </Text>
            {report.dogDetails.nickname || 'Unknown'}
          </Text>
          <Text style={styles.attributeLine}>
            <Text style={styles.bold}>Type / Sighting: </Text>
            {getReportTypeLabel(report.reportType)}
          </Text>
          <Text style={styles.attributeLine}>
            <Text style={styles.bold}>Estimated Age: </Text>
            {report.dogDetails.approximateAge} • Size: {report.dogDetails.size}
          </Text>
          <Text style={styles.attributeLine}>
            <Text style={styles.bold}>Visible Injury: </Text>
            {report.dogDetails.visibleInjury ? 'Yes (Visible Trauma)' : 'No visible injury'}
          </Text>
          <Text style={styles.attributeLine}>
            <Text style={styles.bold}>Sterilized: </Text>
            {report.dogDetails.sterilizationStatus ? 'Yes (Ear notched)' : 'Unknown'}
          </Text>

          {report.description ? (
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>Citizen Report Statement:</Text>
              <Text style={styles.notesText}>{report.description}</Text>
            </View>
          ) : null}
        </View>

        {/* Reporter Contact Info */}
        {report.reporterPhone ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Reporter Contact</Text>
            <Text style={styles.contactText}>
              Name: {report.reporterName || 'Citizen'}
            </Text>
            <Text style={styles.contactText}>
              Phone: {report.reporterPhone}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  backBtn: {
    padding: spacing.xs,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  content: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  imageContainer: {
    height: 220,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  emptyImage: {
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgesOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    gap: 8,
  },
  actionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.5,
    borderColor: colors.primary,
    marginBottom: spacing.base,
  },
  actionCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: spacing.md,
    textTransform: 'uppercase',
  },
  actionButtonsCol: {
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
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  notesInput: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: 13,
    minHeight: 65,
    color: colors.textPrimary,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  locAddress: {
    fontSize: 14,
    color: colors.textPrimary,
    flex: 1,
  },
  gpsCoords: {
    fontSize: 11,
    color: colors.textMuted,
  },
  attributeLine: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  bold: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  notesBox: {
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.sm,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  notesText: {
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 2,
    lineHeight: 16,
  },
  contactText: {
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 2,
  },
});
