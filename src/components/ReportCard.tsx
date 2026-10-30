import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Report } from '../types';
import { colors, borderRadius, spacing } from '../theme/colors';
import { StatusBadge, BadgeTone } from './StatusBadge';
import {
  formatDate,
  getPriorityLabel,
  getReportTypeLabel,
  getStatusLabel,
} from '../utils/formatters';
import { isRawCoordinates } from '../services/location/locationService';

interface ReportCardProps {
  report: Report;
  onPress: () => void;
}

export const ReportCard: React.FC<ReportCardProps> = ({ report, onPress }) => {
  const getStatusTone = (): BadgeTone => {
    switch (report.status) {
      case 'resolved':
        return 'green';
      case 'rescue_in_progress':
      case 'medical_treatment':
        return 'blue';
      case 'ngo_assigned':
      case 'under_review':
        return 'orange';
      case 'rejected':
        return 'red';
      case 'submitted':
      default:
        return 'gray';
    }
  };

  const getPriorityTone = (): BadgeTone => {
    switch (report.priority) {
      case 'emergency':
        return 'red';
      case 'high':
        return 'orange';
      case 'medium':
        return 'blue';
      case 'low':
      default:
        return 'green';
    }
  };

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        {report.photoUrl ? (
          <Image source={{ uri: report.photoUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <Ionicons name="paw" size={28} color={colors.textMuted} />
          </View>
        )}

        <View style={styles.info}>
          <View style={styles.topRow}>
            <Text style={styles.reportId}>{report.reportId}</Text>
            <Text style={styles.date}>{formatDate(report.createdAt)}</Text>
          </View>

          <Text style={styles.title} numberOfLines={1}>
            {getReportTypeLabel(report.reportType)}
          </Text>

          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={13} color={colors.textMuted} />
            <Text style={styles.address} numberOfLines={1}>
              {report.address && !isRawCoordinates(report.address)
                ? report.address
                : `GPS Zone (${report.latitude.toFixed(3)}°, ${report.longitude.toFixed(3)}°)`}
            </Text>
          </View>

          <View style={styles.badges}>
            <StatusBadge label={getStatusLabel(report.status)} tone={getStatusTone()} size="small" />
            <StatusBadge label={getPriorityLabel(report.priority)} tone={getPriorityTone()} size="small" />
            {report.treatmentPhotoUrl ? (
              <StatusBadge label="✓ Treated & Verified" tone="green" size="small" />
            ) : report.arrivalPhotoUrl ? (
              <StatusBadge label="📍 On-Site Verified" tone="blue" size="small" />
            ) : null}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 2,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceSubtle,
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginLeft: spacing.md,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportId: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  date: {
    fontSize: 11,
    color: colors.textMuted,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 6,
  },
  address: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 3,
    flex: 1,
  },
  badges: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
});
