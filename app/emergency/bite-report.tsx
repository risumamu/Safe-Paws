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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { Button } from '../../src/components/Button';
import { reportBiteIncident } from '../../src/services/incidents/incidentService';
import { getCurrentLiveLocation } from '../../src/services/location/locationService';

export default function EmergencyBiteReportScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [reporterName, setReporterName] = useState(user?.name || '');
  const [reporterPhone, setReporterPhone] = useState(user?.phone || '');
  const [locationAddress, setLocationAddress] = useState('Anna Nagar East, Chennai');
  const [latitude, setLatitude] = useState(13.0827);
  const [longitude, setLongitude] = useState(80.2707);
  const [locatingGps, setLocatingGps] = useState(false);
  const [numberOfDogs, setNumberOfDogs] = useState(1);
  const [injurySeverity, setInjurySeverity] = useState<'minor' | 'moderate' | 'severe' | 'critical'>('moderate');
  const [medicalAttentionSought, setMedicalAttentionSought] = useState(true);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleFetchGpsAddress = async () => {
    setLocatingGps(true);
    try {
      const loc = await getCurrentLiveLocation();
      setLocationAddress(loc.address);
      setLatitude(loc.latitude);
      setLongitude(loc.longitude);
    } catch (e: any) {
      Alert.alert('GPS Location', 'Could not detect live address. Please enter location manually.');
    } finally {
      setLocatingGps(false);
    }
  };

  const handleSubmit = async () => {
    if (!reporterPhone.trim()) {
      Alert.alert('Phone Required', 'Please provide a contact phone number for immediate response.');
      return;
    }
    if (!locationAddress.trim()) {
      Alert.alert('Location Required', 'Please specify the location of the incident.');
      return;
    }

    setSubmitting(true);
    try {
      const incident = await reportBiteIncident({
        reportedBy: user?.uid || 'emergency-reporter',
        reporterName: reporterName.trim() || 'Anonymous Reporter',
        reporterPhone: reporterPhone.trim(),
        incidentDate: new Date().toISOString(),
        locationAddress: locationAddress.trim(),
        latitude,
        longitude,
        numberOfDogs,
        injurySeverity,
        medicalAttentionSought,
        description: description.trim(),
      });

      Alert.alert(
        'Emergency Incident Dispatched 🚨',
        `Incident ${incident.incidentId} has been logged. Municipal patrol and rabies prevention units have been notified.`,
        [
          {
            text: 'OK',
            onPress: () => router.replace('/(citizen)/home'),
          },
        ]
      );
    } catch (e: any) {
      Alert.alert('Error', 'Could not record incident: ' + e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>🚨 Emergency Incident Report</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Critical Medical Alert Advisory */}
        <View style={styles.medicalAlertBanner}>
          <Ionicons name="warning" size={28} color="#FFFFFF" />
          <View style={styles.alertContent}>
            <Text style={styles.alertHeading}>IMMEDIATE MEDICAL ADVISORY</Text>
            <Text style={styles.alertBody}>
              If you or anyone has sustained a dog bite or scratch, seek immediate medical attention at the nearest hospital or clinic for rabies post-exposure prophylaxis (PEP) and tetanus evaluation.
            </Text>
          </View>
        </View>

        {/* Section: Incident Details */}
        <Text style={styles.sectionHeader}>Incident Information</Text>

        <View style={styles.inputGroup}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={styles.label}>Location / Street Address *</Text>
            <TouchableOpacity
              onPress={handleFetchGpsAddress}
              disabled={locatingGps}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(239, 68, 68, 0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}
            >
              <Ionicons name="navigate-outline" size={13} color="#FECACA" />
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#FECACA' }}>
                {locatingGps ? 'Locating...' : 'Use Live GPS'}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.inputWrapper}>
            <Ionicons name="location-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. Near 4th Main Road, Anna Nagar"
              placeholderTextColor={colors.textMuted}
              value={locationAddress}
              onChangeText={setLocationAddress}
            />
          </View>
        </View>

        {/* Severity */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Injury Severity Level</Text>
          <View style={styles.severityGrid}>
            {[
              { id: 'minor', label: 'Minor (Scratch)', color: colors.status.orange },
              { id: 'moderate', label: 'Moderate (Puncture)', color: colors.status.red },
              { id: 'severe', label: 'Severe (Laceration)', color: '#991B1B' },
              { id: 'critical', label: 'Critical Trauma', color: '#7F1D1D' },
            ].map((s) => {
              const sel = injurySeverity === s.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => setInjurySeverity(s.id as any)}
                  style={[
                    styles.severityBtn,
                    sel && { backgroundColor: s.color, borderColor: s.color },
                  ]}
                >
                  <Text style={[styles.severityText, sel && { color: '#FFFFFF', fontWeight: '700' }]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Number of dogs */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Number of Dogs Involved</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={styles.counterBtn}
              onPress={() => setNumberOfDogs(Math.max(1, numberOfDogs - 1))}
            >
              <Ionicons name="remove" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.counterValue}>{numberOfDogs} dog(s)</Text>
            <TouchableOpacity
              style={styles.counterBtn}
              onPress={() => setNumberOfDogs(numberOfDogs + 1)}
            >
              <Ionicons name="add" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Medical attention sought */}
        <TouchableOpacity
          style={[styles.checkRow, medicalAttentionSought && styles.checkRowActive]}
          onPress={() => setMedicalAttentionSought(!medicalAttentionSought)}
        >
          <Ionicons
            name={medicalAttentionSought ? 'checkbox' : 'square-outline'}
            size={22}
            color={medicalAttentionSought ? colors.status.green : colors.textMuted}
          />
          <Text style={styles.checkLabel}>Victim has visited or is en route to medical clinic</Text>
        </TouchableOpacity>

        {/* Contact Info */}
        <Text style={styles.sectionHeader}>Responder Contact</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Contact Phone Number *</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="call-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. +91 98765 43210"
              placeholderTextColor={colors.textMuted}
              value={reporterPhone}
              onChangeText={setReporterPhone}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description of Dog / Incident</Text>
          <View style={[styles.inputWrapper, { height: 75, alignItems: 'flex-start' }]}>
            <TextInput
              style={[styles.input, { height: '100%' }]}
              placeholder="Color of dog, ear notch visible, aggressive triggers, fleeing direction..."
              placeholderTextColor={colors.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
            />
          </View>
        </View>

        <Button
          title="Dispatch Emergency Incident"
          onPress={handleSubmit}
          loading={submitting}
          variant="danger"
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
    backgroundColor: '#991B1B',
  },
  backBtn: {
    padding: spacing.xs,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  medicalAlertBanner: {
    backgroundColor: '#7F1D1D',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    gap: 12,
    marginBottom: spacing.lg,
    borderWidth: 1.5,
    borderColor: '#EF4444',
  },
  alertContent: {
    flex: 1,
  },
  alertHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FECACA',
    letterSpacing: 0.8,
  },
  alertBody: {
    fontSize: 12,
    color: '#FFFFFF',
    lineHeight: 17,
    marginTop: 4,
    fontWeight: '500',
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: 0.5,
    marginTop: spacing.xs,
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
  severityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  severityBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  severityText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterValue: {
    fontSize: 15,
    fontWeight: '700',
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
    borderColor: colors.status.green,
    backgroundColor: '#F0FDF4',
  },
  checkLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  submitBtn: {
    marginTop: spacing.md,
  },
});
