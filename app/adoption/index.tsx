import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  RefreshControl,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Dog } from '../../src/types';
import { getAdoptableDogs } from '../../src/services/adoption/adoptionService';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { DogCard } from '../../src/components/DogCard';
import { Loading } from '../../src/components/Loading';
import { EmptyState } from '../../src/components/EmptyState';

export default function AdoptionCatalogScreen() {
  const router = useRouter();
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGender, setSelectedGender] = useState<string>('all');
  const [vaccineFilter, setVaccineFilter] = useState<boolean>(false);
  const [showHowToModal, setShowHowToModal] = useState<boolean>(false);

  const fetchDogs = async () => {
    try {
      const list = await getAdoptableDogs();
      setDogs(list);
    } catch (e) {
      console.warn('Error fetching adoptable dogs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDogs();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDogs();
    setRefreshing(false);
  };

  const filteredDogs = dogs.filter((d) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matches =
        d.name.toLowerCase().includes(q) ||
        d.dogId.toLowerCase().includes(q) ||
        d.address.toLowerCase().includes(q) ||
        d.color.toLowerCase().includes(q);
      if (!matches) return false;
    }

    if (selectedGender !== 'all' && d.gender !== selectedGender) {
      return false;
    }

    if (vaccineFilter && d.vaccinationStatus !== 'vaccinated') {
      return false;
    }

    return true;
  });

  return (
    <View style={styles.container}>
      {/* Top App Bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>🏠 Dog Adoption</Text>
          <Text style={styles.headerSubtitle}>Verified community dogs ready for loving homes</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/adoption/my-applications')}
          style={styles.myAppsHeaderBtn}
          activeOpacity={0.8}
        >
          <Ionicons name="clipboard-outline" size={16} color="#08131F" />
          <Text style={styles.myAppsHeaderText}>My Apps</Text>
        </TouchableOpacity>
      </View>

      {/* How to Adopt & Applications Quick Action Bar */}
      <View style={styles.quickBarRow}>
        <TouchableOpacity
          style={styles.howToAdoptPill}
          onPress={() => setShowHowToModal(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="help-circle-outline" size={16} color={colors.primary} />
          <Text style={styles.howToAdoptText}>How Adoption Works</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.trackAppsPill}
          onPress={() => router.push('/adoption/my-applications')}
          activeOpacity={0.8}
        >
          <Ionicons name="time-outline" size={16} color={colors.secondary} />
          <Text style={styles.trackAppsText}>Track Submitted Requests →</Text>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <View style={styles.searchRow}>
        <View style={styles.searchWrapper}>
          <Ionicons name="search" size={18} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, ID, breed, or color..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Filter Chips */}
      <View style={styles.filtersContainer}>
        {/* Gender Filters */}
        <TouchableOpacity
          onPress={() => setSelectedGender('all')}
          style={[styles.filterChip, selectedGender === 'all' && styles.filterChipActive]}
        >
          <Text style={[styles.filterChipText, selectedGender === 'all' && styles.filterChipTextActive]}>
            All Dogs
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSelectedGender('male')}
          style={[styles.filterChip, selectedGender === 'male' && styles.filterChipActive]}
        >
          <Text style={[styles.filterChipText, selectedGender === 'male' && styles.filterChipTextActive]}>
            Male
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSelectedGender('female')}
          style={[styles.filterChip, selectedGender === 'female' && styles.filterChipActive]}
        >
          <Text style={[styles.filterChipText, selectedGender === 'female' && styles.filterChipTextActive]}>
            Female
          </Text>
        </TouchableOpacity>

        {/* Vaccinated Only Toggle */}
        <TouchableOpacity
          onPress={() => setVaccineFilter(!vaccineFilter)}
          style={[styles.filterChip, vaccineFilter && styles.filterChipActive]}
        >
          <Ionicons
            name="shield-checkmark"
            size={14}
            color={vaccineFilter ? '#08131F' : colors.textSecondary}
          />
          <Text style={[styles.filterChipText, vaccineFilter && styles.filterChipTextActive]}>
            Vaccinated
          </Text>
        </TouchableOpacity>
      </View>

      {/* Dog List */}
      {loading ? (
        <Loading message="Loading adoptable dogs..." />
      ) : (
        <FlatList
          data={filteredDogs}
          keyExtractor={(item) => item.dogId}
          renderItem={({ item }) => (
            <DogCard
              dog={item}
              onPress={() => router.push(`/dog/${item.dogId}`)}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <EmptyState
              iconName="heart-dislike-outline"
              title="No Dogs Found"
              description="No adoptable dogs match your current filter settings. Try resetting filters."
              actionTitle="Reset Filters"
              onAction={() => {
                setSearchQuery('');
                setSelectedGender('all');
                setVaccineFilter(false);
              }}
            />
          }
        />
      )}

      {/* How Adoption Works Modal */}
      <Modal visible={showHowToModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Ionicons name="paw" size={24} color={colors.primary} />
                <Text style={styles.modalTitle}>How SafePaws Adoption Works</Text>
              </View>
              <TouchableOpacity onPress={() => setShowHowToModal(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalStepsList}>
              <View style={styles.stepItem}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNumText}>1</Text></View>
                <View style={styles.stepTextGroup}>
                  <Text style={styles.stepHeading}>Browse Rescued & Vaccinated Dogs</Text>
                  <Text style={styles.stepBody}>Each dog has a verified digital medical passport with rabies vaccinations & sterilization recorded.</Text>
                </View>
              </View>

              <View style={styles.stepItem}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNumText}>2</Text></View>
                <View style={styles.stepTextGroup}>
                  <Text style={styles.stepHeading}>Citizen Identity & Phone Verification</Text>
                  <Text style={styles.stepBody}>Verify your citizen Aadhaar / Govt ID and mobile phone with instant OTP authentication to establish legal guardianship.</Text>
                </View>
              </View>

              <View style={styles.stepItem}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNumText}>3</Text></View>
                <View style={styles.stepTextGroup}>
                  <Text style={styles.stepHeading}>Living Environment Evaluation</Text>
                  <Text style={styles.stepBody}>Confirm residential details, family agreement, balcony/yard security, and daily care time commitments.</Text>
                </View>
              </View>

              <View style={styles.stepItem}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNumText}>4</Text></View>
                <View style={styles.stepTextGroup}>
                  <Text style={styles.stepHeading}>Shelter Screening & Home Visit</Text>
                  <Text style={styles.stepBody}>Blue Cross or municipal NGO coordinators conduct a friendly home visit to ensure mutual comfort with the dog.</Text>
                </View>
              </View>

              <View style={styles.stepItem}>
                <View style={[styles.stepNumCircle, { backgroundColor: colors.primary }]}><Text style={[styles.stepNumText, { color: '#08131F' }]}>5</Text></View>
                <View style={styles.stepTextGroup}>
                  <Text style={styles.stepHeading}>Handover & QR Microchip Transfer</Text>
                  <Text style={styles.stepBody}>Digital adoption certificate is issued, and ownership is permanently linked to the dog's smart QR collar tag.</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity style={styles.gotItBtn} onPress={() => setShowHowToModal(false)}>
              <Text style={styles.gotItText}>Got It, Let's Adopt 🐾</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08131F',
  },
  header: {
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
  headerTitleBox: {
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  myAppsHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.md,
  },
  myAppsHeaderText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#08131F',
  },
  quickBarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: 10,
    backgroundColor: colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  howToAdoptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.3)',
  },
  howToAdoptText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  trackAppsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trackAppsText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.secondary,
  },
  searchRow: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#FFFFFF',
  },
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#08131F',
    fontWeight: '800',
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  closeBtn: {
    padding: 4,
  },
  modalStepsList: {
    gap: 12,
    marginVertical: spacing.sm,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNumCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  stepNumText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
  },
  stepTextGroup: {
    flex: 1,
  },
  stepHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepBody: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  gotItBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  gotItText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#08131F',
  },
});
