import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { Dog } from '../../src/types';
import { getAllDogs, getNearbyDogs } from '../../src/services/dogs/dogService';
import { getAllReports } from '../../src/services/reports/reportService';
import { DogCard } from '../../src/components/DogCard';

export default function CitizenHomeScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [nearbyDogs, setNearbyDogs] = useState<Dog[]>([]);
  const [stats, setStats] = useState({
    reportsSubmitted: 24,
    dogsRescued: 18,
    dogsAdopted: 12,
    vaccinatedDogs: 86,
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      // Chennai reference coordinates (13.0827, 80.2707)
      const dogs = await getNearbyDogs(13.0827, 80.2707, 10);
      setNearbyDogs(dogs);

      const reports = await getAllReports();
      const allDogs = await getAllDogs();
      const vaccinated = allDogs.filter((d) => d.vaccinationStatus === 'vaccinated').length;
      const adopted = allDogs.filter((d) => d.adoptionStatus === 'adopted').length;
      const rescued = allDogs.filter((d) => d.rescueStatus === 'rescued').length;

      setStats({
        reportsSubmitted: reports.length,
        dogsRescued: Math.max(rescued, 18),
        dogsAdopted: Math.max(adopted, 12),
        vaccinatedDogs: Math.max(vaccinated, 45),
      });
    } catch (e) {
      console.warn('Failed to load citizen home data:', e);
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

  return (
    <View style={styles.container}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <View style={styles.userInfo}>
          <Text style={styles.greetingText}>Hello, {user?.name || 'Citizen'} 👋</Text>
          <Text style={styles.communityText}>SafePaws Community Guardian</Text>
        </View>

        <View style={styles.topBarActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => router.push('/(citizen)/notifications')}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.textPrimary} />
            <View style={styles.notificationDot} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => router.push('/(citizen)/profile')}
          >
            {user?.profileImage ? (
              <Image source={{ uri: user.profileImage }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Ionicons name="person" size={18} color={colors.primary} />
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Hero CTA: Report a Dog */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.heroCta}
          onPress={() => router.push('/report')}
        >
          <View style={styles.heroContent}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>PRIMARY ACTION</Text>
            </View>
            <Text style={styles.heroTitle}>🐾 Report a Dog</Text>
            <Text style={styles.heroSubtitle}>
              Photograph, locate, and initiate immediate AI injury screening & municipal rescue dispatch.
            </Text>
            <View style={styles.heroActionRow}>
              <Text style={styles.heroActionText}>Start 7-Step Report</Text>
              <Ionicons name="arrow-forward-circle" size={24} color="#FFFFFF" />
            </View>
          </View>
          <View style={styles.heroDecorativeIcon}>
            <Ionicons name="paw" size={110} color="rgba(255,255,255,0.14)" />
          </View>
        </TouchableOpacity>

        {/* Three Core Feature Cards */}
        <Text style={styles.sectionHeader}>Quick Services</Text>
        <View style={styles.featureCardsRow}>
          {/* Scan Dog QR */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.featureCard}
            onPress={() => router.push('/qr-scanner')}
          >
            <View style={[styles.featureIconBox, { backgroundColor: colors.primaryMuted }]}>
              <Ionicons name="qr-code" size={24} color={colors.primary} />
            </View>
            <Text style={styles.featureTitle}>Scan Dog QR</Text>
            <Text style={styles.featureDesc}>Identify a dog instantly</Text>
          </TouchableOpacity>

          {/* Adoption */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.featureCard}
            onPress={() => router.push('/adoption')}
          >
            <View style={[styles.featureIconBox, { backgroundColor: colors.status.blueLight }]}>
              <Ionicons name="home" size={24} color={colors.status.blue} />
            </View>
            <Text style={styles.featureTitle}>Adoption</Text>
            <Text style={styles.featureDesc}>Find a dog to adopt</Text>
          </TouchableOpacity>

          {/* Vaccination */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.featureCard}
            onPress={() => router.push('/vaccination')}
          >
            <View style={[styles.featureIconBox, { backgroundColor: colors.status.greenLight }]}>
              <Ionicons name="shield-checkmark" size={24} color={colors.status.green} />
            </View>
            <Text style={styles.featureTitle}>Vaccination</Text>
            <Text style={styles.featureDesc}>Check vaccine status</Text>
          </TouchableOpacity>
        </View>

        {/* Emergency Dog Bite Fast Card */}
        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.emergencyCard}
          onPress={() => router.push('/emergency/bite-report')}
        >
          <View style={styles.emergencyIconCircle}>
            <Ionicons name="warning" size={22} color="#FFFFFF" />
          </View>
          <View style={styles.emergencyInfo}>
            <Text style={styles.emergencyTitle}>🚨 Emergency / Bite Report</Text>
            <Text style={styles.emergencyDesc}>
              Immediate fast-track incident reporting & medical advisory
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.status.red} />
        </TouchableOpacity>

        {/* Quick Statistics Counter */}
        <Text style={styles.sectionHeader}>Community Impact</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{stats.reportsSubmitted}</Text>
            <Text style={styles.statLabel}>Reports Filed</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.status.green }]}>
              {stats.dogsRescued}
            </Text>
            <Text style={styles.statLabel}>Dogs Rescued</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.status.blue }]}>
              {stats.dogsAdopted}
            </Text>
            <Text style={styles.statLabel}>Dogs Adopted</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {stats.vaccinatedDogs}
            </Text>
            <Text style={styles.statLabel}>Vaccinated</Text>
          </View>
        </View>

        {/* Map Preview Banner */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.mapPreviewCard}
          onPress={() => router.push('/(citizen)/map')}
        >
          <View style={styles.mapPreviewHeader}>
            <View style={styles.mapPreviewTitleRow}>
              <Ionicons name="map" size={18} color={colors.primary} />
              <Text style={styles.mapPreviewTitle}>Interactive Community Map</Text>
            </View>
            <Text style={styles.mapViewLink}>Open Full Map</Text>
          </View>
          <Text style={styles.mapPreviewSubtitle}>
            View live sightings, vaccinated dogs, and reported rescue cases in your vicinity.
          </Text>
        </TouchableOpacity>

        {/* Nearby Dogs Feed */}
        <View style={styles.nearbyHeaderRow}>
          <Text style={styles.sectionHeader}>Nearby Dogs</Text>
          <TouchableOpacity onPress={() => router.push('/adoption')}>
            <Text style={styles.seeAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {nearbyDogs.map((dog) => (
          <DogCard
            key={dog.dogId}
            dog={dog}
            onPress={() => router.push(`/dog/${dog.dogId}`)}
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
  userInfo: {
    flex: 1,
  },
  greetingText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  communityText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.status.red,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  profileBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 24,
  },
  heroCta: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    overflow: 'hidden',
    marginBottom: spacing.lg,
    position: 'relative',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  heroContent: {
    position: 'relative',
    zIndex: 2,
  },
  heroBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    marginBottom: 8,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
    marginBottom: spacing.md,
    maxWidth: '85%',
  },
  heroActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  heroDecorativeIcon: {
    position: 'absolute',
    right: -10,
    bottom: -15,
    zIndex: 1,
  },
  sectionHeader: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  featureCardsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: spacing.md,
  },
  featureCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  featureIconBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 14,
  },
  emergencyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.redLight,
    borderWidth: 1.5,
    borderColor: colors.status.red,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: 12,
  },
  emergencyIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.status.red,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emergencyInfo: {
    flex: 1,
  },
  emergencyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.status.redText,
  },
  emergencyDesc: {
    fontSize: 12,
    color: colors.status.redText,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.lg,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  statLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  mapPreviewCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  mapPreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  mapPreviewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mapPreviewTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  mapViewLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  mapPreviewSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  nearbyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
});
