import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { Report } from '../../src/types';
import { getAllReports } from '../../src/services/reports/reportService';
import { ReportCard } from '../../src/components/ReportCard';

export default function NgoDashboardScreen() {
  const router = useRouter();
  const { user, switchRole } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNgoData = async () => {
    try {
      const all = await getAllReports();
      setReports(all);
    } catch (e) {
      console.warn('Error fetching NGO reports:', e);
    }
  };

  useEffect(() => {
    fetchNgoData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNgoData();
    setRefreshing(false);
  };

  const newRequests = reports.filter((r) => r.status === 'submitted' || r.status === 'under_review');
  const activeRescues = reports.filter(
    (r) => r.status === 'ngo_assigned' || r.status === 'rescue_in_progress'
  );
  const completedRescues = reports.filter(
    (r) => r.status === 'medical_treatment' || r.status === 'resolved'
  );

  return (
    <View style={styles.container}>
      {/* App Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.ngoName}>{user?.name || 'Blue Cross Shelter'}</Text>
          <Text style={styles.roleTag}>Verified NGO Animal Rescue Unit</Text>
        </View>

        <TouchableOpacity
          style={styles.switchRoleBtn}
          onPress={() => {
            switchRole('citizen');
            router.replace('/(citizen)/home');
          }}
        >
          <Ionicons name="repeat" size={14} color={colors.primary} />
          <Text style={styles.switchRoleText}>Citizen View</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* KPI Metrics */}
        <Text style={styles.sectionHeader}>Rescue Operations Overview</Text>
        <View style={styles.kpiGrid}>
          <View style={[styles.kpiCard, { borderColor: colors.status.orange }]}>
            <Ionicons name="alert-circle" size={22} color={colors.status.orange} />
            <Text style={styles.kpiVal}>{newRequests.length}</Text>
            <Text style={styles.kpiLabel}>New Requests</Text>
          </View>

          <View style={[styles.kpiCard, { borderColor: colors.primary }]}>
            <Ionicons name="car" size={22} color={colors.primary} />
            <Text style={styles.kpiVal}>{activeRescues.length}</Text>
            <Text style={styles.kpiLabel}>Active Rescues</Text>
          </View>

          <View style={[styles.kpiCard, { borderColor: colors.status.green }]}>
            <Ionicons name="checkmark-done" size={22} color={colors.status.green} />
            <Text style={styles.kpiVal}>{completedRescues.length}</Text>
            <Text style={styles.kpiLabel}>Completed</Text>
          </View>

          <View style={[styles.kpiCard, { borderColor: colors.status.blue }]}>
            <Ionicons name="home" size={22} color={colors.status.blue} />
            <Text style={styles.kpiVal}>8</Text>
            <Text style={styles.kpiLabel}>Adoption Ready</Text>
          </View>
        </View>

        {/* Field Tools Bar */}
        <TouchableOpacity
          style={styles.fieldToolCard}
          onPress={() => router.push('/qr-scanner')}
          activeOpacity={0.88}
        >
          <View style={styles.fieldToolIconBox}>
            <Ionicons name="pricetag" size={20} color="#FDE047" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldToolTitle}>Ear Tag Scanner & Identification</Text>
            <Text style={styles.fieldToolSub}>Scan street dog ear tags to verify identity & update rescue records</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#FDE047" />
        </TouchableOpacity>

        {/* Assigned & Active Rescue Cases */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeader}>Active Rescue Cases</Text>
          <Text style={styles.countBadge}>{activeRescues.length} Active</Text>
        </View>

        {activeRescues.length > 0 ? (
          activeRescues.map((item) => (
            <ReportCard
              key={item.reportId}
              report={item}
              onPress={() => router.push(`/ngo/case/${item.reportId}`)}
            />
          ))
        ) : (
          <View style={styles.emptyNotice}>
            <Ionicons name="checkmark-circle-outline" size={32} color={colors.status.green} />
            <Text style={styles.emptyNoticeText}>No active rescue cases currently underway.</Text>
          </View>
        )}

        {/* Unassigned / New Inbound Reports */}
        <View style={[styles.sectionHeaderRow, { marginTop: spacing.lg }]}>
          <Text style={styles.sectionHeader}>Inbound Citizen Reports (Triage)</Text>
          <Text style={styles.countBadge}>{newRequests.length} Pending</Text>
        </View>

        {newRequests.map((item) => (
          <ReportCard
            key={item.reportId}
            report={item}
            onPress={() => router.push(`/ngo/case/${item.reportId}`)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: 48,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  ngoName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  roleTag: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  switchRoleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  switchRoleText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  countBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: spacing.md,
  },
  fieldToolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#1E293B',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.2,
    borderColor: 'rgba(253, 224, 71, 0.3)',
    marginBottom: spacing.lg,
  },
  fieldToolIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(253, 224, 71, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldToolTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  fieldToolSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
  },
  kpiVal: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 6,
  },
  kpiLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  emptyNotice: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
  },
  emptyNoticeText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 6,
  },
});
