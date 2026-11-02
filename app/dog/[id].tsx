import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Dog, VaccineRecord, MedicalRecord } from '../../src/types';
import { getDogById } from '../../src/services/dogs/dogService';
import { getVaccinationsForDog } from '../../src/services/vaccination/vaccineService';
import { getMedicalRecordsForDog } from '../../src/services/medical/medicalService';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { StatusBadge } from '../../src/components/StatusBadge';
import { Button } from '../../src/components/Button';
import { EarTagPreviewModal } from '../../src/components/EarTagPreviewModal';
import {
  formatDate,
  getHealthStatusLabel,
  getVaccineStatusLabel,
  getAdoptionStatusLabel,
} from '../../src/utils/formatters';

export default function DogProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [dog, setDog] = useState<Dog | null>(null);
  const [vaccines, setVaccines] = useState<VaccineRecord[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tagModalVisible, setTagModalVisible] = useState(false);

  useEffect(() => {
    async function loadDogDetails() {
      if (!id) return;
      try {
        const foundDog = await getDogById(id);
        setDog(foundDog);

        if (foundDog) {
          const vList = await getVaccinationsForDog(foundDog.dogId);
          setVaccines(vList);

          const mList = await getMedicalRecordsForDog(foundDog.dogId);
          setMedicalRecords(mList);
        }
      } catch (err) {
        console.warn('Error loading dog profile:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDogDetails();
  }, [id]);

  const handleShare = async () => {
    if (!dog) return;
    try {
      await Share.share({
        message: `Check out ${dog.name} (${dog.dogId}) on SafePaws AI! Health: ${dog.healthStatus}, Vaccination: ${dog.vaccinationStatus}. Location: ${dog.address}`,
      });
    } catch {}
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading dog passport...</Text>
      </View>
    );
  }

  if (!dog) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="paw-outline" size={48} color={colors.textMuted} />
        <Text style={styles.errorTitle}>Dog Profile Not Found</Text>
        <Button
          title="Back to Home"
          onPress={() => router.replace('/(citizen)/home')}
          style={{ marginTop: spacing.md }}
        />
      </View>
    );
  }

  const isVaccinated = dog.vaccinationStatus === 'vaccinated';
  const isAvailable = dog.adoptionStatus === 'available';

  return (
    <View style={styles.container}>
      {/* Navigation Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.topBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>{dog.dogId}</Text>
        <TouchableOpacity onPress={handleShare} style={styles.topBtn}>
          <Ionicons name="share-social-outline" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Hero Photo */}
        <View style={styles.imageWrapper}>
          <Image source={{ uri: dog.photoUrl }} style={styles.dogPhoto} resizeMode="cover" />
          <View style={styles.qrBadge}>
            <Ionicons name="qr-code" size={14} color="#FFFFFF" />
            <Text style={styles.qrBadgeText}>{dog.qrCode}</Text>
          </View>
        </View>

        {/* Title Header Card */}
        <View style={styles.headerCard}>
          <View style={styles.nameRow}>
            <Text style={styles.dogName}>🐕 {dog.name}</Text>
            <View style={styles.idChip}>
              <Text style={styles.idChipText}>{dog.dogId}</Text>
            </View>
          </View>

          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={15} color={colors.primary} />
            <Text style={styles.locationText}>{dog.address}</Text>
          </View>

          {/* Status Indicators Grid */}
          <View style={styles.statusGrid}>
            <View style={styles.statusBox}>
              <Text style={styles.statusBoxLabel}>Health</Text>
              <StatusBadge
                label={getHealthStatusLabel(dog.healthStatus)}
                tone={dog.healthStatus === 'healthy' ? 'green' : 'red'}
              />
            </View>

            <View style={styles.statusBox}>
              <Text style={styles.statusBoxLabel}>Vaccination</Text>
              <StatusBadge
                label={isVaccinated ? 'Vaccinated' : 'Unvaccinated'}
                tone={isVaccinated ? 'green' : 'red'}
              />
            </View>

            <View style={styles.statusBox}>
              <Text style={styles.statusBoxLabel}>Adoption</Text>
              <StatusBadge
                label={getAdoptionStatusLabel(dog.adoptionStatus)}
                tone={isAvailable ? 'blue' : 'gray'}
              />
            </View>
          </View>
        </View>

        {/* Action Buttons Bar */}
        <View style={styles.actionsBar}>
          <TouchableOpacity
            style={styles.earTagCtaBtn}
            onPress={() => setTagModalVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="pricetag" size={16} color="#0F172A" />
            <Text style={styles.earTagCtaText}>Official Ear Tag</Text>
          </TouchableOpacity>

          {isAvailable && (
            <Button
              title="Apply for Adoption"
              onPress={() => router.push(`/adoption/apply?dogId=${dog.dogId}&name=${encodeURIComponent(dog.name)}`)}
              variant="primary"
              size="medium"
              style={styles.actionBtnPrimary}
            />
          )}

          <Button
            title="Report Concern"
            onPress={() => router.push('/report')}
            variant="outline"
            size="medium"
            style={styles.actionBtnOutline}
          />
        </View>

        {/* Section 1: Basic Attributes */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>Basic Details</Text>
          <View style={styles.attributesRow}>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Age</Text>
              <Text style={styles.attrValue}>{dog.age}</Text>
            </View>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Gender</Text>
              <Text style={styles.attrValue}>{dog.gender}</Text>
            </View>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Size</Text>
              <Text style={styles.attrValue}>{dog.size}</Text>
            </View>
            <View style={styles.attributeItem}>
              <Text style={styles.attrLabel}>Color</Text>
              <Text style={styles.attrValue}>{dog.color}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.attributeItem}>
            <Text style={styles.attrLabel}>Sterilization (ABC)</Text>
            <Text style={styles.attrValue}>
              {dog.sterilizationStatus ? '✓ Ear-Notched (Sterilized)' : 'Pending Sterilization'}
            </Text>
          </View>

          {dog.behaviorNotes ? (
            <View style={[styles.attributeItem, { marginTop: spacing.sm }]}>
              <Text style={styles.attrLabel}>Behavior & Temperament</Text>
              <Text style={styles.attrValue}>{dog.behaviorNotes}</Text>
            </View>
          ) : null}

          <View style={[styles.attributeItem, { marginTop: spacing.sm }]}>
            <Text style={styles.attrLabel}>About</Text>
            <Text style={styles.attrValue}>{dog.description}</Text>
          </View>
        </View>

        {/* Section 2: Vaccination Passport */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionTitle}>Vaccination Passport</Text>
            <TouchableOpacity onPress={() => router.push(`/vaccination/${dog.dogId}`)}>
              <Text style={styles.viewAllLink}>View Passport</Text>
            </TouchableOpacity>
          </View>

          {vaccines.length > 0 ? (
            vaccines.map((v) => (
              <View key={v.vaccinationId} style={styles.vaccineCard}>
                <Ionicons name="shield-checkmark" size={20} color={colors.status.green} />
                <View style={styles.vaccineInfo}>
                  <Text style={styles.vaccineTitle}>{v.vaccineName}</Text>
                  <Text style={styles.vaccineDate}>
                    Administered: {formatDate(v.vaccinationDate)} • Next Due: {formatDate(v.nextDueDate)}
                  </Text>
                  {v.veterinarianName && (
                    <Text style={styles.vaccineVet}>By: {v.veterinarianName}</Text>
                  )}
                </View>
              </View>
            ))
          ) : (
            <View style={styles.unvaccinatedWarning}>
              <Ionicons name="alert-circle" size={20} color={colors.status.red} />
              <View style={styles.warningTextContainer}>
                <Text style={styles.warningTitle}>No Verified Vaccines On Record</Text>
                <Text style={styles.warningDesc}>
                  This dog is unvaccinated or awaiting community booster records.
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Section 3: Clinical & Medical History */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>Clinical Medical History</Text>
          {medicalRecords.length > 0 ? (
            medicalRecords.map((m) => (
              <View key={m.recordId} style={styles.medicalItem}>
                <View style={styles.medicalHeader}>
                  <Text style={styles.medicalDiag}>{m.diagnosis}</Text>
                  <Text style={styles.medicalDate}>{formatDate(m.createdAt)}</Text>
                </View>
                <Text style={styles.medicalDetail}>
                  <Text style={styles.boldLabel}>Treatment: </Text>
                  {m.treatment}
                </Text>
                <Text style={styles.medicalDetail}>
                  <Text style={styles.boldLabel}>Medication: </Text>
                  {m.medication}
                </Text>
                <Text style={styles.medicalVet}>Attending Vet: {m.veterinarianName}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.noHistoryText}>No past medical complications on record.</Text>
          )}
        </View>
      </ScrollView>

      <EarTagPreviewModal
        visible={tagModalVisible}
        dog={dog}
        onClose={() => setTagModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontSize: 14,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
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
  topBtn: {
    padding: spacing.xs,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  imageWrapper: {
    height: 240,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
  },
  dogPhoto: {
    width: '100%',
    height: '100%',
  },
  qrBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  qrBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  headerCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  dogName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  idChip: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  idChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: spacing.md,
  },
  locationText: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
  },
  statusGrid: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: spacing.md,
  },
  statusBox: {
    flex: 1,
  },
  statusBoxLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 4,
    fontWeight: '600',
  },
  actionsBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.base,
    alignItems: 'center',
  },
  earTagCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FDE047',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
  },
  earTagCtaText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  actionBtnPrimary: {
    flex: 1,
  },
  actionBtnOutline: {
    flex: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  viewAllLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  attributesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  attributeItem: {
    width: '46%',
  },
  attrLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  attrValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginVertical: spacing.md,
  },
  vaccineCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    gap: 10,
    marginBottom: spacing.sm,
  },
  vaccineInfo: {
    flex: 1,
  },
  vaccineTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  vaccineDate: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vaccineVet: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  unvaccinatedWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.redLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    gap: 10,
  },
  warningTextContainer: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.status.redText,
  },
  warningDesc: {
    fontSize: 11,
    color: colors.status.redText,
    marginTop: 2,
  },
  medicalItem: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    paddingBottom: spacing.sm,
    marginBottom: spacing.sm,
  },
  medicalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  medicalDiag: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  medicalDate: {
    fontSize: 11,
    color: colors.textMuted,
  },
  medicalDetail: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  boldLabel: {
    fontWeight: '600',
    color: colors.textPrimary,
  },
  medicalVet: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
  noHistoryText: {
    fontSize: 13,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
});
