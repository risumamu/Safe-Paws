import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { Button } from '../../src/components/Button';
import { addMedicalRecord } from '../../src/services/medical/medicalService';
import { addVaccinationRecord } from '../../src/services/vaccination/vaccineService';

export default function AddMedicalRecordScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ dogId?: string; reportId?: string }>();

  const [dogId, setDogId] = useState(params.dogId || 'SP-DOG-0001');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [medication, setMedication] = useState('');
  const [vaccineGiven, setVaccineGiven] = useState('Anti-Rabies Vaccine (Nobivac)');
  const [sterilizationDone, setSterilizationDone] = useState(false);
  const [notes, setNotes] = useState('');
  const [nextVisit, setNextVisit] = useState('2027-09-15');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!dogId.trim()) {
      Alert.alert('Required', 'Please specify the Dog ID.');
      return;
    }
    if (!diagnosis.trim()) {
      Alert.alert('Required', 'Please enter a medical diagnosis.');
      return;
    }

    setSaving(true);
    try {
      // 1. Add Medical Record
      await addMedicalRecord({
        dogId: dogId.trim(),
        reportId: params.reportId,
        veterinarianId: user?.uid || 'vet-1',
        veterinarianName: user?.name || 'Dr. Priya Ramesh',
        diagnosis: diagnosis.trim(),
        treatment: treatment.trim(),
        medication: medication.trim(),
        vaccinationGiven: vaccineGiven.trim() || undefined,
        sterilizationDone,
        notes: notes.trim(),
        nextVisitDate: nextVisit,
      });

      // 2. If vaccine was given, register in vaccination records too
      if (vaccineGiven.trim()) {
        await addVaccinationRecord({
          dogId: dogId.trim(),
          veterinarianId: user?.uid || 'vet-1',
          veterinarianName: user?.name || 'Dr. Priya Ramesh',
          vaccineName: vaccineGiven.trim(),
          vaccineType: vaccineGiven.toLowerCase().includes('rabies') ? 'rabies' : 'dhpp',
          vaccinationDate: new Date().toISOString().split('T')[0],
          nextDueDate: nextVisit,
          notes: notes.trim(),
        });
      }

      Alert.alert(
        'Record Added! 🩺',
        `Clinical treatment and vaccination record for dog ${dogId} has been successfully stored and synced.`,
        [
          {
            text: 'OK',
            onPress: () => router.replace('/veterinary/dashboard'),
          },
        ]
      );
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>New Medical Record</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Dog ID */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Patient Dog ID *</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="paw-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. SP-DOG-0001"
              placeholderTextColor={colors.textMuted}
              value={dogId}
              onChangeText={setDogId}
              autoCapitalize="characters"
            />
          </View>
        </View>

        {/* Diagnosis */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Clinical Diagnosis *</Text>
          <View style={[styles.inputWrapper, { height: 60, alignItems: 'flex-start' }]}>
            <TextInput
              style={[styles.input, { height: '100%' }]}
              placeholder="e.g. Superficial laceration on paw, healthy general vitals"
              placeholderTextColor={colors.textMuted}
              value={diagnosis}
              onChangeText={setDiagnosis}
              multiline
            />
          </View>
        </View>

        {/* Treatment Administered */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Treatment Administered</Text>
          <View style={[styles.inputWrapper, { height: 60, alignItems: 'flex-start' }]}>
            <TextInput
              style={[styles.input, { height: '100%' }]}
              placeholder="e.g. Wound debridement, Betadine antiseptic dressing"
              placeholderTextColor={colors.textMuted}
              value={treatment}
              onChangeText={setTreatment}
              multiline
            />
          </View>
        </View>

        {/* Medication */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Prescribed Medications & Dosages</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="medkit-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. Amoxicillin 250mg BID x 5 days, Meloxicam"
              placeholderTextColor={colors.textMuted}
              value={medication}
              onChangeText={setMedication}
            />
          </View>
        </View>

        {/* Vaccine Administered */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Vaccination Administered (If any)</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="shield-checkmark-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. Anti-Rabies Vaccine (Nobivac Rabies)"
              placeholderTextColor={colors.textMuted}
              value={vaccineGiven}
              onChangeText={setVaccineGiven}
            />
          </View>
        </View>

        {/* Sterilization Checkbox */}
        <TouchableOpacity
          style={[styles.checkRow, sterilizationDone && styles.checkRowActive]}
          onPress={() => setSterilizationDone(!sterilizationDone)}
        >
          <Ionicons
            name={sterilizationDone ? 'checkbox' : 'square-outline'}
            size={22}
            color={sterilizationDone ? colors.primary : colors.textMuted}
          />
          <View style={styles.checkTextWrapper}>
            <Text style={styles.checkTitle}>Animal Birth Control (ABC) Sterilization Performed</Text>
            <Text style={styles.checkSubtitle}>Applies municipal ear-notch identification to dog profile</Text>
          </View>
        </TouchableOpacity>

        {/* Next Visit Due */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Next Follow-up / Annual Booster Date</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="calendar-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.textMuted}
              value={nextVisit}
              onChangeText={setNextVisit}
            />
          </View>
        </View>

        {/* Notes */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Veterinarian Observations & Notes</Text>
          <View style={[styles.inputWrapper, { height: 60, alignItems: 'flex-start' }]}>
            <TextInput
              style={[styles.input, { height: '100%' }]}
              placeholder="Additional post-op remarks or feeding recommendations..."
              placeholderTextColor={colors.textMuted}
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </View>
        </View>

        <Button
          title="Save Clinical & Vaccine Record"
          onPress={handleSave}
          loading={saving}
          size="large"
          style={styles.submitBtn}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  inputGroup: {
    marginBottom: spacing.base,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: 10,
    marginBottom: spacing.base,
  },
  checkRowActive: {
    borderColor: colors.primary,
    backgroundColor: '#F0FDF4',
  },
  checkTextWrapper: {
    flex: 1,
  },
  checkTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  checkSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  submitBtn: {
    marginTop: spacing.md,
  },
});
