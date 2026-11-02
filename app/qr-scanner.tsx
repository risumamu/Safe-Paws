import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  SafeAreaView,
  Animated,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../src/theme/colors';
import { Button } from '../src/components/Button';
import { useAuth } from '../src/context/AuthContext';
import { Dog, TagLookupResult } from '../src/types';
import {
  parseEarTagQRCode,
  lookupDogByTag,
  decodeQRCodeFromImage,
} from '../src/services/tags/tagService';
import { EarTagPreviewModal } from '../src/components/EarTagPreviewModal';
import { TagAssignmentModal } from '../src/components/TagAssignmentModal';
import { getMedicalRecordsForDog } from '../src/services/medical/medicalService';
import { MedicalRecord } from '../src/types';

export default function EarTagScannerScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();

  // Scanner Controls
  const [isScannerActive, setIsScannerActive] = useState<boolean>(false);
  const [torchActive, setTorchActive] = useState<boolean>(false);
  const [scanLocked, setScanLocked] = useState<boolean>(false);
  const [manualId, setManualId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  // Results & Errors
  const [lastScannedCode, setLastScannedCode] = useState<string>('');
  const [lookupResult, setLookupResult] = useState<TagLookupResult | null>(null);
  const [identifiedDog, setIdentifiedDog] = useState<Dog | null>(null);
  const [dogMedicalRecords, setDogMedicalRecords] = useState<MedicalRecord[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Modals
  const [tagPreviewVisible, setTagPreviewVisible] = useState<boolean>(false);
  const [tagAssignVisible, setTagAssignVisible] = useState<boolean>(false);

  // Animated Scan Line
  const laserAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isScannerActive) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(laserAnim, {
            toValue: 200,
            duration: 1600,
            useNativeDriver: true,
          }),
          Animated.timing(laserAnim, {
            toValue: 0,
            duration: 1600,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      laserAnim.setValue(0);
    }
  }, [isScannerActive]);

  // Clean stop when unmounting or navigating away
  useEffect(() => {
    return () => {
      setIsScannerActive(false);
      setTorchActive(false);
    };
  }, []);

  // 1. Process QR Payload or Manual Search
  const processIdentification = async (rawCode: string) => {
    if (!rawCode || loading) return;
    const cleanRaw = rawCode.trim();

    // Prevent repeated API calls while same QR is in view
    if (cleanRaw === lastScannedCode && lookupResult?.found) {
      return;
    }

    setLoading(true);
    setScanLocked(true);
    setErrorMessage('');
    setLastScannedCode(cleanRaw);

    try {
      const res = await lookupDogByTag(cleanRaw, user?.role || 'citizen');
      setLookupResult(res);

      if (res.found && res.dog) {
        setIdentifiedDog(res.dog);
        setIsScannerActive(false); // Stop scanner on successful match

        // Load medical records if user has medical authority (vet / ngo / admin)
        if (user && ['veterinary', 'ngo', 'admin'].includes(user.role)) {
          try {
            const meds = await getMedicalRecordsForDog(res.dog.dogId);
            setDogMedicalRecords(meds);
          } catch {
            setDogMedicalRecords([]);
          }
        }
      } else {
        setIdentifiedDog(null);
        setDogMedicalRecords([]);
        if (res.status === 'unregistered') {
          setErrorMessage(`Tag ID "${res.tagId}" is not registered in SafePaws.`);
        } else {
          setErrorMessage(res.message || 'Unable to identify tag.');
        }
      }
    } catch (e: any) {
      setErrorMessage(e.message || 'Error communicating with SafePaws tag registry.');
      setLookupResult({
        found: false,
        dog: null,
        tagId: cleanRaw,
        status: 'error',
        message: e.message || 'Database connection error.',
      });
    } finally {
      setLoading(false);
    }
  };

  // 2. Camera Barcode Scanned Handler
  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanLocked || loading) return;
    processIdentification(data);
  };

  // 3. Start Camera Scanner
  const handleStartScanner = async () => {
    if (!permission?.granted) {
      const permRes = await requestPermission();
      if (!permRes.granted) {
        Alert.alert(
          'Camera Permission Denied',
          'Camera access is required to scan QR ear tags. You can enable camera permission in device settings or enter the printed Dog ID manually.'
        );
        return;
      }
    }
    setScanLocked(false);
    setIsScannerActive(true);
    setErrorMessage('');
  };

  // 4. Stop Camera Scanner
  const handleStopScanner = () => {
    setIsScannerActive(false);
    setTorchActive(false);
  };

  // 5. Pick QR Image from Gallery
  const handlePickQRImage = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Denied', 'Media library access is required to select a saved tag image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setLoading(true);
        setErrorMessage('');
        try {
          const decodedText = await decodeQRCodeFromImage(result.assets[0].uri);
          await processIdentification(decodedText);
        } catch (qrErr: any) {
          setErrorMessage(qrErr.message || 'Unable to read QR code from the selected image. Please ensure good lighting and high contrast.');
        } finally {
          setLoading(false);
        }
      }
    } catch (e: any) {
      setErrorMessage('Failed to open gallery: ' + e.message);
    }
  };

  // 6. Clear Scan State
  const handleClearScan = () => {
    setIdentifiedDog(null);
    setLookupResult(null);
    setLastScannedCode('');
    setErrorMessage('');
    setManualId('');
    setScanLocked(false);
  };

  const isAuthorized = user && ['admin', 'veterinary', 'ngo'].includes(user.role);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {/* Top Header Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>Ear Tag Scanner</Text>
          <Text style={styles.topSub}>Official SafePaws Canine Identification</Text>
        </View>
        {identifiedDog && (
          <TouchableOpacity onPress={() => setTagPreviewVisible(true)} style={styles.tagPreviewBtn} activeOpacity={0.8}>
            <Ionicons name="pricetag" size={16} color="#FDE047" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* CAMERA SCANNING AREA */}
        <View style={styles.cameraContainer}>
          {isScannerActive ? (
            <View style={styles.cameraBox}>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                enableTorch={torchActive}
                barcodeScannerSettings={{
                  barcodeTypes: ['qr'],
                }}
                onBarcodeScanned={scanLocked ? undefined : handleBarcodeScanned}
              >
                {/* Viewfinder Overlay */}
                <View style={styles.cameraOverlay}>
                  <View style={styles.scanTarget}>
                    <View style={[styles.corner, styles.cornerTL]} />
                    <View style={[styles.corner, styles.cornerTR]} />
                    <View style={[styles.corner, styles.cornerBL]} />
                    <View style={[styles.corner, styles.cornerBR]} />

                    {/* Animated Scanning Laser Line */}
                    <Animated.View
                      style={[
                        styles.laserLine,
                        { transform: [{ translateY: laserAnim }] },
                      ]}
                    />
                  </View>

                  <Text style={styles.overlayHint}>
                    Align ear tag QR code within the frame
                  </Text>
                </View>
              </CameraView>

              {/* Torch Button Floating Overlay */}
              <TouchableOpacity
                style={[styles.torchBtn, torchActive && styles.torchBtnActive]}
                onPress={() => setTorchActive(!torchActive)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={torchActive ? 'flash' : 'flash-off-outline'}
                  size={18}
                  color={torchActive ? '#FCD34D' : '#FFFFFF'}
                />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.cameraInactiveBox}>
              <View style={styles.inactiveIconCircle}>
                <Ionicons name="qr-code-outline" size={48} color={colors.primaryLight} />
              </View>
              <Text style={styles.inactiveTitle}>Camera Scanner Paused</Text>
              <Text style={styles.inactiveSub}>
                Position the camera over the dog's approved ear tag or collar QR code.
              </Text>
            </View>
          )}
        </View>

        {/* SCANNER CONTROLS BAR */}
        <View style={styles.scannerControlsRow}>
          {isScannerActive ? (
            <TouchableOpacity style={styles.stopBtn} onPress={handleStopScanner} activeOpacity={0.85}>
              <Ionicons name="pause" size={16} color="#FFFFFF" />
              <Text style={styles.controlBtnText}>Stop Scanner</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.startBtn} onPress={handleStartScanner} activeOpacity={0.85}>
              <Ionicons name="camera" size={16} color="#FFFFFF" />
              <Text style={styles.controlBtnText}>Start Scanner</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.uploadBtn} onPress={handlePickQRImage} activeOpacity={0.85}>
            <Ionicons name="image-outline" size={16} color="#93C5FD" />
            <Text style={styles.uploadBtnText}>Upload QR Image</Text>
          </TouchableOpacity>

          {(identifiedDog || lookupResult || lastScannedCode) && (
            <TouchableOpacity style={styles.clearBtn} onPress={handleClearScan} activeOpacity={0.85}>
              <Ionicons name="trash-outline" size={16} color="#F87171" />
              <Text style={styles.clearBtnText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* LOADING INDICATOR */}
        {loading && (
          <View style={styles.loadingBanner}>
            <ActivityIndicator size="small" color={colors.primaryLight} />
            <Text style={styles.loadingBannerText}>Verifying Ear Tag with SafePaws Registry...</Text>
          </View>
        )}

        {/* ERROR / FEEDBACK BANNER */}
        {errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={20} color={colors.status.red} />
            <View style={{ flex: 1 }}>
              <Text style={styles.errorText}>{errorMessage}</Text>
              {lookupResult?.status === 'unregistered' && isAuthorized && (
                <TouchableOpacity
                  style={styles.registerDogActionBtn}
                  onPress={() => router.push('/report')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.registerDogActionText}>+ Register Dog with this Tag</Text>
                </TouchableOpacity>
              )}
              {lookupResult?.status === 'error' && (
                <TouchableOpacity
                  style={styles.retryActionBtn}
                  onPress={() => processIdentification(lastScannedCode)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="refresh" size={14} color="#93C5FD" />
                  <Text style={styles.retryActionText}>Retry Search</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : null}

        {/* ================= RESULT SECTION: IDENTIFIED DOG PROFILE ================= */}
        {identifiedDog && (
          <View style={styles.dogProfileCard}>
            <View style={styles.profileBadgeHeader}>
              <View style={styles.verifiedTagPill}>
                <Ionicons name="checkmark-circle" size={14} color="#34D399" />
                <Text style={styles.verifiedTagText}>OFFICIAL REGISTERED CANINE</Text>
              </View>
              {identifiedDog.tagStatus && (
                <View
                  style={[
                    styles.statusPill,
                    identifiedDog.tagStatus === 'active'
                      ? styles.statusPillActive
                      : styles.statusPillInactive,
                  ]}
                >
                  <Text style={styles.statusPillLabel}>{identifiedDog.tagStatus.toUpperCase()}</Text>
                </View>
              )}
            </View>

            {/* Photo & Identity Header */}
            <View style={styles.dogHeaderRow}>
              <Image source={{ uri: identifiedDog.photoUrl }} style={styles.dogAvatar} />
              <View style={{ flex: 1 }}>
                <Text style={styles.dogName}>{identifiedDog.name}</Text>
                <View style={styles.idChipRow}>
                  <View style={styles.idChip}>
                    <Text style={styles.idChipText}>Dog ID: {identifiedDog.dogId}</Text>
                  </View>
                  <View style={[styles.idChip, { backgroundColor: '#FDE047' }]}>
                    <Text style={[styles.idChipText, { color: '#0F172A', fontWeight: '900' }]}>
                      Tag: {identifiedDog.tagId || identifiedDog.qrCode}
                    </Text>
                  </View>
                </View>
                <Text style={styles.dogBreedText}>
                  {identifiedDog.breed || 'Indian Pariah Dog / Indie'}
                </Text>
              </View>
            </View>

            {/* Quick Canine Attributes Grid */}
            <View style={styles.attrGrid}>
              <View style={styles.attrBox}>
                <Text style={styles.attrLabel}>Estimated Age</Text>
                <Text style={styles.attrValue}>{identifiedDog.age || 'Not available'}</Text>
              </View>
              <View style={styles.attrBox}>
                <Text style={styles.attrLabel}>Coat Colour</Text>
                <Text style={styles.attrValue}>{identifiedDog.color || 'Not available'}</Text>
              </View>
              <View style={styles.attrBox}>
                <Text style={styles.attrLabel}>Gender / Sex</Text>
                <Text style={styles.attrValue}>{identifiedDog.gender || 'Not available'}</Text>
              </View>
              <View style={styles.attrBox}>
                <Text style={styles.attrLabel}>Vaccination</Text>
                <Text
                  style={[
                    styles.attrValue,
                    {
                      color:
                        identifiedDog.vaccinationStatus === 'vaccinated'
                          ? '#34D399'
                          : '#F87171',
                    },
                  ]}
                >
                  {identifiedDog.vaccinationStatus === 'vaccinated' ? 'Vaccinated' : 'Unvaccinated'}
                </Text>
              </View>
            </View>

            {/* Location & Last Observation */}
            <View style={styles.locationSection}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="location" size={15} color="#60A5FA" />
                <Text style={styles.sectionTitle}>Last Recorded Location</Text>
              </View>
              <Text style={styles.addressText}>{identifiedDog.address || 'Not available'}</Text>
              <Text style={styles.timestampText}>
                Last Updated: {identifiedDog.lastLocationUpdatedAt ? new Date(identifiedDog.lastLocationUpdatedAt).toLocaleString() : 'Not available'}
              </Text>
            </View>

            {/* Welfare & Rescue Status */}
            <View style={styles.statusRow}>
              <Text style={styles.statusRowLabel}>Welfare Status:</Text>
              <Text style={styles.statusRowValue}>
                {identifiedDog.rescueStatus?.replace('_', ' ').toUpperCase() || 'REGISTERED'}
              </Text>
            </View>

            {/* Medical / Treatment History (RBAC: Vet/NGO/Admin full details, Citizen summarized) */}
            <View style={styles.medicalSection}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="medkit" size={15} color="#34D399" />
                <Text style={styles.sectionTitle}>Medical & Treatment Records</Text>
              </View>

              {isAuthorized ? (
                dogMedicalRecords.length > 0 ? (
                  dogMedicalRecords.map((med, idx) => (
                    <View key={med.recordId || idx} style={styles.medicalRecordItem}>
                      <Text style={styles.medDiagnosis}>🩺 {med.diagnosis}</Text>
                      <Text style={styles.medTreatment}>Treatment: {med.treatment}</Text>
                      <Text style={styles.medDoctor}>Vet: {med.veterinarianName} • {new Date(med.createdAt).toLocaleDateString()}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noMedText}>No medical interventions logged yet.</Text>
                )
              ) : (
                <Text style={styles.citizenMedNotice}>
                  Protected records. Clinical notes and prescription details are restricted to authorized veterinary and shelter personnel.
                </Text>
              )}
            </View>

            {/* ACTION BUTTONS BAR */}
            <View style={styles.actionButtonsCol}>
              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={styles.actionBtnPrimary}
                  onPress={() => router.push(`/dog/${identifiedDog.dogId}`)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="eye-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.actionBtnText}>View Full Profile</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionBtnSecondary}
                  onPress={() => router.push(`/map`)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="map-outline" size={16} color="#93C5FD" />
                  <Text style={styles.actionBtnSecondaryText}>View on Map</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={styles.actionBtnOutline}
                  onPress={() => router.push('/report')}
                  activeOpacity={0.85}
                >
                  <Ionicons name="alert-circle-outline" size={16} color="#FBBF24" />
                  <Text style={[styles.actionBtnOutlineText, { color: '#FBBF24' }]}>Report Welfare Concern</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionBtnOutline}
                  onPress={() => router.push('/emergency/bite-report')}
                  activeOpacity={0.85}
                >
                  <Ionicons name="flame-outline" size={16} color="#F87171" />
                  <Text style={[styles.actionBtnOutlineText, { color: '#F87171' }]}>Report Safety Incident</Text>
                </TouchableOpacity>
              </View>

              {/* Tag Preview & Replacement Actions (Authorized) */}
              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={styles.tagPrintActionBtn}
                  onPress={() => setTagPreviewVisible(true)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="pricetag-outline" size={15} color="#FDE047" />
                  <Text style={styles.tagPrintActionText}>Printable Tag Preview</Text>
                </TouchableOpacity>

                {isAuthorized && (
                  <TouchableOpacity
                    style={styles.tagReplaceActionBtn}
                    onPress={() => setTagAssignVisible(true)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="repeat" size={15} color="#60A5FA" />
                    <Text style={styles.tagReplaceActionText}>Replace Ear Tag</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        )}

        {/* ================= MANUAL DOG ID ENTRY FALLBACK ================= */}
        <View style={styles.manualSectionCard}>
          <View style={styles.manualHeaderRow}>
            <Ionicons name="keypad-outline" size={18} color={colors.primaryLight} />
            <Text style={styles.manualTitle}>Manual Dog ID Entry</Text>
          </View>
          <Text style={styles.manualSub}>
            If the physical ear tag QR is damaged, soiled, or unreadable, enter the printed ID code:
          </Text>

          <View style={styles.manualInputRow}>
            <TextInput
              style={styles.manualInput}
              placeholder="e.g. SP1025 or SP-DOG-0001"
              placeholderTextColor={colors.textMuted}
              value={manualId}
              onChangeText={setManualId}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={styles.searchBtn}
              onPress={() => processIdentification(manualId)}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="search" size={16} color="#FFFFFF" />
                  <Text style={styles.searchBtnText}>Search</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Quick Test Samples */}
          <View style={styles.sampleChipsRow}>
            <Text style={styles.sampleLabel}>Test Dogs:</Text>
            {['SP1025', 'SP1002', 'SP-DOG-0004'].map((code) => (
              <TouchableOpacity
                key={code}
                style={styles.sampleChip}
                onPress={() => {
                  setManualId(code);
                  processIdentification(code);
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.sampleChipText}>{code}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* SCENARIO G: DOG HAS NO TAG ASSISTANCE */}
        <View style={styles.noTagHelpCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="help-buoy-outline" size={18} color="#FBBF24" />
            <Text style={styles.noTagTitle}>Canine Has No Identification Tag?</Text>
          </View>
          <Text style={styles.noTagSub}>
            If a dog is untagged, file a community sighting report or photograph the dog for AI morphological breed recognition.
          </Text>

          <View style={styles.noTagActionsRow}>
            <TouchableOpacity
              style={styles.noTagActionBtn}
              onPress={() => router.push('/report')}
              activeOpacity={0.85}
            >
              <Ionicons name="megaphone-outline" size={15} color="#93C5FD" />
              <Text style={styles.noTagActionText}>Report Sighting</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.noTagActionBtn}
              onPress={() => router.push('/ai-dog-analysis')}
              activeOpacity={0.85}
            >
              <Ionicons name="hardware-chip-outline" size={15} color="#34D399" />
              <Text style={styles.noTagActionText}>AI Dog Vision</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Printable Ear Tag Preview Modal */}
      <EarTagPreviewModal
        visible={tagPreviewVisible}
        dog={identifiedDog}
        onClose={() => setTagPreviewVisible(false)}
      />

      {/* Authorized Tag Replacement Modal */}
      <TagAssignmentModal
        visible={tagAssignVisible}
        dog={identifiedDog}
        currentUser={user}
        onClose={() => setTagAssignVisible(false)}
        onSuccess={(updated) => {
          setIdentifiedDog(updated);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  topSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  tagPreviewBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(253, 224, 71, 0.15)',
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  // Camera Viewport
  cameraContainer: {
    height: 280,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    marginBottom: spacing.md,
  },
  cameraBox: {
    flex: 1,
    position: 'relative',
  },
  cameraInactiveBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: '#1E293B',
  },
  inactiveIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(37, 99, 235, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  inactiveTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  inactiveSub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  cameraOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTarget: {
    width: 200,
    height: 200,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: '#10B981',
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  laserLine: {
    width: 190,
    height: 3,
    backgroundColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 4,
  },
  overlayHint: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 18,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  torchBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  torchBtnActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.4)',
    borderColor: '#F59E0B',
  },
  // Controls Row
  scannerControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  startBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: borderRadius.md,
  },
  stopBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EF4444',
    paddingVertical: 12,
    borderRadius: borderRadius.md,
  },
  controlBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  uploadBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.4)',
    paddingVertical: 12,
    borderRadius: borderRadius.md,
  },
  uploadBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#93C5FD',
  },
  clearBtn: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F87171',
  },
  loadingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: spacing.sm,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  loadingBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#93C5FD',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: 13,
    color: '#FCA5A5',
    lineHeight: 18,
  },
  registerDogActionBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  registerDogActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  retryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  retryActionText: {
    fontSize: 11,
    color: '#93C5FD',
    fontWeight: '600',
  },
  // Identified Dog Profile Card
  dogProfileCard: {
    backgroundColor: '#1E293B',
    borderRadius: borderRadius.xl,
    padding: spacing.base,
    borderWidth: 1.5,
    borderColor: '#3B82F6',
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  profileBadgeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  verifiedTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  verifiedTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: 0.5,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusPillActive: {
    backgroundColor: 'rgba(52, 211, 153, 0.2)',
  },
  statusPillInactive: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  statusPillLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dogHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.md,
  },
  dogAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#60A5FA',
  },
  dogName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  idChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 4,
  },
  idChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  idChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  dogBreedText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  attrGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: spacing.sm,
  },
  attrBox: {
    width: '48%',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    padding: 8,
    borderRadius: 8,
  },
  attrLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  attrValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F8FAFC',
    marginTop: 2,
  },
  locationSection: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#93C5FD',
  },
  addressText: {
    fontSize: 12,
    color: '#F1F5F9',
    lineHeight: 16,
  },
  timestampText: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 3,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    marginBottom: spacing.sm,
  },
  statusRowLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  statusRowValue: {
    fontSize: 12,
    fontWeight: '800',
    color: '#34D399',
  },
  medicalSection: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  medicalRecordItem: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  medDiagnosis: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  medTreatment: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  medDoctor: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  noMedText: {
    fontSize: 11,
    color: colors.textMuted,
    fontStyle: 'italic',
    marginTop: 4,
  },
  citizenMedNotice: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 15,
    marginTop: 4,
  },
  actionButtonsCol: {
    gap: 8,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
  },
  actionBtnSecondaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#93C5FD',
  },
  actionBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
  },
  actionBtnOutlineText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tagPrintActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(253, 224, 71, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(253, 224, 71, 0.4)',
    paddingVertical: 9,
    borderRadius: borderRadius.md,
  },
  tagPrintActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FDE047',
  },
  tagReplaceActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(129, 140, 248, 0.4)',
    paddingVertical: 9,
    borderRadius: borderRadius.md,
  },
  tagReplaceActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#A5B4FC',
  },
  // Manual Entry Card
  manualSectionCard: {
    backgroundColor: '#1E293B',
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: spacing.md,
  },
  manualHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  manualTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F1F5F9',
  },
  manualSub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
    marginBottom: spacing.sm,
  },
  manualInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  manualInput: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: spacing.sm,
    paddingVertical: Platform.OS === 'ios' ? 12 : 9,
    color: '#FFFFFF',
    fontSize: 13,
  },
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  searchBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sampleChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.sm,
  },
  sampleLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  sampleChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  sampleChipText: {
    fontSize: 11,
    color: '#93C5FD',
    fontWeight: '600',
  },
  // No Tag Assistance Card
  noTagHelpCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  noTagTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FCD34D',
  },
  noTagSub: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 15,
    marginVertical: 6,
  },
  noTagActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  noTagActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 8,
    borderRadius: borderRadius.md,
  },
  noTagActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E2E8F0',
  },
});
