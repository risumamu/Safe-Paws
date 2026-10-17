import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import {
  getCurrentLiveLocation,
  isRawCoordinates,
  LiveLocationResult,
} from '../../src/services/location/locationService';

export default function ReportLocationStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const [latitude, setLatitude] = useState<number>(draft.latitude || 13.0827);
  const [longitude, setLongitude] = useState<number>(draft.longitude || 80.2707);
  const [address, setAddress] = useState<string>(
    draft.address && !isRawCoordinates(draft.address) ? draft.address : ''
  );
  const [detectedGpsAddress, setDetectedGpsAddress] = useState<string>('');
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [locatingStatus, setLocatingStatus] = useState<string>('Acquiring GPS fix...');
  const [isLocked, setIsLocked] = useState<boolean>(false);

  const fetchCurrentLocation = async () => {
    setLocating(true);
    setLocatingStatus('Acquiring live satellite lock...');
    try {
      setLocatingStatus('Resolving street address...');
      const result: LiveLocationResult = await getCurrentLiveLocation();

      setLatitude(result.latitude);
      setLongitude(result.longitude);
      setAddress(result.address);
      setDetectedGpsAddress(result.address);
      setAccuracy(result.accuracy ?? null);
      setIsLocked(true);
    } catch (e: any) {
      if (e.message === 'LOCATION_PERMISSION_DENIED') {
        Alert.alert(
          'Location Permission Required',
          'SafePaws uses your device GPS to route rescuers directly to the dog. Please enable location permissions in settings, or type the address manually below.'
        );
      } else {
        console.warn('Location acquisition issue, using fallback:', e);
        // Fallback to coordinates if street address geocode completely fails
        if (!address) {
          const fallback = `Live GPS Incident Zone (${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E)`;
          setAddress(fallback);
          setDetectedGpsAddress(fallback);
        }
      }
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    // Automatically acquire live GPS location if address is empty or was raw coordinates
    if (!draft.address || isRawCoordinates(draft.address)) {
      fetchCurrentLocation();
    } else {
      setIsLocked(true);
      setDetectedGpsAddress(draft.address);
    }
  }, []);

  const handleContinue = () => {
    const finalAddress = address.trim() || detectedGpsAddress.trim();
    if (!finalAddress) {
      Alert.alert(
        'Location Required',
        'Please wait for live GPS to lock your address or enter a landmark/street name manually.'
      );
      return;
    }

    updateDraft({
      latitude,
      longitude,
      address: finalAddress,
    });
    router.push('/report/details');
  };

  const handleRestoreGpsAddress = () => {
    if (detectedGpsAddress) {
      setAddress(detectedGpsAddress);
    }
  };

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={2}
        title="Incident Location"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.instruction}>
          Precise street address and GPS coordinates ensure municipal animal rescue vans and local NGO feeders find the dog without delay.
        </Text>

        {/* HERO: Live Detected Street Address Card */}
        <View style={styles.heroLocationCard}>
          <View style={styles.cardTopRow}>
            <View style={[styles.statusPill, isLocked ? styles.statusPillLocked : styles.statusPillDetecting]}>
              <View style={[styles.statusDot, isLocked ? styles.statusDotGreen : styles.statusDotYellow]} />
              <Text style={styles.statusPillText}>
                {locating ? locatingStatus : isLocked ? 'Live GPS Address Locked' : 'GPS Ready'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.refreshBtn}
              onPress={fetchCurrentLocation}
              disabled={locating}
              activeOpacity={0.7}
            >
              {locating ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  <Ionicons name="refresh-outline" size={15} color={colors.primaryLight} />
                  <Text style={styles.refreshBtnText}>Update GPS</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Main Street Address Highlight */}
          <View style={styles.addressHighlightRow}>
            <View style={styles.pinCircle}>
              <Ionicons name="navigate" size={22} color={colors.primary} />
            </View>
            <View style={styles.addressTextColumn}>
              <Text style={styles.addressLabel}>DETECTED STREET ADDRESS</Text>
              {locating ? (
                <View style={styles.loadingAddressRow}>
                  <ActivityIndicator size="small" color={colors.primaryLight} style={{ marginRight: 8 }} />
                  <Text style={styles.addressResolvingText}>Pinpointing street name & landmark...</Text>
                </View>
              ) : (
                <Text style={styles.detectedAddressText} numberOfLines={3}>
                  {address || detectedGpsAddress || 'Tap Update GPS to detect live street address'}
                </Text>
              )}
            </View>
          </View>

          {/* Coordinates & Accuracy Metadata Bar */}
          <View style={styles.metaBar}>
            <View style={styles.metaItem}>
              <Ionicons name="locate-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.metaText}>
                {latitude.toFixed(5)}° N, {longitude.toFixed(5)}° E
              </Text>
            </View>
            {accuracy !== null && (
              <View style={styles.metaItem}>
                <Ionicons name="shield-checkmark-outline" size={14} color={colors.status.green} />
                <Text style={[styles.metaText, { color: colors.status.greenText }]}>
                  ±{Math.round(accuracy)}m precision
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Map Coordinate Visualizer Pin */}
        <View style={styles.mapVisualizerBox}>
          <View style={styles.radarRingOuter} />
          <View style={styles.radarRing} />
          <View style={styles.mapGridPattern}>
            <Ionicons name="location" size={40} color={colors.status.red} />
            <View style={styles.mapPinAddressBubble}>
              <Ionicons name="business" size={13} color={colors.primaryLight} style={{ marginRight: 5 }} />
              <Text style={styles.mapPinAddressText} numberOfLines={2}>
                {locating ? 'Resolving live coordinates...' : (address || detectedGpsAddress || 'Location Identified')}
              </Text>
            </View>
          </View>
        </View>

        {/* Manual Landmark / Address Editor */}
        <View style={styles.inputGroup}>
          <View style={styles.inputLabelRow}>
            <Text style={styles.label}>Street Address & Landmark Details</Text>
            {detectedGpsAddress && address !== detectedGpsAddress ? (
              <TouchableOpacity onPress={handleRestoreGpsAddress}>
                <Text style={styles.restoreGpsLink}>Restore GPS Address</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.inputWrapper}>
            <Ionicons
              name="location-outline"
              size={18}
              color={colors.primaryLight}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="e.g. Near Apollo Pharmacy, 4th Main Road, Anna Nagar"
              placeholderTextColor={colors.textMuted}
              value={address}
              onChangeText={setAddress}
              multiline
            />
          </View>
          <Text style={styles.helperText}>
            You can add helpful nearby landmarks (e.g. 'Near metro pillar 142', 'Opposite tea shop').
          </Text>
        </View>
      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Button
          title={locating ? 'Acquiring Address...' : 'Continue to Dog Details'}
          onPress={handleContinue}
          size="large"
          loading={locating}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.base,
    paddingBottom: 95,
  },
  instruction: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: spacing.base,
  },
  heroLocationCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.2,
    borderColor: colors.borderGlow,
    marginBottom: spacing.base,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 3,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    gap: 6,
    borderWidth: 1,
  },
  statusPillLocked: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  statusPillDetecting: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusDotGreen: {
    backgroundColor: colors.status.green,
  },
  statusDotYellow: {
    backgroundColor: colors.status.orange,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: 0.3,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  refreshBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  addressHighlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  pinCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.4)',
    marginTop: 2,
  },
  addressTextColumn: {
    flex: 1,
  },
  addressLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primaryLight,
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  detectedAddressText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 22,
  },
  loadingAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  addressResolvingText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  metaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  mapVisualizerBox: {
    height: 150,
    backgroundColor: 'rgba(18, 24, 38, 0.90)',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginBottom: spacing.base,
    borderWidth: 1.2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  mapGridPattern: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
    zIndex: 2,
  },
  mapPinAddressBubble: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(8, 11, 20, 0.92)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.borderDark,
    maxWidth: '92%',
  },
  mapPinAddressText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  radarRing: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 1.5,
    borderColor: 'rgba(244, 63, 94, 0.35)',
    zIndex: 1,
  },
  radarRingOuter: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.20)',
    zIndex: 1,
  },
  inputGroup: {
    marginBottom: spacing.base,
  },
  inputLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  restoreGpsLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    minHeight: 75,
  },
  inputIcon: {
    marginRight: spacing.sm,
    marginTop: 2,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  helperText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 5,
    lineHeight: 15,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    padding: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
