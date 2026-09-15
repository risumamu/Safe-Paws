import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Dog, DogGender } from '../../src/types';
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
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>🏠 Dog Adoption</Text>
          <Text style={styles.headerSubtitle}>Give a rescued street dog a loving, permanent home</Text>
        </View>
        <View style={{ width: 32 }} />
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
            All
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
            color={vaccineFilter ? colors.primaryDark : colors.textSecondary}
          />
          <Text style={[styles.filterChipText, vaccineFilter && styles.filterChipTextActive]}>
            Vaccinated Only
          </Text>
        </TouchableOpacity>
      </View>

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
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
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
    fontSize: 14,
    color: colors.textPrimary,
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
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: 24,
  },
});
