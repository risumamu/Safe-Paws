import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  Alert,
  Platform,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getCurrentLiveLocation,
  searchWorldwideLocations,
  WorldwideLocationSearchResult,
} from '../../src/services/location/locationService';
import { doc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../src/config/firebase';
import { sanitizeForFirestore } from '../../src/utils/firestoreSanitizer';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { getDogs, subscribeToDogs } from '../../src/services/dogs/dogService';
import { getReports, subscribeToReports } from '../../src/services/reports/reportService';
import { Dog, Report } from '../../src/types';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { DogCard } from '../../src/components/DogCard';
import { ReportCard } from '../../src/components/ReportCard';
import {
  SpatialGlassCard,
  SpatialGyroWrapper,
  SpatialBackground,
} from '../../src/components/spatial';
import { SafePawsMapView, MapPin } from '../../src/components/map';

export default function CitizenHomeScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [recentReports, setRecentReports] = useState<Report[]>([]);
  const [allReports, setAllReports] = useState<Report[]>([]);
  const [filterOnly5km, setFilterOnly5km] = useState(true);

  // Citizen Home Location (Persistent 5 km Neighborhood Radar)
  const [homeLocation, setHomeLocation] = useState({
    latitude: user?.homeLatitude || 13.0827,
    longitude: user?.homeLongitude || 80.2707,
    address: user?.homeAddress || 'Anna Nagar, Chennai, Tamil Nadu',
  });
  const [showHomeModal, setShowHomeModal] = useState(false);
  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const [homeSearchResults, setHomeSearchResults] = useState<WorldwideLocationSearchResult[]>([]);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [acquiringGps, setAcquiringGps] = useState(false);

  // Haversine Distance Formula
  const calculateDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  };

  // Load saved home location from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem('safepaws_citizen_home_location').then((saved) => {
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.latitude && parsed.longitude) {
            setHomeLocation(parsed);
          }
        } catch {}
      } else if (user?.homeLatitude && user?.homeLongitude) {
        setHomeLocation({
          latitude: user.homeLatitude,
          longitude: user.homeLongitude,
          address: user.homeAddress || 'Anna Nagar, Chennai, Tamil Nadu',
        });
      }
    });
  }, [user]);

  const saveHomeLocation = async (newLoc: { latitude: number; longitude: number; address: string }) => {
    setHomeLocation(newLoc);
    await AsyncStorage.setItem('safepaws_citizen_home_location', JSON.stringify(newLoc));
    if (isFirebaseConfigured && db && user?.uid) {
      try {
        await setDoc(
          doc(db, 'users', user.uid),
          sanitizeForFirestore({
            homeLatitude: newLoc.latitude,
            homeLongitude: newLoc.longitude,
            homeAddress: newLoc.address,
            updatedAt: new Date().toISOString(),
          }),
          { merge: true }
        );
      } catch (err) {
        console.warn('Error saving home location to Firestore:', err);
      }
    }
    setShowHomeModal(false);
  };

  const handleUseCurrentGPSForHome = async () => {
    setAcquiringGps(true);
    try {
      const loc = await getCurrentLiveLocation();
      await saveHomeLocation({
        latitude: loc.latitude,
        longitude: loc.longitude,
        address: loc.shortAddress || loc.address,
      });
    } catch (err: any) {
      Alert.alert('GPS Location Error', err.message || 'Could not acquire current GPS location.');
    } finally {
      setAcquiringGps(false);
    }
  };

  const handleSearchHomeAddress = async (query: string) => {
    setHomeSearchQuery(query);
    if (query.trim().length < 3) {
      setHomeSearchResults([]);
      return;
    }
    setSearchingLocation(true);
    try {
      const results = await searchWorldwideLocations(query);
      setHomeSearchResults(results);
    } catch {
      setHomeSearchResults([]);
    } finally {
      setSearchingLocation(false);
    }
  };
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const handleLogout = async () => {
    const executeLogout = async () => {
      try {
        await logout();
        router.replace('/(auth)/login');
      } catch (e: any) {
        console.warn('Logout error:', e);
        router.replace('/(auth)/login');
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        const confirmed = window.confirm('Are you sure you want to sign out of SafePaws?');
        if (confirmed) {
          await executeLogout();
        }
      } else {
        await executeLogout();
      }
      return;
    }

    Alert.alert('Sign Out', 'Are you sure you want to sign out of SafePaws?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: executeLogout,
      },
    ]);
  };

  const loadDashboardData = async () => {
    try {
      const [dogList, reportList] = await Promise.all([getDogs(), getReports()]);
      setDogs(dogList);
      setAllReports(reportList);
      setRecentReports(reportList);
    } catch (err) {
      console.warn('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();

    // Subscribe to live cloud updates
    const unsubReports = subscribeToReports((reportList) => {
      setAllReports(reportList);
      setRecentReports(reportList);
    });

    const unsubDogs = subscribeToDogs((dogList) => {
      setDogs(dogList);
    });

    return () => {
      unsubReports();
      unsubDogs();
    };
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

  const previewPins: MapPin[] = dogs.slice(0, 6).map((d) => ({
    id: d.dogId,
    type: 'dog',
    title: d.name,
    subtitle: d.address,
    latitude: d.latitude,
    longitude: d.longitude,
    tone: d.vaccinationStatus === 'vaccinated' ? 'green' : 'orange',
    badgeLabel: d.vaccinationStatus,
  }));

  return (
    <SpatialBackground>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />

        {/* 1. ELEVATED SPATIAL TOP BAR */}
        <View style={styles.topBarWrapper}>
          <SpatialGlassCard zLevel={2} borderRadius={20} style={styles.topBarCard}>
            <View style={styles.topBarInner}>
              <TouchableOpacity
                style={styles.avatarBtn}
                onPress={() => router.push('/(citizen)/profile')}
                activeOpacity={0.8}
              >
                {user?.profileImage ? (
                  <Image source={{ uri: user.profileImage }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Ionicons name="paw" size={20} color={colors.primary} />
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.userInfo}>
                <Text style={styles.greetingText}>Hello, {user?.name || 'Citizen'} 👋</Text>
                <View style={styles.guardianPill}>
                  <View style={styles.livePulseDot} />
                  <Text style={styles.communitySub}>Verified Citizen</Text>
                </View>
              </View>

              <View style={styles.topActions}>
                <TouchableOpacity
                  style={styles.iconGlassBtn}
                  onPress={() => router.push('/search')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="search-outline" size={19} color={colors.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.iconGlassBtn}
                  onPress={() => router.push('/(citizen)/notifications')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="notifications-outline" size={19} color={colors.textSecondary} />
                  <View style={styles.notificationDot} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.iconGlassBtn, styles.logoutBtn]}
                  onPress={handleLogout}
                  activeOpacity={0.8}
                  accessibilityLabel="Sign Out"
                >
                  <Ionicons name="log-out-outline" size={19} color={colors.status.red} />
                </TouchableOpacity>
              </View>
            </View>
          </SpatialGlassCard>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary, colors.secondary]}
            />
          }
          showsVerticalScrollIndicator={false}
        >

          {/* 2. SPATIAL SEARCH BAR */}
          <TouchableOpacity onPress={() => router.push('/search')} activeOpacity={0.88}>
            <SpatialGlassCard zLevel={1} borderRadius={16} style={styles.searchGlassCard}>
              <View style={styles.searchBarInner}>
                <Ionicons name="search" size={18} color={colors.textMuted} style={{ marginRight: 10 }} />
                <Text style={styles.searchBarPlaceholder}>
                  Search street dog tag, collar QR, microchip, or report #...
                </Text>
              </View>
            </SpatialGlassCard>
          </TouchableOpacity>

          {/* 4. URGENT DOG BITE & INCIDENT DESK */}
          <TouchableOpacity onPress={() => router.push('/emergency/bite-report')} activeOpacity={0.9}>
            <SpatialGlassCard zLevel={3} borderRadius={20} style={styles.emergencyCard}>
              <View style={styles.emergencyInner}>
                <View style={styles.emergencyIconBox}>
                  <Ionicons name="medical" size={22} color={colors.status.red} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.emergencyTitle}>🚨 Urgent Dog Bite & Incident Desk</Text>
                  <Text style={styles.emergencySub}>
                    Fast report for aggressive encounters, dog bites & immediate anti-rabies triage.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.status.red} />
              </View>
            </SpatialGlassCard>
          </TouchableOpacity>

          {/* 5. 4 CANINE QUICK ACTIONS (Elevated Spatial Glass Grid) */}
          <Text style={styles.sectionHeading}>Canine Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            {/* Action 1: Report Dog */}
            <TouchableOpacity
              style={styles.actionCardTouch}
              onPress={() => router.push('/report')}
              activeOpacity={0.85}
            >
              <SpatialGlassCard zLevel={2} borderRadius={18} style={styles.actionGlassCard}>
                <View style={[styles.actionIconCircle, { backgroundColor: 'rgba(0, 210, 158, 0.16)' }]}>
                  <Ionicons name="paw" size={24} color={colors.primary} />
                </View>
                <Text style={styles.actionTitle}>Report a Stray</Text>
                <Text style={styles.actionSub}>Vision AI triage & GPS</Text>
              </SpatialGlassCard>
            </TouchableOpacity>

            {/* Action 2: Rescue Squad */}
            <TouchableOpacity
              style={styles.actionCardTouch}
              onPress={() => router.push('/emergency/bite-report')}
              activeOpacity={0.85}
            >
              <SpatialGlassCard zLevel={2} borderRadius={18} style={styles.actionGlassCard}>
                <View style={[styles.actionIconCircle, { backgroundColor: 'rgba(255, 107, 107, 0.16)' }]}>
                  <Ionicons name="shield-checkmark" size={24} color={colors.status.red} />
                </View>
                <Text style={styles.actionTitle}>Rescue Squad</Text>
                <Text style={styles.actionSub}>Fast NGO dispatch alert</Text>
              </SpatialGlassCard>
            </TouchableOpacity>

            {/* Action 3: Ear Tag Scanner */}
            <TouchableOpacity
              style={styles.actionCardTouch}
              onPress={() => router.push('/qr-scanner')}
              activeOpacity={0.85}
            >
              <SpatialGlassCard zLevel={2} borderRadius={18} glowColor="#FDE047" style={styles.actionGlassCard}>
                <View style={[styles.actionIconCircle, { backgroundColor: 'rgba(253, 224, 71, 0.20)' }]}>
                  <Ionicons name="pricetag" size={24} color="#FDE047" />
                </View>
                <Text style={styles.actionTitle}>Ear Tag Scanner</Text>
                <Text style={styles.actionSub}>Instant QR ID & profile</Text>
              </SpatialGlassCard>
            </TouchableOpacity>

            {/* Action 4: Shelters & Care */}
            <TouchableOpacity
              style={styles.actionCardTouch}
              onPress={() => router.push('/safety')}
              activeOpacity={0.85}
            >
              <SpatialGlassCard zLevel={2} borderRadius={18} style={styles.actionGlassCard}>
                <View style={[styles.actionIconCircle, { backgroundColor: 'rgba(167, 139, 250, 0.16)' }]}>
                  <Ionicons name="heart" size={24} color={colors.accentAmethyst} />
                </View>
                <Text style={styles.actionTitle}>Shelters & Help</Text>
                <Text style={styles.actionSub}>24/7 Helplines & clinics</Text>
              </SpatialGlassCard>
            </TouchableOpacity>
          </View>

          {/* 6. COMMUNITY DOG CARE STATUS (Horizontal Spatial Glass Slabs) */}
          <Text style={styles.sectionHeading}>Community Dog Care Status</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statusCardsScroll}
          >
            {/* Vaccinated */}
            <SpatialGlassCard zLevel={2} borderRadius={18} style={styles.statusGlassCard}>
              <View style={styles.statusCardHeader}>
                <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
                <Text style={[styles.statusCount, { color: colors.primary }]}>{vaccinatedCount}</Text>
              </View>
              <Text style={styles.statusLabel}>Vaccinated</Text>
              <Text style={styles.statusSub}>Verified ARV tags</Text>
            </SpatialGlassCard>

            {/* Not Vaccinated */}
            <SpatialGlassCard zLevel={2} borderRadius={18} style={styles.statusGlassCard}>
              <View style={styles.statusCardHeader}>
                <Ionicons name="alert-circle" size={20} color={colors.status.red} />
                <Text style={[styles.statusCount, { color: colors.status.red }]}>{notVaccinatedCount}</Text>
              </View>
              <Text style={styles.statusLabel}>Not Vaccinated</Text>
              <Text style={styles.statusSub}>Requires ARV drive</Text>
            </SpatialGlassCard>

            {/* Unknown */}
            <SpatialGlassCard zLevel={2} borderRadius={18} style={styles.statusGlassCard}>
              <View style={styles.statusCardHeader}>
                <Ionicons name="help-circle" size={20} color={colors.status.orange} />
                <Text style={[styles.statusCount, { color: colors.status.orange }]}>{unknownVaccineCount}</Text>
              </View>
              <Text style={styles.statusLabel}>Status Unknown</Text>
              <Text style={styles.statusSub}>Untracked dogs</Text>
            </SpatialGlassCard>

            {/* Sterilized (ABC) */}
            <SpatialGlassCard zLevel={2} borderRadius={18} style={styles.statusGlassCard}>
              <View style={styles.statusCardHeader}>
                <Ionicons name="checkmark-done" size={20} color={colors.accentAmethyst} />
                <Text style={[styles.statusCount, { color: colors.accentAmethyst }]}>{sterilizedCount}</Text>
              </View>
              <Text style={styles.statusLabel}>Sterilized (ABC)</Text>
              <Text style={styles.statusSub}>Municipal ear-notched</Text>
            </SpatialGlassCard>

            {/* Adoption Ready */}
            <SpatialGlassCard zLevel={2} borderRadius={18} style={styles.statusGlassCard}>
              <View style={styles.statusCardHeader}>
                <Ionicons name="heart" size={20} color={colors.secondary} />
                <Text style={[styles.statusCount, { color: colors.secondary }]}>{adoptableCount}</Text>
              </View>
              <Text style={styles.statusLabel}>Adoption Ready</Text>
              <Text style={styles.statusSub}>Waiting for loving homes</Text>
            </SpatialGlassCard>
          </ScrollView>

          {/* 7. NEARBY MAP RADAR BANNER */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>Nearby Radar & Hotspots</Text>
            <TouchableOpacity onPress={() => router.push('/(citizen)/map')}>
              <Text style={styles.seeAllText}>Open Full Map →</Text>
            </TouchableOpacity>
          </View>

          <SpatialGlassCard zLevel={2} borderRadius={20} style={styles.mapBannerCard}>
            <View style={styles.mapBannerContent}>
              <View style={styles.mapIconCircle}>
                <Ionicons name="navigate-circle-outline" size={26} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.mapBannerTitle}>Neighborhood Stray Dog Radar</Text>
                <Text style={styles.mapBannerSub}>
                  Live GIS tracking {dogs.length} dog locations, municipal feeding zones & vaccination drives.
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => router.push('/(citizen)/map')}
                style={styles.mapExplorePill}
                activeOpacity={0.8}
              >
                <Text style={styles.mapExploreText}>Live View</Text>
                <Ionicons name="arrow-forward" size={12} color={colors.textInverse} />
              </TouchableOpacity>
            </View>

            {/* Embedded Live Map Radar Preview */}
            <View style={styles.miniMapWrapper}>
              <SafePawsMapView
                pins={previewPins}
                initialLatitude={dogs[0]?.latitude || 13.0827}
                initialLongitude={dogs[0]?.longitude || 80.2707}
                initialZoom={12}
                mapTheme="roadmap"
                showControls={false}
                interactive={true}
                onSelectPin={() => router.push('/(citizen)/map')}
                style={StyleSheet.absoluteFill}
              />
            </View>

            <View style={styles.mapPinsRow}>
              <Text style={styles.pinTag}>🐕 {dogs.length} Reported Dogs</Text>
              <Text style={styles.pinTag}>🏥 Vet Clinics</Text>
              <Text style={styles.pinTag}>🐾 Shelters</Text>
              <Text style={styles.pinTag}>⚠️ Caution Zones</Text>
            </View>
          </SpatialGlassCard>

          {/* 8. RECENT REPORTS & 5 KM NEIGHBORHOOD RADAR */}
          <View style={styles.neighborhoodRadarCard}>
            <View style={styles.neighborhoodHeader}>
              <View style={styles.homeIconBox}>
                <Ionicons name="home" size={18} color="#00D29E" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.radarTitleRow}>
                  <Text style={styles.neighborhoodTitle}>Neighborhood Radar (5 km)</Text>
                  <View style={styles.activeRadarPill}>
                    <View style={styles.greenPulseDot} />
                    <Text style={styles.activeRadarText}>5 KM ACTIVE</Text>
                  </View>
                </View>
                <Text style={styles.neighborhoodAddress} numberOfLines={1}>
                  🏡 {homeLocation.address}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.setHomeBtn}
                onPress={() => setShowHomeModal(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="location-outline" size={14} color="#00D29E" />
                <Text style={styles.setHomeBtnText}>Change</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionHeading}>Recent Reports & Statuses</Text>
              <Text style={styles.sectionSubHeading}>
                {filterOnly5km
                  ? `Showing reported dogs within 5 km of your residence`
                  : `Showing all citywide community reports`}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setFilterOnly5km(!filterOnly5km)}
              style={styles.toggleRadarFilter}
            >
              <Ionicons
                name={filterOnly5km ? 'globe-outline' : 'locate-outline'}
                size={14}
                color={colors.primary}
              />
              <Text style={styles.toggleRadarText}>
                {filterOnly5km ? 'View Citywide' : '5 km Only'}
              </Text>
            </TouchableOpacity>
          </View>

          {(() => {
            const reportsToDisplay = (allReports.length > 0 ? allReports : recentReports)
              .map((r) => {
                const distanceKm = calculateDistanceKm(
                  homeLocation.latitude,
                  homeLocation.longitude,
                  r.latitude,
                  r.longitude
                );
                return { ...r, distanceKm };
              })
              .filter((r) => (filterOnly5km ? r.distanceKm <= 5.0 : true));

            if (reportsToDisplay.length === 0) {
              return (
                <SpatialGlassCard zLevel={1} borderRadius={18}>
                  <View style={styles.emptyCardInner}>
                    <Ionicons name="shield-checkmark" size={28} color="#00D29E" />
                    <Text style={styles.emptyTitle}>Neighborhood Clear & Safe</Text>
                    <Text style={styles.emptyText}>
                      No street dog incidents or bite reports within 5 km of your home. Your immediate neighborhood is peaceful! 🐾
                    </Text>
                    <TouchableOpacity
                      style={styles.showAllEmptyBtn}
                      onPress={() => setFilterOnly5km(false)}
                    >
                      <Text style={styles.showAllEmptyBtnText}>
                        View All Reports ({allReports.length})
                      </Text>
                    </TouchableOpacity>
                  </View>
                </SpatialGlassCard>
              );
            }

            return reportsToDisplay.slice(0, 4).map((report) => (
              <View key={report.reportId} style={styles.reportCardWrapper}>
                <View style={styles.distanceTagRow}>
                  <View style={styles.distanceTagPill}>
                    <Ionicons name="navigate" size={11} color="#00D29E" />
                    <Text style={styles.distanceTagText}>
                      {report.distanceKm !== undefined ? `${report.distanceKm} km from home` : 'Within neighborhood'}
                    </Text>
                  </View>
                </View>
                <ReportCard
                  report={report}
                  onPress={() => router.push(`/(citizen)/reports/${report.reportId}` as any)}
                />
              </View>
            ));
          })()}

          {/* 9. RECENT COMMUNITY DOGS */}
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
      {/* Home Location Setup Modal */}
      <Modal
        visible={showHomeModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowHomeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalDragBar} />
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalSheetTitle}>Set Home Residence Location</Text>
                <Text style={styles.modalSheetSub}>
                  SafePaws shows reported dogs within 5 km of your home
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowHomeModal(false)} style={styles.closeModalBtn}>
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Current GPS Button */}
            <TouchableOpacity
              style={styles.gpsAutoBtn}
              onPress={handleUseCurrentGPSForHome}
              disabled={acquiringGps}
              activeOpacity={0.8}
            >
              {acquiringGps ? (
                <ActivityIndicator size="small" color="#08131F" />
              ) : (
                <Ionicons name="navigate-circle" size={22} color="#08131F" />
              )}
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.gpsAutoBtnTitle}>Use Current GPS Location</Text>
                <Text style={styles.gpsAutoBtnSub}>Accurate to device location sensors</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.orDividerRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>OR SEARCH HOUSE ADDRESS</Text>
              <View style={styles.orLine} />
            </View>

            {/* Address Search Input */}
            <View style={styles.homeSearchInputRow}>
              <Ionicons name="search" size={18} color="#94A8C0" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.homeSearchInput}
                placeholder="Type street, colony, or apartment name..."
                placeholderTextColor="#627D98"
                value={homeSearchQuery}
                onChangeText={handleSearchHomeAddress}
                autoCorrect={false}
              />
              {searchingLocation && <ActivityIndicator size="small" color="#00D29E" />}
            </View>

            {/* Results List */}
            <ScrollView style={styles.searchResultsList} keyboardShouldPersistTaps="handled">
              {homeSearchResults.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.searchResultItem}
                  onPress={() =>
                    saveHomeLocation({
                      latitude: item.latitude,
                      longitude: item.longitude,
                      address: item.shortName || item.displayName,
                    })
                  }
                  activeOpacity={0.7}
                >
                  <Ionicons name="location" size={18} color="#00D29E" style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultShortName}>{item.shortName}</Text>
                    <Text style={styles.resultFullName} numberOfLines={1}>
                      {item.displayName}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#627D98" />
                </TouchableOpacity>
              ))}

              {homeSearchQuery.length >= 3 && homeSearchResults.length === 0 && !searchingLocation && (
                <View style={styles.noResultsBox}>
                  <Text style={styles.noResultsText}>
                    No locations found. Try entering city name or landmark.
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SpatialBackground>
  );
}

