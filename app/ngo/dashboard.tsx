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
import { getAllAdoptionApplications } from '../../src/services/adoption/adoptionService';
import { ReportCard } from '../../src/components/ReportCard';

export default function NgoDashboardScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [adoptionCount, setAdoptionCount] = useState<number>(0);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNgoData = async () => {
    try {
      const [allReports, allAdoptions] = await Promise.all([
        getAllReports(),
        getAllAdoptionApplications(),
      ]);
      setReports(allReports);
      setAdoptionCount(allAdoptions.length);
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
          onPress={async () => {
            await logout();
            router.replace('/(auth)/login');
          }}
        >
          <Ionicons name="log-out-outline" size={14} color={colors.textSecondary} />
          <Text style={[styles.switchRoleText, { color: colors.textSecondary }]}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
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

          <TouchableOpacity
            style={[styles.kpiCard, { borderColor: colors.secondary }]}
            onPress={() => router.push('/ngo/adoptions')}
            activeOpacity={0.8}
          >
            <Ionicons name="home" size={22} color={colors.secondary} />
            <Text style={[styles.kpiVal, { color: colors.secondary }]}>{adoptionCount || 8}</Text>
            <Text style={styles.kpiLabel}>Adoptions Desk →</Text>
          </TouchableOpacity>
        </View>

        {/* Dedicated Adoption Coordination Desk Banner */}
        <TouchableOpacity
          style={styles.adoptionActionBanner}
          onPress={() => router.push('/ngo/adoptions')}
          activeOpacity={0.85}
        >
          <View style={styles.adoptionBannerIcon}>
            <Ionicons name="heart-circle" size={28} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.adoptionBannerTitleRow}>
              <Text style={styles.adoptionBannerTitle}>Citizen Adoption Desk</Text>
              <View style={styles.newBadge}>
                <Text style={styles.newBadgeText}>{adoptionCount} Applications</Text>
              </View>
            </View>
            <Text style={styles.adoptionBannerSub}>
              Review verified citizen IDs, authenticated phone numbers, living setups, and schedule home verification visits.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.primary} />
        </TouchableOpacity>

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
  adoptionActionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.35)',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 12,
    marginBottom: spacing.lg,
  },
  adoptionBannerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  adoptionBannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adoptionBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  newBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  newBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#08131F',
  },
  adoptionBannerSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 15,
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
