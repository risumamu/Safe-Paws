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
  reverseGeocodeLocation,
  searchWorldwideLocations,
  WorldwideLocationSearchResult,
  LiveLocationResult,
  isRawCoordinates,
} from '../../src/services/location/locationService';

export default function ReportLocationStep() {
  const router = useRouter();
  const { draft, updateDraft } = useReportDraft();

  const isCameraCapture = draft.locationSource === 'capture_gps';

  const [latitude, setLatitude] = useState<number>(draft.latitude || 0);
  const [longitude, setLongitude] = useState<number>(draft.longitude || 0);
  const [address, setAddress] = useState<string>(
    draft.address && !isRawCoordinates(draft.address) ? draft.address : ''
  );
  const [locationSource, setLocationSource] = useState<'capture_gps' | 'exif_metadata' | 'manual_map' | 'address_search'>(
    draft.locationSource || 'address_search'
  );
  const [locationConfirmed, setLocationConfirmed] = useState<boolean>(
    draft.locationConfirmationStatus === 'confirmed' || isCameraCapture
  );

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<WorldwideLocationSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  // Live device GPS state
  const [locatingDevice, setLocatingDevice] = useState<boolean>(false);
  const [reverseGeocoding, setReverseGeocoding] = useState<boolean>(false);

  // Map interactive pin offset (for simulated pin movement on GIS surface)
  const [pinOffset, setPinOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    // If camera capture already has GPS, keep it
    if (isCameraCapture && draft.latitude && draft.longitude) {
      setLatitude(draft.latitude);
      setLongitude(draft.longitude);
      if (draft.address) setAddress(draft.address);
      setLocationConfirmed(true);
    }
  }, [isCameraCapture]);

  /**
   * Searches worldwide locations without geographic bounding restrictions.
   */
  const handleSearch = async (text: string) => {
    setSearchQuery(text);
    if (text.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const results = await searchWorldwideLocations(text);
      setSearchResults(results);
    } catch (e) {
      console.warn('Search query error:', e);
    } finally {
      setIsSearching(false);
    }
  };

  /**
   * User selects a worldwide search result.
   */
  const handleSelectSearchResult = (item: WorldwideLocationSearchResult) => {
    setLatitude(item.latitude);
    setLongitude(item.longitude);
    setAddress(item.displayName);
    setLocationSource('address_search');
    setLocationConfirmed(true);
    setSearchQuery('');
    setSearchResults([]);
  };

  /**
   * Acquires the device's present location on-demand.
   * Clearly marked as device present location, not assumed photo location.
   */
  const handleUseDeviceLocation = async () => {
    setLocatingDevice(true);
    try {
      const result: LiveLocationResult = await getCurrentLiveLocation();
      setLatitude(result.latitude);
      setLongitude(result.longitude);
      setAddress(result.address);
      setLocationSource('capture_gps');
      setLocationConfirmed(true);
    } catch (e: any) {
      if (e.message === 'LOCATION_PERMISSION_DENIED') {
        Alert.alert(
          'Location Permission Denied',
          'SafePaws was unable to access your device GPS. You can search any city, landmark, or street name worldwide using the search bar above.'
        );
      } else {
        Alert.alert('GPS Unavailable', 'Could not lock live coordinates. Please search for the location manually.');
      }
    } finally {
      setLocatingDevice(false);
    }
  };

  /**
   * Interactive GIS map tap: updates pin coordinates and reverse-geocodes.
   */
  const handleMapSurfaceTap = async (event: any) => {
    const { locationX, locationY } = event.nativeEvent;
    // Map tap relative to center of a 300x160 surface
    const offsetX = (locationX - 150) / 150;
    const offsetY = (locationY - 80) / 80;

    const baseLat = latitude || 40.7128; // Default NY if uninitialized
    const baseLon = longitude || -74.0060;

    const newLat = parseFloat((baseLat + offsetY * 0.015).toFixed(5));
    const newLon = parseFloat((baseLon + offsetX * 0.015).toFixed(5));

    setPinOffset({ x: offsetX * 40, y: offsetY * 20 });
    setLatitude(newLat);
    setLongitude(newLon);
    setLocationSource('manual_map');
    setLocationConfirmed(true);

    setReverseGeocoding(true);
    try {
      const geocoded = await reverseGeocodeLocation(newLat, newLon);
      setAddress(geocoded.address);
    } catch (err) {
      console.warn('Reverse geocode tap error:', err);
    } finally {
      setReverseGeocoding(false);
    }
  };

  const handleContinue = () => {
    const finalAddress = address.trim();
    if (!finalAddress || latitude === 0) {
      Alert.alert(
        'Sighting Location Required',
        'Please search for an address, pinpoint on the map, or use your device location to indicate where the dog was seen.'
      );
      return;
    }

    updateDraft({
      latitude,
      longitude,
      address: finalAddress,
      locationSource,
      locationConfirmationStatus: locationConfirmed ? 'confirmed' : 'unconfirmed',
      sightingTimestamp: draft.sightingTimestamp || new Date().toISOString(),
    });
    router.push('/report/details');
  };

  const hasLocation = latitude !== 0 && longitude !== 0 && address.length > 0;

  return (
    <View style={styles.container}>
      <StepperHeader
        currentStep={2}
        title="Dog Sighting Location"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Source Context Banner */}
        {isCameraCapture ? (
          <View style={styles.cameraCaptureBanner}>
            <Ionicons name="camera-reverse" size={20} color={colors.status.green} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cameraCaptureTitle}>Capture-Time GPS Recorded</Text>
              <Text style={styles.cameraCaptureSub}>
                Location automatically captured from your device camera. You can adjust the pin or address below.
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.uploadNoticeBanner}>
            <Ionicons name="images-outline" size={20} color={colors.accentSapphire} />
            <View style={{ flex: 1 }}>
              <Text style={styles.uploadNoticeTitle}>Where was this dog sighted?</Text>
              <Text style={styles.uploadNoticeSub}>
                Since this photo was selected from your gallery, please search or select the actual sighting location.
              </Text>
            </View>
          </View>
        )}

        {/* Global Worldwide Search Input */}
        <Text style={styles.sectionLabel}>Worldwide Location Search</Text>
        <View style={styles.searchBoxWrapper}>
          <Ionicons name="search" size={18} color={colors.primaryLight} style={{ marginLeft: 12 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search address, landmark, city worldwide (e.g. Paris, Tokyo, New York)..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={handleSearch}
          />
          {isSearching ? (
            <ActivityIndicator size="small" color={colors.primaryLight} style={{ marginRight: 12 }} />
          ) : searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => { setSearchQuery(''); setSearchResults([]); }} style={{ padding: 8 }}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Search Results Dropdown */}
        {searchResults.length > 0 ? (
          <View style={styles.searchResultsDropdown}>
            {searchResults.map((item, idx) => (
              <TouchableOpacity
                key={`${item.latitude}-${item.longitude}-${idx}`}
                style={styles.searchResultItem}
                onPress={() => handleSelectSearchResult(item)}
              >
                <Ionicons name="location-outline" size={16} color={colors.primaryLight} style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.searchResultName} numberOfLines={1}>{item.shortName}</Text>
                  <Text style={styles.searchResultDetail} numberOfLines={2}>{item.displayName}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {/* Action: Use Device Current Location */}
        <TouchableOpacity
          style={styles.deviceLocationBtn}
          onPress={handleUseDeviceLocation}
          disabled={locatingDevice}
        >
          {locatingDevice ? (
            <ActivityIndicator size="small" color={colors.primaryLight} />
          ) : (
            <>
              <Ionicons name="navigate-circle" size={18} color={colors.primaryLight} />
              <Text style={styles.deviceLocationText}>Use Device Present Location</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Interactive GIS Map & Pin Visualizer */}
        <Text style={[styles.sectionLabel, { marginTop: spacing.md }]}>Interactive Location Pin</Text>
        <View style={styles.mapContainer}>
          <TouchableOpacity
            style={styles.mapSurface}
            activeOpacity={0.95}
            onPress={handleMapSurfaceTap}
          >
            {/* Grid Pattern */}
            <View style={styles.mapGridLines} />

            {/* Sighting Location Pin */}
            <View
              style={[
                styles.mapPinContainer,
                { transform: [{ translateX: pinOffset.x }, { translateY: pinOffset.y }] },
              ]}
            >
              <View style={styles.pinRadarPulse} />
              <View style={styles.pinMarkerIcon}>
                <Ionicons name="paw" size={16} color="#FFFFFF" />
              </View>
              <View style={styles.pinCallout}>
                <Text style={styles.pinCalloutText} numberOfLines={1}>
                  {address || 'Tap to position sighting pin'}
                </Text>
              </View>
            </View>

            {/* Instruction pill */}
            <View style={styles.mapTapHint}>
              <Ionicons name="finger-print-outline" size={12} color="#FFFFFF" />
              <Text style={styles.mapTapHintText}>Tap map surface to move pin</Text>
            </View>
          </TouchableOpacity>

          {/* Sighting Address Detail Card */}
          <View style={styles.locationDetailCard}>
            <View style={styles.locDetailRow}>
              <Ionicons name="location" size={20} color={colors.primaryLight} />
              <View style={{ flex: 1 }}>
                <Text style={styles.locDetailTitle}>Confirmed Sighting Address</Text>
                {reverseGeocoding ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <ActivityIndicator size="small" color={colors.primaryLight} />
                    <Text style={styles.locDetailCoord}>Resolving worldwide street address...</Text>
                  </View>
                ) : (
                  <TextInput
                    style={styles.addressEditableInput}
                    value={address}
                    onChangeText={(txt) => {
                      setAddress(txt);
                      setLocationConfirmed(true);
                    }}
                    placeholder="Enter or refine street address..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                  />
                )}
                {hasLocation ? (
                  <View style={styles.metaRow}>
                    <Text style={styles.locDetailCoord}>
                      Coords: {latitude.toFixed(4)}°, {longitude.toFixed(4)}°
                    </Text>
                    <View style={styles.sourcePill}>
                      <Text style={styles.sourcePillText}>
                        {locationSource === 'capture_gps' ? 'Camera GPS' : locationSource === 'manual_map' ? 'Map Pin' : 'Address Search'}
                      </Text>
                    </View>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
        </View>

        {/* Confirmation Action for Uploaded Image */}
        {!isCameraCapture && hasLocation ? (
          <TouchableOpacity
            style={[styles.confirmCheckRow, locationConfirmed && styles.confirmCheckRowActive]}
            onPress={() => setLocationConfirmed(!locationConfirmed)}
          >
            <Ionicons
              name={locationConfirmed ? 'checkbox' : 'square-outline'}
              size={20}
              color={locationConfirmed ? colors.status.green : colors.textSecondary}
            />
            <Text style={styles.confirmCheckText}>
              I confirm this is the location where the street dog was observed.
            </Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>

      {/* Footer Navigation */}
      <View style={styles.footer}>
        <Button
          title="Continue to Dog Attributes →"
          onPress={handleContinue}
          disabled={!hasLocation}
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
    paddingBottom: 110,
  },
  cameraCaptureBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.status.green,
    marginBottom: spacing.md,
  },
  cameraCaptureTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.status.greenText,
  },
  cameraCaptureSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  uploadNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.accentSapphire,
    marginBottom: spacing.md,
  },
  uploadNoticeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.accentSapphire,
  },
  uploadNoticeSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  searchBoxWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1.2,
    borderColor: colors.border,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 13,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  searchResultsDropdown: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    marginTop: 4,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  searchResultName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  searchResultDetail: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  deviceLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingVertical: 4,
  },
  deviceLocationText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  mapContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: colors.border,
  },
  mapSurface: {
    height: 180,
    backgroundColor: '#0A0F1D',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mapGridLines: {
    position: 'absolute',
    inset: 0,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.15)',
  },
  mapPinContainer: {
    alignItems: 'center',
    position: 'relative',
  },
  pinRadarPulse: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(99, 102, 241, 0.25)',
    top: -12,
  },
  pinMarkerIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  pinCallout: {
    backgroundColor: 'rgba(18, 24, 38, 0.90)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 4,
    maxWidth: 220,
  },
  pinCalloutText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  mapTapHint: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  mapTapHintText: {
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  locationDetailCard: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  locDetailRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  locDetailTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  addressEditableInput: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    backgroundColor: colors.surfaceAlt,
    padding: 8,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  locDetailCoord: {
    fontSize: 11,
    color: colors.textMuted,
  },
  sourcePill: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  sourcePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  confirmCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  confirmCheckRowActive: {
    borderColor: colors.status.green,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  confirmCheckText: {
    fontSize: 12,
    color: colors.textPrimary,
    flex: 1,
    lineHeight: 16,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.base,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
});
