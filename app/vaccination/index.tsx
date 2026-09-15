import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Dog, VaccinationStatus } from '../../src/types';
import { getAllDogs } from '../../src/services/dogs/dogService';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { StatusBadge } from '../../src/components/StatusBadge';
import { Loading } from '../../src/components/Loading';
import { EmptyState } from '../../src/components/EmptyState';
import { getVaccineStatusLabel } from '../../src/utils/formatters';

export default function VaccinationCatalogScreen() {
  const router = useRouter();
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchId, setSearchId] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'vaccinated' | 'not_vaccinated' | 'due_soon'>('all');

  const fetchRecords = async () => {
    try {
      const all = await getAllDogs();
      setDogs(all);
    } catch (e) {
      console.warn('Error fetching vaccination catalog:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRecords();
    setRefreshing(false);
  };

  const filteredDogs = dogs.filter((d) => {
    if (searchId.trim()) {
      const q = searchId.toLowerCase();
      const match =
        d.dogId.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.address.toLowerCase().includes(q);
      if (!match) return false;
    }

    if (statusFilter !== 'all') {
      if (statusFilter === 'vaccinated' && d.vaccinationStatus !== 'vaccinated') return false;
      if (statusFilter === 'not_vaccinated' && d.vaccinationStatus !== 'not_vaccinated') return false;
      if (statusFilter === 'due_soon' && d.vaccinationStatus !== 'due_soon') return false;
    }

    return true;
  });

  const handleRequestVaccination = (dog: Dog) => {
    Alert.alert(
      'Request Anti-Rabies Vaccination',
      `Submit vaccination dispatch request for ${dog.name} (${dog.dogId}) at ${dog.address}? Municipal veterinary patrol will be scheduled.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Request Shot',
          onPress: () => {
            Alert.alert(
              'Request Scheduled! 💉',
              `Vaccination ticket generated for ${dog.name}. Scheduled for next community immunization run.`
            );
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>💉 Vaccination Registry</Text>
          <Text style={styles.headerSubtitle}>Monitor rabies immunization & community booster schedules</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* Search Input */}
      <View style={styles.searchRow}>
        <View style={styles.searchWrapper}>
          <Ionicons name="search" size={18} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search dog ID (e.g. SP-DOG-0001) or location..."
            placeholderTextColor={colors.textMuted}
            value={searchId}
            onChangeText={setSearchId}
          />
          {searchId ? (
            <TouchableOpacity onPress={() => setSearchId('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {[
          { id: 'all', label: 'All Dogs' },
          { id: 'vaccinated', label: 'Vaccinated' },
          { id: 'due_soon', label: 'Due Soon' },
          { id: 'not_vaccinated', label: 'Unvaccinated' },
        ].map((item) => {
          const sel = statusFilter === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setStatusFilter(item.id as any)}
              style={[styles.filterChip, sel && styles.filterChipActive]}
            >
              <Text style={[styles.filterChipText, sel && styles.filterChipTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <Loading message="Loading vaccination passports..." />
      ) : (
        <FlatList
          data={filteredDogs}
          keyExtractor={(item) => item.dogId}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => {
            const isVaccinated = item.vaccinationStatus === 'vaccinated';
            const isDueSoon = item.vaccinationStatus === 'due_soon';

            return (
              <View style={styles.dogCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.dogNameGroup}>
                    <Text style={styles.dogName}>🐕 {item.name}</Text>
                    <Text style={styles.dogIdBadge}>{item.dogId}</Text>
                  </View>

                  <StatusBadge
                    label={getVaccineStatusLabel(item.vaccinationStatus)}
                    tone={isVaccinated ? 'green' : isDueSoon ? 'orange' : 'red'}
                    iconName={isVaccinated ? 'shield-checkmark' : isDueSoon ? 'time' : 'alert-circle'}
                  />
                </View>

                <Text style={styles.addressText} numberOfLines={1}>
                  📍 {item.address}
                </Text>

                <View style={styles.detailsRow}>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>Rabies Status</Text>
                    <Text
                      style={[
                        styles.detailValue,
                        { color: isVaccinated ? colors.status.greenText : colors.status.redText },
                      ]}
                    >
                      {isVaccinated ? '✓ Completed' : isDueSoon ? 'Booster Due Soon' : 'Pending / Required'}
                    </Text>
                  </View>

                  <View style={styles.detailBox}>
                    <Text style={styles.detailLabel}>Sterilization</Text>
                    <Text style={styles.detailValue}>
                      {item.sterilizationStatus ? '✓ Ear-Notched' : 'Pending'}
                    </Text>
                  </View>
                </View>

                {/* Card Actions */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.viewPassportBtn}
                    onPress={() => router.push(`/vaccination/${item.dogId}`)}
                  >
                    <Ionicons name="document-text-outline" size={16} color={colors.primary} />
                    <Text style={styles.viewPassportText}>View Passport</Text>
                  </TouchableOpacity>

                  {!isVaccinated && (
                    <TouchableOpacity
                      style={styles.requestBtn}
                      onPress={() => handleRequestVaccination(item)}
                    >
                      <Ionicons name="medkit-outline" size={16} color={colors.status.redText} />
                      <Text style={styles.requestBtnText}>Request Vaccination</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              iconName="shield-outline"
              title="No Dogs Found"
              description="No dog records matching your vaccination query."
              actionTitle="Show All"
              onAction={() => {
                setSearchId('');
                setStatusFilter('all');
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
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceSubtle,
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
  dogCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  dogNameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dogName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dogIdBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  addressText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  detailsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    gap: 12,
    marginBottom: spacing.sm,
  },
  detailBox: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  viewPassportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryMuted,
    gap: 6,
  },
  viewPassportText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  requestBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    backgroundColor: colors.status.redLight,
    gap: 6,
  },
  requestBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.status.redText,
  },
});
