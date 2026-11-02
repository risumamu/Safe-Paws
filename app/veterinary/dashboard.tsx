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
import { Report, MedicalRecord } from '../../src/types';
import { getAllReports } from '../../src/services/reports/reportService';
import { getLocalMedical } from '../../src/services/storage/localStore';
import { ReportCard } from '../../src/components/ReportCard';

export default function VeterinaryDashboardScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [medicalList, setMedicalList] = useState<MedicalRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchVetData = async () => {
    try {
      const all = await getAllReports();
      setReports(all);
      const meds = await getLocalMedical();
      setMedicalList(meds);
    } catch (e) {
      console.warn('Error loading vet data:', e);
    }
  };

  useEffect(() => {
    fetchVetData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchVetData();
    setRefreshing(false);
  };

  const pendingTreatment = reports.filter(
    (r) => r.status === 'medical_treatment' || r.dogDetails.visibleInjury
  );
  const activeCases = reports.filter((r) => r.status !== 'resolved' && r.status !== 'rejected');

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.vetName}>{user?.name || 'Dr. Priya Ramesh'}</Text>
          <Text style={styles.subText}>Licensed Veterinary Medical Practitioner</Text>
        </View>

        <TouchableOpacity
          style={styles.switchBtn}
          onPress={async () => {
            await logout();
            router.replace('/(auth)/login');
          }}
        >
          <Ionicons name="log-out-outline" size={14} color={colors.textSecondary} />
          <Text style={[styles.switchText, { color: colors.textSecondary }]}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* KPI Cards */}
        <Text style={styles.sectionTitle}>Clinical Triage Metrics</Text>
        <View style={styles.kpiGrid}>
          <View style={[styles.kpiCard, { borderColor: colors.status.orange }]}>
            <Ionicons name="time" size={22} color={colors.status.orange} />
            <Text style={styles.kpiVal}>{pendingTreatment.length}</Text>
            <Text style={styles.kpiLabel}>Pending Triage</Text>
          </View>

          <View style={[styles.kpiCard, { borderColor: colors.status.purple }]}>
            <Ionicons name="medkit" size={22} color={colors.status.purple} />
            <Text style={styles.kpiVal}>{activeCases.length}</Text>
            <Text style={styles.kpiLabel}>Active Treatments</Text>
          </View>

          <View style={[styles.kpiCard, { borderColor: colors.status.green }]}>
            <Ionicons name="shield-checkmark" size={22} color={colors.status.green} />
            <Text style={styles.kpiVal}>{medicalList.length + 32}</Text>
            <Text style={styles.kpiLabel}>Vaccinations Done</Text>
          </View>

          <View style={[styles.kpiCard, { borderColor: colors.primary }]}>
            <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
            <Text style={styles.kpiVal}>48</Text>
            <Text style={styles.kpiLabel}>Stabilized / ABC</Text>
          </View>
        </View>

        {/* Primary CTA: Add Medical Record */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.addRecordCta}
          onPress={() => router.push('/veterinary/add-record')}
        >
          <Ionicons name="add-circle" size={24} color="#FFFFFF" />
          <View style={styles.ctaTextContainer}>
            <Text style={styles.ctaTitle}>Add Clinical / Vaccination Record</Text>
            <Text style={styles.ctaSubtitle}>
              Log diagnosis, prescribed antibiotics, ABC sterilization, or anti-rabies booster
            </Text>
          </View>
        </TouchableOpacity>

        {/* Ear Tag Scanner & ID Verification */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={[styles.addRecordCta, { backgroundColor: '#1E293B', borderWidth: 1.2, borderColor: '#FDE047', marginBottom: spacing.md }]}
          onPress={() => router.push('/qr-scanner')}
        >
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(253, 224, 71, 0.15)', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="pricetag" size={20} color="#FDE047" />
          </View>
          <View style={styles.ctaTextContainer}>
            <Text style={[styles.ctaTitle, { color: '#F8FAFC' }]}>Ear Tag Scanner & Tag Management</Text>
            <Text style={styles.ctaSubtitle}>
              Scan ear tag QR code to retrieve canine health passport or issue replacement tag
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#FDE047" />
        </TouchableOpacity>

        {/* Medical Cases Queue */}
        <View style={styles.queueHeaderRow}>
          <Text style={styles.sectionTitle}>Patients & Assigned Trauma Cases</Text>
          <Text style={styles.queueCount}>{pendingTreatment.length} Cases</Text>
        </View>

        {pendingTreatment.map((item) => (
          <ReportCard
            key={item.reportId}
            report={item}
            onPress={() => router.push(`/veterinary/case/${item.reportId}`)}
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
  vetName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  switchText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: spacing.lg,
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
  addRecordCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.purple,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 12,
    marginBottom: spacing.lg,
  },
  ctaTextContainer: {
    flex: 1,
  },
  ctaTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  ctaSubtitle: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
    lineHeight: 15,
  },
  queueHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  queueCount: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.status.purple,
  },
});
