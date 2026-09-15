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
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { StepperHeader } from '../../src/components/StepperHeader';
import { Button } from '../../src/components/Button';
import { useReportDraft } from '../../src/context/ReportDraftContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';

export default function ReportLocationStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const [latitude, setLatitude] = useState<number>(draft.latitude || 13.0827);
  const [longitude, setLongitude] = useState<number>(draft.longitude || 80.2707);
  const [address, setAddress] = useState<string>(draft.address || 'Anna Nagar, Chennai, Tamil Nadu');
  const [locating, setLocating] = useState<boolean>(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  const fetchCurrentLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionGranted(false);
        Alert.alert(
          'Location Permission Required',
          'SafePaws uses your device GPS to route rescuers accurately. You can also enter the address manually below.'
        );
        return;
      }

      setPermissionGranted(true);
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      setLatitude(lat);
      setLongitude(lon);

      // Reverse geocoding
      try {
        const reverse = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
        if (reverse && reverse.length > 0) {
          const item = reverse[0];
          const parts = [
            item.name,
            item.street,
            item.district,
            item.city,
            item.region,
          ].filter(Boolean);
          const formatted = parts.join(', ') || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
          setAddress(formatted);
        }
      } catch (geoErr) {
        console.warn('Reverse geocoding error:', geoErr);
      }
    } catch (e: any) {
      console.warn('Failed to get location:', e);
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    if (!draft.address) {
      fetchCurrentLocation();
    }
  }, []);

  const handleContinue = () => {
    updateDraft({
      latitude,
      longitude,
      address: address.trim() || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
    });
    router.push('/report/details');
  };

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={2}
        title="Incident Location"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.instruction}>
          Precise GPS coordinates ensure rapid response times by local rescue vans and municipal animal control.
        </Text>

        {/* GPS Coordinate Display Card */}
        <View style={styles.gpsCard}>
          <View style={styles.gpsCardHeader}>
            <View style={styles.gpsIconCircle}>
              <Ionicons name="navigate" size={20} color={colors.primary} />
            </View>
            <View style={styles.gpsCoords}>
              <Text style={styles.gpsLabel}>GPS Coordinates</Text>
              <Text style={styles.gpsValue}>
                {latitude.toFixed(5)}° N, {longitude.toFixed(5)}° E
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.refreshGpsBtn}
            onPress={fetchCurrentLocation}
            disabled={locating}
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Ionicons name="locate" size={16} color={colors.primary} />
                <Text style={styles.refreshGpsText}>Refresh GPS</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Map Coordinate Visualizer Pin */}
        <View style={styles.mapVisualizerBox}>
          <View style={styles.mapGridPattern}>
            <Ionicons name="location" size={42} color={colors.status.red} />
            <Text style={styles.mapPinAddress} numberOfLines={2}>
              {address || 'Location Identified'}
            </Text>
            <View style={styles.radarRing} />
          </View>
        </View>

        {/* Address Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Street Address / Landmark</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="business-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. Near Apollo Pharmacy, Anna Nagar"
              placeholderTextColor={colors.textMuted}
              value={address}
              onChangeText={setAddress}
              multiline
            />
          </View>
          <Text style={styles.helperText}>
            Add any landmark notes (e.g. near bus shelter, behind park gate).
          </Text>
        </View>
      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Button
          title="Continue to Dog Details"
          onPress={handleContinue}
          size="large"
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
    paddingBottom: 80,
  },
  instruction: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.base,
  },
  gpsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gpsCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  gpsIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsCoords: {
    justifyContent: 'center',
  },
  gpsLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  gpsValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  refreshGpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  refreshGpsText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  mapVisualizerBox: {
    height: 160,
    backgroundColor: '#E2E8F0',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapGridPattern: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  mapPinAddress: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  radarRing: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: 'rgba(239, 68, 68, 0.3)',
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
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    minHeight: 70,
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
    marginTop: 4,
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