const styles = StyleSheet.create({
  neighborhoodRadarCard: {
    backgroundColor: 'rgba(15, 34, 54, 0.95)',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 210, 158, 0.35)',
    marginBottom: spacing.md,
  },
  neighborhoodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  homeIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0, 210, 158, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radarTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  neighborhoodTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  activeRadarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 210, 158, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
  },
  greenPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00D29E',
  },
  activeRadarText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#00D29E',
    letterSpacing: 0.5,
  },
  neighborhoodAddress: {
    fontSize: 12,
    color: '#CBD5E1',
    marginTop: 2,
  },
  setHomeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 210, 158, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.3)',
  },
  setHomeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00D29E',
  },
  sectionSubHeading: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  toggleRadarFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    gap: 4,
  },
  toggleRadarText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 6,
  },
  showAllEmptyBtn: {
    marginTop: spacing.md,
    backgroundColor: 'rgba(0, 210, 158, 0.16)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  showAllEmptyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#00D29E',
  },
  reportCardWrapper: {
    position: 'relative',
    marginBottom: spacing.xs,
  },
  distanceTagRow: {
    position: 'absolute',
    top: 10,
    right: 14,
    zIndex: 10,
  },
  distanceTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(8, 19, 31, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
  },
  distanceTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#00D29E',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalDragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#234973',
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  modalSheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalSheetSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeModalBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsAutoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00D29E',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  gpsAutoBtnTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#08131F',
  },
  gpsAutoBtnSub: {
    fontSize: 11,
    color: '#064E3B',
    marginTop: 1,
  },
  orDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.sm,
    gap: 10,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  orText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  homeSearchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  homeSearchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  searchResultsList: {
    maxHeight: 220,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  resultShortName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  resultFullName: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  noResultsBox: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  noResultsText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  topBarWrapper: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  topBarCard: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.primary,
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
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  guardianPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  communitySub: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconGlassBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutBtn: {
    backgroundColor: 'rgba(255, 107, 107, 0.12)',
    borderColor: 'rgba(255, 107, 107, 0.3)',
  },
  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.status.red,
  },
  scrollContent: {
    padding: spacing.md,
    gap: 16,
    paddingBottom: 110,
  },
  searchGlassCard: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 48,
  },
  searchBarPlaceholder: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
    flex: 1,
  },
  aiHeroCard: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  aiHeroInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  aiHeroIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiHeroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiHeroTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  spatialVisionPill: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
  },
  spatialVisionPillText: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.primary,
    letterSpacing: 0.6,
  },
  aiHeroSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 16,
  },
  chevronCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emergencyCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.35)',
    backgroundColor: colors.surface,
  },
  emergencyInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  emergencyIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 107, 107, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emergencyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.status.red,
  },
  emergencySub: {
    fontSize: 11,
    color: '#FF8787',
    marginTop: 2,
    lineHeight: 15,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCardTouch: {
    width: '48%',
  },
  actionGlassCard: {
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  actionSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  statusCardsScroll: {
    gap: 12,
    paddingVertical: 4,
  },
  statusGlassCard: {
    width: 136,
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusCount: {
    fontSize: 20,
    fontWeight: '900',
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statusSub: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  mapBannerCard: {
    padding: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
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
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  mapBannerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  mapExplorePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  mapExploreText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textInverse,
  },
  miniMapWrapper: {
    height: 160,
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.border,
    position: 'relative',
    backgroundColor: colors.surfaceSubtle,
  },
  mapPinsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 14,
  },
  pinTag: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.35)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  emptyCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
    flex: 1,
  },
});
