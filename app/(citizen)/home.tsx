import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { getDogs } from '../../src/services/dogs/dogService';
import { getReports } from '../../src/services/reports/reportService';
import { Dog, Report } from '../../src/types';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { DogCard } from '../../src/components/DogCard';
import { ReportCard } from '../../src/components/ReportCard';

export default function CitizenHomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [recentReports, setRecentReports] = useState<Report[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
    try {
      const [dogList, reportList] = await Promise.all([getDogs(), getReports()]);
      setDogs(dogList);
      setRecentReports(reportList.slice(0, 3));
    } catch (err) {
      console.warn('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  // Dog status statistics calculation
  const vaccinatedCount = dogs.filter((d) => d.vaccinationStatus === 'vaccinated').length;
  const notVaccinatedCount = dogs.filter((d) => d.vaccinationStatus === 'not_vaccinated').length;
  const unknownVaccineCount = dogs.filter((d) => d.vaccinationStatus === 'partially_vaccinated' || !d.vaccinationStatus).length;
  const sterilizedCount = dogs.filter((d) => d.sterilizationStatus === true).length;
  const adoptableCount = dogs.filter((d) => d.adoptionStatus === 'available').length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.avatarBtn}
          onPress={() => router.push('/(citizen)/profile')}
        >
          {user?.profileImage ? (
            <Image source={{ uri: user.profileImage }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons name="person" size={20} color={colors.primary} />
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.userInfo}>
          <Text style={styles.greetingText}>Hello, {user?.name || 'Citizen'} 👋</Text>
          <Text style={styles.communitySub}>🌴 SafePaws Vice City Guardian</Text>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={styles.searchBtn}
            onPress={() => router.push('/search')}
          >
            <Ionicons name="search-outline" size={20} color={colors.text} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => router.push('/(citizen)/notifications')}
          >
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
            <View style={styles.notificationDot} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Search Tap Banner */}
        <TouchableOpacity
          style={styles.searchBar}
          onPress={() => router.push('/search')}
          activeOpacity={0.8}
        >
          <Ionicons name="search" size={18} color={colors.textMuted} style={{ marginRight: 8 }} />
          <Text style={styles.searchBarPlaceholder}>Search dog name, tag ID, QR code, or report #...</Text>
        </TouchableOpacity>

        {/* Emergency Fast Banner */}
        <TouchableOpacity
          style={styles.emergencyBanner}
          onPress={() => router.push('/emergency/bite-report')}
          activeOpacity={0.88}
        >
          <View style={styles.emergencyIconBox}>
            <Ionicons name="alert" size={20} color="#FF0055" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.emergencyBannerTitle}>🚨 Emergency Dog Bite Incident Desk</Text>
            <Text style={styles.emergencyBannerSub}>Report urgent animal attacks or bites with medical triage.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#FF0055" />
        </TouchableOpacity>

        {/* 4 QUICK ACTIONS */}
        <Text style={styles.sectionHeading}>Quick Actions</Text>
        <View style={styles.quickActionsGrid}>
          {/* 1. Report Dog */}
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: 'rgba(255, 42, 133, 0.4)' }]}
            onPress={() => router.push('/report')}
            activeOpacity={0.85}
          >
            <View style={[styles.actionIconBox, { backgroundColor: 'rgba(255, 42, 133, 0.18)' }]}>
              <Ionicons name="paw" size={24} color={colors.primary} />
            </View>
            <Text style={styles.actionTitle}>Report Dog</Text>
            <Text style={styles.actionSub}>AI injury screening & GPS location</Text>
          </TouchableOpacity>

          {/* 2. Rescue Request */}
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: 'rgba(255, 0, 85, 0.4)' }]}
            onPress={() => router.push('/emergency/bite-report')}
            activeOpacity={0.85}
          >
            <View style={[styles.actionIconBox, { backgroundColor: 'rgba(255, 0, 85, 0.18)' }]}>
              <Ionicons name="shield-outline" size={24} color="#FF0055" />
            </View>
            <Text style={styles.actionTitle}>Rescue Request</Text>
            <Text style={styles.actionSub}>Fast-track alert to verified NGOs</Text>
          </TouchableOpacity>

          {/* 3. Scan QR */}
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: 'rgba(0, 240, 255, 0.4)' }]}
            onPress={() => router.push('/qr-scanner')}
            activeOpacity={0.85}
          >
            <View style={[styles.actionIconBox, { backgroundColor: 'rgba(0, 240, 255, 0.18)' }]}>
              <Ionicons name="qr-code-outline" size={24} color={colors.secondary} />
            </View>
            <Text style={styles.actionTitle}>Scan QR Code</Text>
            <Text style={styles.actionSub}>Instant digital medical passport</Text>
          </TouchableOpacity>

          {/* 4. Find Nearby Help */}
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: 'rgba(255, 158, 0, 0.4)' }]}
            onPress={() => router.push('/safety')}
            activeOpacity={0.85}
          >
            <View style={[styles.actionIconBox, { backgroundColor: 'rgba(255, 158, 0, 0.18)' }]}>
              <Ionicons name="help-buoy-outline" size={24} color={colors.accentSunset} />
            </View>
            <Text style={styles.actionTitle}>Find Nearby Help</Text>
            <Text style={styles.actionSub}>Safety Center & 24/7 Helplines</Text>
          </TouchableOpacity>
        </View>

        {/* DOG STATUS BREAKDOWN */}
        <Text style={styles.sectionHeading}>Community Dog Status</Text>
        <ScrollView
          horizontal={true}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusCardsScroll}
        >
          {/* Vaccinated */}
          <View style={[styles.statusSummaryCard, { borderColor: '#00F0FF' }]}>
            <View style={styles.statusCardHeader}>
              <Ionicons name="shield-checkmark" size={18} color="#00F0FF" />
              <Text style={[styles.statusCount, { color: '#00F0FF' }]}>{vaccinatedCount}</Text>
            </View>
            <Text style={styles.statusLabel}>Vaccinated</Text>
            <Text style={styles.statusSub}>Verified rabies tags</Text>
          </View>

          {/* Not Vaccinated */}
          <View style={[styles.statusSummaryCard, { borderColor: '#FF0055' }]}>
            <View style={styles.statusCardHeader}>
              <Ionicons name="alert-circle" size={18} color="#FF0055" />
              <Text style={[styles.statusCount, { color: '#FF0055' }]}>{notVaccinatedCount}</Text>
            </View>
            <Text style={styles.statusLabel}>Not Vaccinated</Text>
            <Text style={styles.statusSub}>Requires ARV drive</Text>
          </View>

          {/* Vaccination Unknown */}
          <View style={[styles.statusSummaryCard, { borderColor: '#FF9E00' }]}>
            <View style={styles.statusCardHeader}>
              <Ionicons name="help-circle" size={18} color="#FF9E00" />
              <Text style={[styles.statusCount, { color: '#FF9E00' }]}>{unknownVaccineCount}</Text>
            </View>
            <Text style={styles.statusLabel}>Status Unknown</Text>
            <Text style={styles.statusSub}>Unchecked strays</Text>
          </View>

          {/* Sterilized */}
          <View style={[styles.statusSummaryCard, { borderColor: '#C77DFF' }]}>
            <View style={styles.statusCardHeader}>
              <Ionicons name="checkmark-done" size={18} color="#C77DFF" />
              <Text style={[styles.statusCount, { color: '#C77DFF' }]}>{sterilizedCount}</Text>
            </View>
            <Text style={styles.statusLabel}>Sterilized (ABC)</Text>
            <Text style={styles.statusSub}>Birth control registered</Text>
          </View>

          {/* Adoption Available */}
          <View style={[styles.statusSummaryCard, { borderColor: '#FF2A85' }]}>
            <View style={styles.statusCardHeader}>
              <Ionicons name="heart" size={18} color="#FF2A85" />
              <Text style={[styles.statusCount, { color: '#FF2A85' }]}>{adoptableCount}</Text>
            </View>
            <Text style={styles.statusLabel}>Adoption Ready</Text>
            <Text style={styles.statusSub}>Waiting for loving homes</Text>
          </View>
        </ScrollView>

        {/* NEARBY MAP CARD */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeading}>Nearby Radar & Hotspots</Text>
          <TouchableOpacity onPress={() => router.push('/(citizen)/map')}>
            <Text style={styles.seeAllText}>Open Full Map →</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.mapBannerCard}
          onPress={() => router.push('/(citizen)/map')}
          activeOpacity={0.88}
        >
          <View style={styles.mapBannerContent}>
            <View style={styles.mapIconCircle}>
              <Ionicons name="map" size={26} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.mapBannerTitle}>Live Community GIS Telemetry</Text>
              <Text style={styles.mapBannerSub}>
                Explore {dogs.length} dog locations, active rescue dispatches, nearby NGOs, and bite risk zones in your vicinity.
              </Text>
            </View>
          </View>
          <View style={styles.mapPinsRow}>
            <Text style={styles.pinTag}>📍 Reported Dogs</Text>
            <Text style={styles.pinTag}>🏥 Vet Clinics</Text>
            <Text style={styles.pinTag}>🐾 NGOs</Text>
            <Text style={styles.pinTag}>⚠️ Bite Hotspots</Text>
          </View>
        </TouchableOpacity>

        {/* RECENT REPORTS */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeading}>Recent Reports & Statuses</Text>
          <TouchableOpacity onPress={() => router.push('/(citizen)/reports')}>
            <Text style={styles.seeAllText}>View All →</Text>
          </TouchableOpacity>
        </View>

        {recentReports.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No reports filed recently.</Text>
          </View>
        ) : (
          recentReports.map((report) => (
            <ReportCard
              key={report.reportId}
              report={report}
              onPress={() => router.push(`/(citizen)/reports/${report.reportId}` as any)}
            />
          ))
        )}

        {/* RECENT DOG LISTINGS */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeading}>Community Dogs</Text>
          <TouchableOpacity onPress={() => router.push('/(citizen)/adopt')}>
            <Text style={styles.seeAllText}>Adoption Portal →</Text>
          </TouchableOpacity>
        </View>

        {dogs.slice(0, 3).map((dog) => (
          <DogCard
            key={dog.dogId}
            dog={dog}
            onPress={() => router.push(`/dog/${dog.dogId}` as any)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
  },
  greetingText: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  communitySub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.status.red,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchBarPlaceholder: {
    fontSize: 13,
    color: colors.textMuted,
  },
  emergencyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 0, 85, 0.15)',
    borderWidth: 1.5,
    borderColor: '#FF0055',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: 10,
    shadowColor: '#FF0055',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  emergencyIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 0, 85, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emergencyBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  emergencyBannerSub: {
    fontSize: 11,
    color: '#FF70A6',
    marginTop: 2,
    lineHeight: 15,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionCard: {
    width: '48%',
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    padding: spacing.md,
  },
  actionIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  actionSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  statusCardsScroll: {
    gap: spacing.sm,
    paddingVertical: 4,
  },
  statusSummaryCard: {
    width: 130,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    padding: spacing.md,
  },
  statusCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  statusCount: {
    fontSize: 18,
    fontWeight: '800',
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  statusSub: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  mapBannerCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 240, 255, 0.4)',
    padding: spacing.md,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  mapBannerContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  mapIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 240, 255, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  mapBannerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  mapPinsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.md,
  },
  pinTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#00F0FF',
    backgroundColor: 'rgba(0, 240, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0, 240, 255, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  emptyCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
});
