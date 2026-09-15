import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Dog, VaccineRecord } from '../../src/types';
import { getDogById } from '../../src/services/dogs/dogService';
import { getVaccinationsForDog } from '../../src/services/vaccination/vaccineService';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { StatusBadge } from '../../src/components/StatusBadge';
import { Button } from '../../src/components/Button';
import { formatDate, getVaccineStatusLabel } from '../../src/utils/formatters';

export default function DogVaccinePassportScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [dog, setDog] = useState<Dog | null>(null);
  const [vaccines, setVaccines] = useState<VaccineRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        const d = await getDogById(id);
        setDog(d);
        if (d) {
          const v = await getVaccinationsForDog(d.dogId);
          setVaccines(v);
        }
      } catch (e) {
        console.warn('Error loading passport:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const handleRequestBooster = () => {
    Alert.alert(
      'Request Booster Dose',
      `Submit booster request for ${dog?.name || 'this dog'}? Municipal mobile clinic will be alerted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit Request',
          onPress: () => {
            Alert.alert('Booster Request Logged', 'A municipal clinic has queued this booster dose.');
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!dog) {
    return (
      <View style={styles.center}>
        <Text>Dog record not found.</Text>
      </View>
    );
  }

  const isVaccinated = dog.vaccinationStatus === 'vaccinated';

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Vaccine Passport: {dog.dogId}</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Passport Certificate Card */}
        <View style={styles.passportCard}>
          <View style={styles.passportHeader}>
            <Ionicons name="shield-checkmark" size={32} color={colors.primary} />
            <View style={styles.passportHeaderInfo}>
              <Text style={styles.certTitle}>Official Immunization Record</Text>
              <Text style={styles.certSub}>SafePaws Anti-Rabies & Welfare Network</Text>
            </View>
          </View>

          <View style={styles.passportDivider} />

          <View style={styles.dogSummaryRow}>
            <View>
              <Text style={styles.summaryName}>🐕 {dog.name}</Text>
              <Text style={styles.summaryTag}>Tag ID: {dog.dogId}</Text>
            </View>
            <StatusBadge
              label={getVaccineStatusLabel(dog.vaccinationStatus)}
              tone={isVaccinated ? 'green' : 'red'}
              size="medium"
            />
          </View>
        </View>

        {/* Immunization History */}
        <Text style={styles.sectionTitle}>Administered Vaccines</Text>

        {vaccines.length > 0 ? (
          vaccines.map((v) => (
            <View key={v.vaccinationId} style={styles.recordCard}>
              <View style={styles.recordTopRow}>
                <Text style={styles.vaccineName}>{v.vaccineName}</Text>
                <View style={styles.verifiedBadge}>
                  <Ionicons name="checkmark-circle" size={14} color={colors.status.green} />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              </View>

              <View style={styles.datesGrid}>
                <View style={styles.dateBox}>
                  <Text style={styles.dateLabel}>Date Given</Text>
                  <Text style={styles.dateVal}>{formatDate(v.vaccinationDate)}</Text>
                </View>
                <View style={styles.dateBox}>
                  <Text style={styles.dateLabel}>Next Due</Text>
                  <Text style={[styles.dateVal, { color: colors.primaryDark }]}>
                    {formatDate(v.nextDueDate)}
                  </Text>
                </View>
              </View>

              {v.batchNumber && (
                <Text style={styles.batchText}>Batch Ref: {v.batchNumber}</Text>
              )}

              {v.veterinarianName && (
                <Text style={styles.vetText}>Practitioner: {v.veterinarianName}</Text>
              )}

              {v.notes ? <Text style={styles.notesText}>Notes: {v.notes}</Text> : null}
            </View>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="alert-circle-outline" size={36} color={colors.status.red} />
            <Text style={styles.emptyTitle}>No Recorded Vaccines</Text>
            <Text style={styles.emptyDesc}>
              This dog has not received verified immunization yet.
            </Text>
          </View>
        )}

        <Button
          title="Request Rabies Booster"
          onPress={handleRequestBooster}
          variant="secondary"
          size="large"
          style={styles.boosterBtn}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBar: {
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
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  content: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  passportCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    marginBottom: spacing.lg,
  },
  passportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  passportHeaderInfo: {
    flex: 1,
  },
  certTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  certSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  passportDivider: {
    height: 1,
    backgroundColor: '#A7F3D0',
    marginVertical: spacing.md,
  },
  dogSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  summaryTag: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  recordCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  recordTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  vaccineName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.status.greenLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.status.greenText,
  },
  datesGrid: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: 12,
    marginBottom: spacing.sm,
  },
  dateBox: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  dateVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  batchText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  vetText: {
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '500',
    marginBottom: 2,
  },
  notesText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 4,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  boosterBtn: {
    marginTop: spacing.md,
  },
});
