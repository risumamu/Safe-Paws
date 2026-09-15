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
import { submitAdoptionApplication } from '../../src/services/adoption/adoptionService';

export default function AdoptionApplicationScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ dogId?: string; name?: string }>();

  const dogId = params.dogId || 'SP-DOG-0001';
  const dogName = params.name ? decodeURIComponent(params.name) : 'Rescued Dog';

  const [applicantName, setApplicantName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [address, setAddress] = useState('');
  const [homeType, setHomeType] = useState<'apartment' | 'independent_house' | 'farm_house' | 'other'>(
    'independent_house'
  );
  const [hasOtherPets, setHasOtherPets] = useState(false);
  const [experience, setExperience] = useState<'first_time' | 'some_experience' | 'experienced'>(
    'some_experience'
  );
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async () => {
    if (!applicantName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!phone.trim()) {
      setErrorMessage('Please enter your contact phone number.');
      return;
    }
    if (!address.trim()) {
      setErrorMessage('Please enter your residential address.');
      return;
    }
    if (!reason.trim()) {
      setErrorMessage('Please describe your motivation to adopt.');
      return;
    }

    setErrorMessage('');
    setSubmitting(true);

    try {
      await submitAdoptionApplication({
        dogId,
        dogName,
        applicantId: user?.uid || 'guest-user',
        applicantName: applicantName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        homeType,
        hasOtherPets,
        experience,
        reason: reason.trim(),
        notes: notes.trim(),
      });

      Alert.alert(
        'Application Submitted! 🎉',
        `Your adoption application for ${dogName} (${dogId}) has been registered. The assigned shelter coordinator will contact you for a home visit.`,
        [
          {
            text: 'OK',
            onPress: () => router.replace('/adoption'),
          },
        ]
      );
    } catch (e: any) {
      setErrorMessage('Submission failed: ' + e.message);
    } finally {
      setSubmitting(false);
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
        <Text style={styles.topTitle}>Adoption Application</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Banner */}
        <View style={styles.dogBanner}>
          <Ionicons name="heart" size={24} color={colors.status.red} />
          <View style={styles.dogBannerText}>
            <Text style={styles.dogBannerTitle}>Applying for: {dogName}</Text>
            <Text style={styles.dogBannerSub}>Dog ID: {dogId}</Text>
          </View>
        </View>

        {errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* Applicant Information */}
        <Text style={styles.sectionHeader}>1. Applicant Information</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name *</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Arjun Kumar"
              placeholderTextColor={colors.textMuted}
              value={applicantName}
              onChangeText={setApplicantName}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Phone Number *</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="e.g. +91 98765 43210"
              placeholderTextColor={colors.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email Address</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="e.g. arjun@example.com"
              placeholderTextColor={colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Residential Address *</Text>
          <View style={[styles.inputWrapper, { height: 70, alignItems: 'flex-start' }]}>
            <TextInput
              style={[styles.input, { height: '100%' }]}
              placeholder="Apartment/House No., Street, City, Pincode"
              placeholderTextColor={colors.textMuted}
              value={address}
              onChangeText={setAddress}
              multiline
            />
          </View>
        </View>

        {/* Home & Environment */}
        <Text style={styles.sectionHeader}>2. Living Environment</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Home Type</Text>
          <View style={styles.chipsRow}>
            {[
              { id: 'apartment', label: 'Apartment' },
              { id: 'independent_house', label: 'Independent House' },
              { id: 'farm_house', label: 'Farm / Gated' },
            ].map((item) => {
              const sel = homeType === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setHomeType(item.id as any)}
                  style={[styles.chip, sel && styles.chipActive]}
                >
                  <Text style={[styles.chipText, sel && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Experience with Dogs</Text>
          <View style={styles.chipsRow}>
            {[
              { id: 'first_time', label: 'First-time Owner' },
              { id: 'some_experience', label: 'Some Experience' },
              { id: 'experienced', label: 'Very Experienced' },
            ].map((item) => {
              const sel = experience === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setExperience(item.id as any)}
                  style={[styles.chip, sel && styles.chipActive]}
                >
                  <Text style={[styles.chipText, sel && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.checkboxRow, hasOtherPets && styles.checkboxRowActive]}
          onPress={() => setHasOtherPets(!hasOtherPets)}
        >
          <Ionicons
            name={hasOtherPets ? 'checkbox' : 'square-outline'}
            size={22}
            color={hasOtherPets ? colors.primary : colors.textMuted}
          />
          <Text style={styles.checkboxLabel}>Currently have other pets at home</Text>
        </TouchableOpacity>

        {/* Motivation & Notes */}
        <Text style={styles.sectionHeader}>3. Adoption Reason</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Why do you wish to adopt {dogName}? *</Text>
          <View style={[styles.inputWrapper, { height: 80, alignItems: 'flex-start' }]}>
            <TextInput
              style={[styles.input, { height: '100%' }]}
              placeholder="Share a few words about your lifestyle and care plan..."
              placeholderTextColor={colors.textMuted}
              value={reason}
              onChangeText={setReason}
              multiline
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Additional Notes (Optional)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="Preferred time for home verification visit"
              placeholderTextColor={colors.textMuted}
              value={notes}
              onChangeText={setNotes}
            />
          </View>
        </View>

        <Button
          title="Submit Adoption Application"
          onPress={handleSubmit}
          loading={submitting}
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
  dogBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 12,
    marginBottom: spacing.base,
  },
  dogBannerText: {
    flex: 1,
  },
  dogBannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#991B1B',
  },
  dogBannerSub: {
    fontSize: 12,
    color: '#991B1B',
    marginTop: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.redLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.base,
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    color: colors.status.redText,
    flex: 1,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.5,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    textTransform: 'uppercase',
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 48,
    justifyContent: 'center',
  },
  input: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
  },
  chipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  checkboxRow: {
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
  checkboxRowActive: {
    borderColor: colors.primary,
    backgroundColor: '#F0FDF4',
  },
  checkboxLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  submitBtn: {
    marginTop: spacing.md,
  },
});
