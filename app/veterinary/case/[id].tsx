import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Report } from '../../../src/types';
import { getReportById } from '../../../src/services/reports/reportService';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { StatusBadge } from '../../../src/components/StatusBadge';
import { Button } from '../../../src/components/Button';
import { formatDate, getPriorityLabel, getReportTypeLabel, getStatusLabel } from '../../../src/utils/formatters';

export default function VetCaseDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        const found = await getReportById(id);
        setReport(found);
      } catch (e) {
        console.warn('Error loading vet case:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.status.purple} />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.center}>
        <Text>Medical case not found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Clinical Patient: {report.reportId}</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Photo & Badges */}
        <View style={styles.imageBox}>
          {report.photoUrl ? (
            <Image source={{ uri: report.photoUrl }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={[styles.image, styles.placeholder]}>
              <Ionicons name="paw" size={40} color={colors.textMuted} />
            </View>
          )}

          <View style={styles.badgesOverlay}>
            <StatusBadge label={getStatusLabel(report.status)} tone="purple" size="medium" />
            <StatusBadge
              label={getPriorityLabel(report.priority)}
              tone={report.priority === 'emergency' || report.priority === 'high' ? 'red' : 'orange'}
              size="medium"
            />
          </View>
        </View>

        {/* Primary Action Button */}
        <Button
          title="✍ Add Medical & Vaccine Record"
          onPress={() =>
            router.push(
              `/veterinary/add-record?dogId=${report.dogId || 'SP-DOG-0002'}&reportId=${report.reportId}`
            )
          }
          variant="secondary"
          size="large"
          style={styles.addRecordBtn}
        />

        {/* Dog Attributes */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Physical Attributes & Observational Findings</Text>
          <View style={styles.attrGrid}>
            <View style={styles.attrItem}>
              <Text style={styles.attrLabel}>Nickname</Text>
              <Text style={styles.attrVal}>{report.dogDetails.nickname || 'Unregistered'}</Text>
            </View>
            <View style={styles.attrItem}>
              <Text style={styles.attrLabel}>Age Group</Text>
              <Text style={styles.attrVal}>{report.dogDetails.approximateAge}</Text>
            </View>
            <View style={styles.attrItem}>
              <Text style={styles.attrLabel}>Size</Text>
              <Text style={styles.attrVal}>{report.dogDetails.size}</Text>
            </View>
            <View style={styles.attrItem}>
              <Text style={styles.attrLabel}>Color</Text>
              <Text style={styles.attrVal}>{report.dogDetails.color || 'Unspecified'}</Text>
            </View>
            <View style={styles.attrItem}>
              <Text style={styles.attrLabel}>Trauma / Injury Flag</Text>
              <Text
                style={[
                  styles.attrVal,
                  report.dogDetails.visibleInjury && { color: colors.status.red, fontWeight: '700' },
                ]}
              >
                {report.dogDetails.visibleInjury ? 'Yes (Visible Wound)' : 'No visible wound'}
              </Text>
            </View>
            <View style={styles.attrItem}>
              <Text style={styles.attrLabel}>Sterilization (ABC)</Text>
              <Text style={styles.attrVal}>
                {report.dogDetails.sterilizationStatus ? 'Ear Notched' : 'Pending'}
              </Text>
            </View>
          </View>

          {report.description ? (
            <View style={styles.descBox}>
              <Text style={styles.descLabel}>Incident Statement:</Text>
              <Text style={styles.descText}>{report.description}</Text>
            </View>
          ) : null}
        </View>

        {/* AI Preliminary Diagnosis */}
        {report.aiAnalysis && (
          <View style={styles.card}>
            <View style={styles.aiHeader}>
              <Text style={styles.cardTitle}>AI Pre-Triage Screening</Text>
              <View style={styles.aiTag}>
                <Text style={styles.aiTagText}>Experimental</Text>
              </View>
            </View>
            <Text style={styles.aiMetric}>
              Confidence Score: {(report.aiAnalysis.confidence * 100).toFixed(0)}% • Trauma Likelihood:{' '}
              {report.aiAnalysis.possibleInjury ? 'High' : 'Low'}
            </Text>
            {report.aiAnalysis.injuryDescription ? (
              <Text style={styles.aiDesc}>{report.aiAnalysis.injuryDescription}</Text>
            ) : null}
          </View>
        )}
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
  imageBox: {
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
  placeholder: {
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
  addRecordBtn: {
    marginBottom: spacing.base,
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
    marginBottom: spacing.md,
  },
  attrGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  attrItem: {
    width: '46%',
  },
  attrLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  attrVal: {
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
  aiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  aiTag: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  aiTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  aiMetric: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  aiDesc: {
    fontSize: 12,
    color: colors.status.orangeText,
  },
});
