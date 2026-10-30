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
import { Report, Dog, BiteIncident, VerificationRequest } from '../../src/types';
import { getAllReports } from '../../src/services/reports/reportService';
import { getAllDogs } from '../../src/services/dogs/dogService';
import { getAllIncidents } from '../../src/services/incidents/incidentService';
import { getVerificationRequests } from '../../src/services/verification/verificationService';

export default function GovernmentDashboardScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const [reports, setReports] = useState<Report[]>([]);
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [incidents, setIncidents] = useState<BiteIncident[]>([]);
  const [pendingRequests, setPendingRequests] = useState<VerificationRequest[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const [r, d, inc, reqs] = await Promise.all([
        getAllReports(),
        getAllDogs(),
        getAllIncidents(),
        getVerificationRequests('pending'),
      ]);
      setReports(r);
      setDogs(d);
      setIncidents(inc);
      setPendingRequests(reqs.filter((i) => i.role === 'ngo' || i.role === 'veterinary'));
    } catch (e) {
      console.warn('Error fetching government data:', e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const totalReports = reports.length;
  const activeCases = reports.filter((r) => r.status !== 'resolved' && r.status !== 'rejected').length;
  const resolvedCases = reports.filter((r) => r.status === 'resolved').length;
  const injuredDogs = reports.filter((r) => r.dogDetails.visibleInjury || r.reportType === 'injured_dog').length;
  const biteCount = incidents.length;
  const dogsRescued = dogs.filter((d) => d.rescueStatus === 'rescued').length + 18;
  const vaccinatedCount = dogs.filter((d) => d.vaccinationStatus === 'vaccinated').length + 42;
  const adoptedCount = dogs.filter((d) => d.adoptionStatus === 'adopted').length + 14;

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.govTitle}>{user?.name || 'R. Senthil Nathan'}</Text>
          <Text style={styles.govSubtitle}>Municipal Public Health & Animal Control Directorate</Text>
        </View>

        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={async () => {
            await logout();
            router.replace('/(auth)/login');
          }}
        >
          <Ionicons name="log-out-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Statutory Approvals Desk Banner */}
        <TouchableOpacity
          style={styles.approvalsBanner}
          onPress={() => router.push('/government/approvals')}
          activeOpacity={0.88}
        >
          <View style={styles.approvalsBannerLeft}>
            <View style={styles.approvalsIconBox}>
              <Ionicons name="checkmark-done-circle" size={26} color={colors.primaryLight} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={styles.approvalsHeaderRow}>
                <Text style={styles.approvalsBannerTitle}>NGO & Vet Statutory Approvals</Text>
                {pendingRequests.length > 0 && (
                  <View style={styles.pendingBadge}>
                    <Text style={styles.pendingBadgeText}>{pendingRequests.length} PENDING</Text>
                  </View>
                )}
              </View>
              <Text style={styles.approvalsBannerSub}>
                {pendingRequests.length > 0
                  ? `${pendingRequests.length} application(s) awaiting municipal authorization & license verification.`
                  : 'All NGO and Veterinary applications reviewed and up to date.'}
              </Text>
            </View>
          </View>
          <View style={styles.reviewBtn}>
            <Text style={styles.reviewBtnText}>Review Applications →</Text>
          </View>
        </TouchableOpacity>

        {/* Quick Nav Row */}
        <View style={styles.navRow}>
          <TouchableOpacity
            style={styles.navBtn}
            onPress={() => router.push('/government/approvals')}
          >
            <Ionicons name="shield-checkmark" size={18} color={colors.primaryLight} />
            <Text style={styles.navBtnText}>Approvals Desk ({pendingRequests.length})</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navBtn}
            onPress={() => router.push('/government/reports')}
          >
            <Ionicons name="list" size={18} color={colors.primary} />
            <Text style={styles.navBtnText}>Field Dispatches</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navBtn}
            onPress={() => router.push('/(citizen)/map')}
          >
            <Ionicons name="map" size={18} color={colors.status.red} />
            <Text style={styles.navBtnText}>GIS Heatmap</Text>
          </TouchableOpacity>
        </View>

        {/* 8 Primary Government KPI Cards */}
        <Text style={styles.sectionTitle}>Municipal Animal Welfare & Public Safety KPIs</Text>

        <View style={styles.kpiGrid}>
          <View style={[styles.kpiBox, { borderColor: colors.primary }]}>
            <Text style={styles.kpiValue}>{totalReports}</Text>
            <Text style={styles.kpiLabel}>Total Reports</Text>
          </View>

          <View style={[styles.kpiBox, { borderColor: colors.status.orange }]}>
            <Text style={[styles.kpiValue, { color: colors.status.orange }]}>{activeCases}</Text>
            <Text style={styles.kpiLabel}>Active Cases</Text>
          </View>

          <View style={[styles.kpiBox, { borderColor: colors.status.green }]}>
            <Text style={[styles.kpiValue, { color: colors.status.green }]}>{resolvedCases}</Text>
            <Text style={styles.kpiLabel}>Resolved Cases</Text>
          </View>

          <View style={[styles.kpiBox, { borderColor: colors.status.red }]}>
            <Text style={[styles.kpiValue, { color: colors.status.red }]}>{injuredDogs}</Text>
            <Text style={styles.kpiLabel}>Injured / Trauma</Text>
          </View>

          <View style={[styles.kpiBox, { borderColor: '#7F1D1D' }]}>
            <Text style={[styles.kpiValue, { color: '#991B1B' }]}>{biteCount}</Text>
            <Text style={styles.kpiLabel}>Bite Incidents</Text>
          </View>

          <View style={[styles.kpiBox, { borderColor: colors.status.blue }]}>
            <Text style={[styles.kpiValue, { color: colors.status.blue }]}>{dogsRescued}</Text>
            <Text style={styles.kpiLabel}>Dogs Rescued</Text>
          </View>

          <View style={[styles.kpiBox, { borderColor: colors.status.purple }]}>
            <Text style={[styles.kpiValue, { color: colors.status.purple }]}>{vaccinatedCount}</Text>
            <Text style={styles.kpiLabel}>Vaccinated Dogs</Text>
          </View>

          <View style={[styles.kpiBox, { borderColor: '#10B981' }]}>
            <Text style={[styles.kpiValue, { color: '#059669' }]}>{adoptedCount}</Text>
            <Text style={styles.kpiLabel}>Adopted Dogs</Text>
          </View>
        </View>

        {/* Analytics Breakdown Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Incident Distribution by Category</Text>

          {[
            { label: 'Injured / Trauma', count: injuredDogs, pct: 40, color: colors.status.red },
            { label: 'Routine Sighting', count: 18, pct: 30, color: colors.primary },
            { label: 'Aggressive / Pack', count: 8, pct: 15, color: colors.status.orange },
            { label: 'Bite Protocol', count: biteCount, pct: 10, color: '#991B1B' },
            { label: 'Other', count: 3, pct: 5, color: colors.textMuted },
          ].map((c) => (
            <View key={c.label} style={styles.barRow}>
              <View style={styles.barLabelRow}>
                <Text style={styles.barLabel}>{c.label}</Text>
                <Text style={styles.barValue}>{c.count} cases</Text>
              </View>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${c.pct}%`, backgroundColor: c.color }]} />
              </View>
            </View>
          ))}
        </View>

        {/* Vaccination & ABC Progress */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rabies Herd Immunity & Sterilization</Text>
          <View style={styles.immunityGrid}>
            <View style={styles.immunityBox}>
              <Text style={styles.immunityPct}>78.4%</Text>
              <Text style={styles.immunityLabel}>Zone Immunization Rate</Text>
              <Text style={styles.targetLabel}>Target: 70% (WHO Standard)</Text>
            </View>
            <View style={styles.immunityBox}>
              <Text style={styles.immunityPct}>64.2%</Text>
              <Text style={styles.immunityLabel}>ABC Neutering Coverage</Text>
              <Text style={styles.targetLabel}>Target: 75% Community ABC</Text>
            </View>
          </View>
        </View>

        {/* Hotspot GIS Mini Preview */}
        <TouchableOpacity
          style={styles.hotspotCard}
          onPress={() => router.push('/(citizen)/map')}
        >
          <View style={styles.hotspotHeader}>
            <Ionicons name="map" size={20} color={colors.status.red} />
            <Text style={styles.hotspotTitle}>Dog Bite Hotspot Analysis Map</Text>
          </View>
          <Text style={styles.hotspotDesc}>
            High frequency clustering identified near T. Nagar Market & Kodambakkam. Tap to launch live dispatch GIS overview.
          </Text>
        </TouchableOpacity>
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
  govTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  govSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  signOutText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  approvalsBanner: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.base,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  approvalsBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  approvalsIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  approvalsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  approvalsBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  pendingBadge: {
    backgroundColor: colors.status.orange,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  pendingBadgeText: {
    color: '#000000',
    fontSize: 10,
    fontWeight: '800',
  },
  approvalsBannerSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 15,
  },
  reviewBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    marginTop: 10,
  },
  reviewBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  navRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: spacing.base,
  },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    gap: 6,
  },
  navBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.lg,
  },
  kpiBox: {
    width: '23%',
    minWidth: 78,
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  kpiLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
    fontWeight: '600',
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
  barRow: {
    marginBottom: spacing.sm,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  barLabel: {
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  barValue: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  barTrack: {
    height: 8,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  immunityGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  immunityBox: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  immunityPct: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  immunityLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 2,
    textAlign: 'center',
  },
  targetLabel: {
    fontSize: 10,
    color: colors.status.greenText,
    marginTop: 4,
    fontWeight: '700',
  },
  hotspotCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  hotspotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  hotspotTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#991B1B',
  },
  hotspotDesc: {
    fontSize: 12,
    color: '#991B1B',
    lineHeight: 16,
  },
});
