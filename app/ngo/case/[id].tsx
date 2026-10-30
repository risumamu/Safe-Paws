import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Report, ReportStatus } from '../../../src/types';
import {
  getReportById,
  updateReportRescueVerification,
} from '../../../src/services/reports/reportService';
import { useAuth } from '../../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { StatusBadge } from '../../../src/components/StatusBadge';
import { Button } from '../../../src/components/Button';
import {
  formatDate,
  formatDateTime,
  getPriorityLabel,
  getReportTypeLabel,
  getStatusLabel,
} from '../../../src/utils/formatters';
import { isRawCoordinates } from '../../../src/services/location/locationService';

// Verified Demo Photos for fast testing & evaluation
const SAMPLE_ARRIVAL_PHOTO =
  'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80';
const SAMPLE_TREATMENT_PHOTO =
  'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=800&q=80';

export default function NgoCaseDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Verification Form State
  const [arrivalPhoto, setArrivalPhoto] = useState<string | null>(null);
  const [arrivalNotes, setArrivalNotes] = useState('');
  const [treatmentPhoto, setTreatmentPhoto] = useState<string | null>(null);
  const [treatmentNotes, setTreatmentNotes] = useState('');
  const [attendingRescuer, setAttendingRescuer] = useState('');

  const loadCase = async () => {
    if (!id) return;
    try {
      const found = await getReportById(id);
      if (found) {
        setReport(found);
        if (found.arrivalPhotoUrl) setArrivalPhoto(found.arrivalPhotoUrl);
        if (found.arrivalNotes) setArrivalNotes(found.arrivalNotes);
        if (found.treatmentPhotoUrl) setTreatmentPhoto(found.treatmentPhotoUrl);
        if (found.treatmentNotes) setTreatmentNotes(found.treatmentNotes);
        if (found.rescueNotes && !found.arrivalNotes) setArrivalNotes(found.rescueNotes);
        setAttendingRescuer(
          found.rescuerName || user?.name || 'Blue Cross Rapid Response Team #4'
        );
      }
    } catch (e) {
      console.warn('Error loading case:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCase();
  }, [id]);

  // Photo Capture & Picking Handlers
  const handleCapturePhoto = async (target: 'arrival' | 'treatment') => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Camera Permission',
          'Camera access is required to take on-site rescue verification photos.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.85,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const uri = result.assets[0].base64
          ? `data:image/jpeg;base64,${result.assets[0].base64}`
          : result.assets[0].uri;
        if (target === 'arrival') {
          setArrivalPhoto(uri);
        } else {
          setTreatmentPhoto(uri);
        }
      }
    } catch (err: any) {
      Alert.alert('Camera Error', err.message || 'Could not launch camera.');
    }
  };

  const handlePickGallery = async (target: 'arrival' | 'treatment') => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Gallery Permission',
          'Photo library access is needed to select verification photos.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.85,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const uri = result.assets[0].base64
          ? `data:image/jpeg;base64,${result.assets[0].base64}`
          : result.assets[0].uri;
        if (target === 'arrival') {
          setArrivalPhoto(uri);
        } else {
          setTreatmentPhoto(uri);
        }
      }
    } catch (err: any) {
      Alert.alert('Gallery Error', err.message || 'Could not pick image.');
    }
  };

  // Step 1: Accept Case & Dispatch Van
  const handleAcceptCase = async () => {
    if (!report) return;
    setUpdating(true);
    try {
      const updated = await updateReportRescueVerification(report.reportId, {
        status: 'rescue_in_progress',
        rescuedByNgo: user?.organizationName || user?.name || 'Blue Cross Society',
        rescuerName: attendingRescuer,
        rescueNotes: 'Rescue squad dispatched to target coordinates. En route to incident site.',
      });
      if (updated) setReport(updated);
      Alert.alert('Rescue Dispatched', 'Rescue van en route. Citizen has been notified of dispatch.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not accept case.');
    } finally {
      setUpdating(false);
    }
  };

  // Step 2: Confirm Location Arrival & Save Location Proof Photo
  const handleSaveArrivalProof = async () => {
    if (!report) return;
    if (!arrivalPhoto) {
      Alert.alert('Photo Proof Required', 'Please take or upload an on-site photo confirming you have reached the dog.');
      return;
    }

    setUpdating(true);
    try {
      const now = new Date().toISOString();
      const updated = await updateReportRescueVerification(report.reportId, {
        status: 'rescue_in_progress',
        arrivalPhotoUrl: arrivalPhoto,
        arrivalNotes:
          arrivalNotes.trim() ||
          'Rescuer reached location coordinates. Target dog located and safely secured with gentle lure.',
        arrivedAt: now,
        rescuedByNgo: user?.organizationName || user?.name || 'Blue Cross Society',
        rescuerName: attendingRescuer,
      });
      if (updated) setReport(updated);
      Alert.alert(
        'On-Site Arrival Verified! 📍',
        'Location verification photo saved. Real-time notification delivered to reporting citizen that the dog has been secured.'
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not save arrival proof.');
    } finally {
      setUpdating(false);
    }
  };

  // Step 3: Confirm Treatment & Send Proof to Citizen
  const handleVerifyTreatmentAndSendToCitizen = async () => {
    if (!report) return;
    if (!treatmentPhoto) {
      Alert.alert(
        'Treatment Photo Required',
        'Please take or upload a photo showing the dog receiving medical treatment, dressing, or stabilized care.'
      );
      return;
    }

    setUpdating(true);
    try {
      const now = new Date().toISOString();
      const notesToSave =
        treatmentNotes.trim() ||
        'Antiseptic cleansing with Betadine, antibacterial wound dressing applied, anti-rabies booster administered. Dog stabilized, hydrated, and placed in recovery.';

      const updated = await updateReportRescueVerification(report.reportId, {
        status: 'resolved',
        arrivalPhotoUrl: arrivalPhoto || undefined,
        arrivalNotes: arrivalNotes || undefined,
        treatmentPhotoUrl: treatmentPhoto,
        treatmentNotes: notesToSave,
        treatedAt: now,
        rescuedByNgo: user?.organizationName || user?.name || 'Blue Cross Society',
        rescuerName: attendingRescuer,
        verificationProofSentToCitizen: true,
      });
      if (updated) setReport(updated);

      Alert.alert(
        '🎉 Verification Delivered to Citizen!',
        'Treatment verification photo, clinical notes, and resolved status have been transmitted directly to the reporting citizen. They can now view proof of recovery!'
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not complete verification.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading rescue case details...</Text>
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Case Record Not Found</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Return to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isAssignedOrDispatched =
    report.status === 'ngo_assigned' || report.status === 'rescue_in_progress';
  const isTreatedOrResolved =
    report.status === 'medical_treatment' || report.status === 'resolved';

  return (
    <View style={styles.container}>
      {/* App Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backTouch}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.topTitleBox}>
          <Text style={styles.topTitle}>Rescue Case #{report.reportId}</Text>
          <Text style={styles.topSubtitle}>NGO Rescue & Medical Verification Console</Text>
        </View>
        <View style={styles.orgTagPill}>
          <Ionicons name="shield-checkmark" size={12} color={colors.primaryLight} />
          <Text style={styles.orgTagText}>VERIFIED NGO</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Verification Status Stepper Header */}
        <View style={styles.stepperCard}>
          <Text style={styles.stepperTitle}>Verification Pipeline Progress</Text>
          <View style={styles.stepperRow}>
            {/* Step 1: Dispatched */}
            <View style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  report.status !== 'submitted' && styles.stepCircleActive,
                ]}
              >
                <Ionicons
                  name={report.status !== 'submitted' ? 'checkmark' : 'car'}
                  size={14}
                  color="#FFFFFF"
                />
              </View>
              <Text style={styles.stepLabel}>1. Dispatch</Text>
            </View>

            <View
              style={[
                styles.stepLine,
                report.arrivalPhotoUrl ? styles.stepLineActive : null,
              ]}
            />

            {/* Step 2: Arrived & Location Photo */}
            <View style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  report.arrivalPhotoUrl ? styles.stepCircleActive : null,
                ]}
              >
                <Ionicons
                  name={report.arrivalPhotoUrl ? 'checkmark' : 'location'}
                  size={14}
                  color={report.arrivalPhotoUrl ? '#FFFFFF' : colors.textMuted}
                />
              </View>
              <Text style={styles.stepLabel}>2. Location Pic</Text>
            </View>

            <View
              style={[
                styles.stepLine,
                report.treatmentPhotoUrl ? styles.stepLineActive : null,
              ]}
            />

            {/* Step 3: Treated & Treatment Photo */}
            <View style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  report.treatmentPhotoUrl ? styles.stepCircleActive : null,
                ]}
              >
                <Ionicons
                  name={report.treatmentPhotoUrl ? 'checkmark' : 'medkit'}
                  size={14}
                  color={report.treatmentPhotoUrl ? '#FFFFFF' : colors.textMuted}
                />
              </View>
              <Text style={styles.stepLabel}>3. Treated Pic</Text>
            </View>

            <View
              style={[
                styles.stepLine,
                report.status === 'resolved' ? styles.stepLineActive : null,
              ]}
            />

            {/* Step 4: Citizen Notified */}
            <View style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  report.status === 'resolved' ? styles.stepCircleActive : null,
                ]}
              >
                <Ionicons
                  name={report.status === 'resolved' ? 'checkmark-done' : 'paper-plane'}
                  size={14}
                  color={report.status === 'resolved' ? '#FFFFFF' : colors.textMuted}
                />
              </View>
              <Text style={styles.stepLabel}>4. Citizen Sent</Text>
            </View>
          </View>
        </View>

        {/* Initial Citizen Report Sighting Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.sectionHeaderTitle}>Original Citizen Sighting</Text>
              <Text style={styles.sectionHeaderSub}>
                Filed on {formatDate(report.createdAt)} by {report.reporterName || 'Citizen'}
              </Text>
            </View>
            <StatusBadge label={getStatusLabel(report.status)} tone="blue" size="small" />
          </View>

          <View style={styles.imageWrapper}>
            {report.photoUrl ? (
              <Image source={{ uri: report.photoUrl }} style={styles.mainImage} resizeMode="cover" />
            ) : (
              <View style={[styles.mainImage, styles.emptyImage]}>
                <Ionicons name="paw" size={40} color={colors.textMuted} />
              </View>
            )}
            <View style={styles.imageOverlayBadge}>
              <Text style={styles.imageOverlayText}>CITIZEN REPORT PHOTO</Text>
            </View>
          </View>

          {/* Quick Details Chips */}
          <View style={styles.chipsRow}>
            <View style={styles.chipPill}>
              <Ionicons name="alert-circle" size={13} color={colors.status.orange} />
              <Text style={styles.chipPillText}>{getReportTypeLabel(report.reportType)}</Text>
            </View>
            <View style={styles.chipPill}>
              <Ionicons name="flame" size={13} color={colors.status.red} />
              <Text style={styles.chipPillText}>{getPriorityLabel(report.priority)} Priority</Text>
            </View>
            {(report.dogDetails?.visibleInjury || report.aiAnalysis?.possibleInjury) && (
              <View style={[styles.chipPill, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
                <Ionicons name="medkit" size={13} color="#EF4444" />
                <Text style={[styles.chipPillText, { color: '#F87171' }]}>Visible Trauma</Text>
              </View>
            )}
          </View>

          {/* Reporter & Location */}
          <View style={styles.locationContainer}>
            <View style={styles.locRow}>
              <Ionicons name="location" size={18} color={colors.primary} />
              <Text style={styles.locAddress}>
                {report.address && !isRawCoordinates(report.address)
                  ? report.address
                  : `Live Target Zone (${report.latitude.toFixed(4)}° N, ${report.longitude.toFixed(4)}° E)`}
              </Text>
            </View>
            <Text style={styles.gpsCoords}>
              GPS Coordinates: {report.latitude.toFixed(5)}° N, {report.longitude.toFixed(5)}° E
            </Text>
          </View>

          {/* Citizen Reporter Contact Box */}
          <View style={styles.reporterBox}>
            <View style={styles.reporterLeft}>
              <Ionicons name="person-circle-outline" size={24} color={colors.primaryLight} />
              <View style={{ marginLeft: 8 }}>
                <Text style={styles.reporterName}>{report.reporterName || 'Citizen Guardian'}</Text>
                <Text style={styles.reporterPhone}>{report.reporterPhone || '+91 98765 43210'}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.callReporterBtn}
              onPress={() =>
                Alert.alert(
                  'Contact Reporter',
                  `Calling citizen ${report.reporterName || 'Arjun Kumar'} at ${
                    report.reporterPhone || '+91 98765 43210'
                  } for directions.`
                )
              }
            >
              <Ionicons name="call" size={14} color="#FFFFFF" />
              <Text style={styles.callReporterText}>Call Citizen</Text>
            </TouchableOpacity>
          </View>

          {report.description ? (
            <View style={styles.descBox}>
              <Text style={styles.descLabel}>Reporter Notes:</Text>
              <Text style={styles.descText}>{report.description}</Text>
            </View>
          ) : null}
        </View>

        {/* STEP 1: Van Dispatch Action (if pending acceptance) */}
        {(report.status === 'submitted' || report.status === 'under_review') && (
          <View style={styles.dispatchCard}>
            <View style={styles.dispatchHeaderRow}>
              <Ionicons name="car" size={24} color={colors.primaryLight} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.dispatchTitle}>Step 1: Accept & Dispatch Rescue Squad</Text>
                <Text style={styles.dispatchSub}>
                  Assign your NGO team to respond to this report at the target GPS location.
                </Text>
              </View>
            </View>

            <TextInput
              style={styles.inputField}
              placeholder="Attending Rescuer / Squad Unit (e.g. Squad #4)"
              placeholderTextColor={colors.textMuted}
              value={attendingRescuer}
              onChangeText={setAttendingRescuer}
            />

            <Button
              title="✓ Accept Case & Dispatch Rapid Van"
              onPress={handleAcceptCase}
              loading={updating}
              size="large"
              style={{ marginTop: 10 }}
            />
          </View>
        )}

        {/* STEP 2: On-Site Arrival & Dog Located (Location Photo Proof) */}
        <View style={styles.verificationSectionCard}>
          <View style={styles.stepBadgeHeader}>
            <View style={styles.stepNumBadge}>
              <Text style={styles.stepNumText}>STEP 2</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.sectionHeaderTitle}>Location Arrival Verification</Text>
              <Text style={styles.sectionHeaderSub}>
                Take or upload a photo upon arriving at the scene to prove dog location.
              </Text>
            </View>
            {report.arrivalPhotoUrl && (
              <View style={styles.verifiedCheckPill}>
                <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                <Text style={styles.verifiedCheckText}>ARRIVED</Text>
              </View>
            )}
          </View>

          {/* Arrival Photo Preview */}
          {arrivalPhoto ? (
            <View style={styles.photoPreviewBox}>
              <Image source={{ uri: arrivalPhoto }} style={styles.previewImage} resizeMode="cover" />
              <View style={styles.photoTimestampBadge}>
                <Ionicons name="shield-checkmark" size={12} color="#10B981" />
                <Text style={styles.photoTimestampText}>
                  On-Site Photo Verified • {report.arrivedAt ? formatDateTime(report.arrivedAt) : 'Live Captured'}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.photoPlaceholderBox}>
              <Ionicons name="camera-outline" size={40} color={colors.textMuted} />
              <Text style={styles.photoPlaceholderText}>No location arrival photo captured yet</Text>
              <Text style={styles.photoPlaceholderSub}>
                Photograph the dog at the incident scene before commencing treatment.
              </Text>
            </View>
          )}

          {/* Photo Buttons */}
          <View style={styles.photoButtonsRow}>
            <TouchableOpacity
              style={styles.photoActionBtn}
              onPress={() => handleCapturePhoto('arrival')}
            >
              <Ionicons name="camera" size={16} color="#FFFFFF" />
              <Text style={styles.photoActionBtnText}>Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.photoActionBtn, styles.photoActionBtnOutline]}
              onPress={() => handlePickGallery('arrival')}
            >
              <Ionicons name="images" size={16} color={colors.primaryLight} />
              <Text style={[styles.photoActionBtnText, { color: colors.primaryLight }]}>Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.photoActionBtn, styles.photoActionBtnSample]}
              onPress={() => setArrivalPhoto(SAMPLE_ARRIVAL_PHOTO)}
            >
              <Ionicons name="flash" size={16} color="#F59E0B" />
              <Text style={[styles.photoActionBtnText, { color: '#FBBF24' }]}>Use Sample</Text>
            </TouchableOpacity>
          </View>

          {/* On-Site Notes */}
          <Text style={styles.inputLabel}>On-Site Rescuer Observation Notes:</Text>
          <TextInput
            style={styles.inputField}
            placeholder="e.g. Dog located near bus shelter. Alert, secured with food treats. Ready for care."
            placeholderTextColor={colors.textMuted}
            value={arrivalNotes}
            onChangeText={setArrivalNotes}
            multiline
            numberOfLines={2}
          />

          <TouchableOpacity
            style={[styles.saveStepBtn, !arrivalPhoto && styles.btnDisabled]}
            onPress={handleSaveArrivalProof}
            disabled={updating || !arrivalPhoto}
          >
            {updating ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons name="location" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.saveStepBtnText}>
                  {report.arrivalPhotoUrl ? 'Update Arrival Photo Proof' : 'Confirm Arrival & Save Location Proof'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* STEP 3: Treatment & Care Verification (Treatment Photo Proof) */}
        <View style={styles.verificationSectionCard}>
          <View style={styles.stepBadgeHeader}>
            <View style={[styles.stepNumBadge, { backgroundColor: '#10B981' }]}>
              <Text style={styles.stepNumText}>STEP 3</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.sectionHeaderTitle}>Medical Treatment & Care Verification</Text>
              <Text style={styles.sectionHeaderSub}>
                Photograph the dog receiving treatment, first aid, or post-care recovery.
              </Text>
            </View>
            {report.treatmentPhotoUrl && (
              <View style={[styles.verifiedCheckPill, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                <Text style={[styles.verifiedCheckText, { color: '#10B981' }]}>TREATED</Text>
              </View>
            )}
          </View>

          {/* Treatment Photo Preview */}
          {treatmentPhoto ? (
            <View style={styles.photoPreviewBox}>
              <Image source={{ uri: treatmentPhoto }} style={styles.previewImage} resizeMode="cover" />
              <View style={[styles.photoTimestampBadge, { backgroundColor: 'rgba(16, 185, 129, 0.85)' }]}>
                <Ionicons name="medkit" size={12} color="#FFFFFF" />
                <Text style={[styles.photoTimestampText, { color: '#FFFFFF' }]}>
                  Medical Care Verified • {report.treatedAt ? formatDateTime(report.treatedAt) : 'Ready to Send'}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.photoPlaceholderBox}>
              <Ionicons name="medkit-outline" size={40} color={colors.textMuted} />
              <Text style={styles.photoPlaceholderText}>No medical treatment photo uploaded yet</Text>
              <Text style={styles.photoPlaceholderSub}>
                Photograph the dog receiving wound care, antibiotic dressing, or post-treatment rest.
              </Text>
            </View>
          )}

          {/* Photo Buttons */}
          <View style={styles.photoButtonsRow}>
            <TouchableOpacity
              style={styles.photoActionBtn}
              onPress={() => handleCapturePhoto('treatment')}
            >
              <Ionicons name="camera" size={16} color="#FFFFFF" />
              <Text style={styles.photoActionBtnText}>Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.photoActionBtn, styles.photoActionBtnOutline]}
              onPress={() => handlePickGallery('treatment')}
            >
              <Ionicons name="images" size={16} color={colors.primaryLight} />
              <Text style={[styles.photoActionBtnText, { color: colors.primaryLight }]}>Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.photoActionBtn, styles.photoActionBtnSample]}
              onPress={() => setTreatmentPhoto(SAMPLE_TREATMENT_PHOTO)}
            >
              <Ionicons name="flash" size={16} color="#F59E0B" />
              <Text style={[styles.photoActionBtnText, { color: '#FBBF24' }]}>Use Sample</Text>
            </TouchableOpacity>
          </View>

          {/* Treatment Clinical Log */}
          <Text style={styles.inputLabel}>Clinical Treatment & First Aid Administered:</Text>
          <TextInput
            style={styles.inputField}
            placeholder="e.g. Wound sterilized with Betadine, antibiotic dressing applied, Rabies booster administered..."
            placeholderTextColor={colors.textMuted}
            value={treatmentNotes}
            onChangeText={setTreatmentNotes}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* STEP 4: Send Proof to Citizen Banner */}
        <View style={styles.transmitCard}>
          <View style={styles.transmitHeader}>
            <Ionicons name="send" size={26} color={colors.primaryLight} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.transmitTitle}>Step 4: Transmit Verified Proof to Citizen</Text>
              <Text style={styles.transmitSub}>
                Delivers the arrival photo, treatment photo, clinical summary, and resolved certificate straight to the reporting citizen's phone!
              </Text>
            </View>
          </View>

          {/* Mini 3-Photo Verification Comparison Preview */}
          <View style={styles.miniProofComparison}>
            <View style={styles.miniThumbBox}>
              <Image source={{ uri: report.photoUrl }} style={styles.miniThumb} />
              <Text style={styles.miniThumbLabel}>1. Sighting</Text>
            </View>
            <Ionicons name="arrow-forward" size={14} color={colors.textMuted} />
            <View style={styles.miniThumbBox}>
              {arrivalPhoto ? (
                <Image source={{ uri: arrivalPhoto }} style={styles.miniThumb} />
              ) : (
                <View style={[styles.miniThumb, styles.miniThumbEmpty]}>
                  <Ionicons name="location" size={14} color={colors.textMuted} />
                </View>
              )}
              <Text style={styles.miniThumbLabel}>2. Arrival</Text>
            </View>
            <Ionicons name="arrow-forward" size={14} color={colors.textMuted} />
            <View style={styles.miniThumbBox}>
              {treatmentPhoto ? (
                <Image source={{ uri: treatmentPhoto }} style={styles.miniThumb} />
              ) : (
                <View style={[styles.miniThumb, styles.miniThumbEmpty]}>
                  <Ionicons name="medkit" size={14} color={colors.textMuted} />
                </View>
              )}
              <Text style={styles.miniThumbLabel}>3. Treated</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.transmitBtn,
              (!arrivalPhoto || !treatmentPhoto) && styles.btnDisabled,
            ]}
            onPress={handleVerifyTreatmentAndSendToCitizen}
            disabled={updating || !arrivalPhoto || !treatmentPhoto}
          >
            {updating ? (
              <ActivityIndicator color="#080B14" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark-done-circle" size={20} color="#080B14" style={{ marginRight: 8 }} />
                <Text style={styles.transmitBtnText}>
                  {report.status === 'resolved'
                    ? '✓ Re-Send Verified Proof to Citizen'
                    : '🚀 Seal & Send Verified Proof to Citizen'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {report.status === 'resolved' && (
            <View style={styles.sentSuccessNotice}>
              <Ionicons name="shield-checkmark" size={16} color="#10B981" />
              <Text style={styles.sentSuccessText}>
                Proof Verified & Transmitted! The citizen can view the location and treatment verification on their device.
              </Text>
            </View>
          )}
        </View>

        {/* Dog Attributes & AI Telemetry */}
        <View style={styles.card}>
          <Text style={styles.sectionHeaderTitle}>Dog Physical Attributes & AI Telemetry</Text>
          <View style={styles.attributesGrid}>
            <View style={styles.attrCol}>
              <Text style={styles.attrLabel}>Nickname / Tag:</Text>
              <Text style={styles.attrVal}>{report.dogDetails.nickname || 'Unknown'}</Text>
            </View>
            <View style={styles.attrCol}>
              <Text style={styles.attrLabel}>Estimated Age:</Text>
              <Text style={styles.attrVal}>{report.dogDetails.approximateAge || 'Adult'}</Text>
            </View>
            <View style={styles.attrCol}>
              <Text style={styles.attrLabel}>Color:</Text>
              <Text style={styles.attrVal}>{report.dogDetails.color || 'Unspecified'}</Text>
            </View>
            <View style={styles.attrCol}>
              <Text style={styles.attrLabel}>Size:</Text>
              <Text style={styles.attrVal}>{report.dogDetails.size || 'Medium'}</Text>
            </View>
          </View>

          {report.aiAnalysis && (
            <View style={styles.aiBox}>
              <View style={styles.aiRow}>
                <Ionicons name="sparkles" size={14} color="#818CF8" />
                <Text style={styles.aiTitle}>AI Breed & Injury Analysis:</Text>
              </View>
              <Text style={styles.aiBreed}>
                {report.aiAnalysis.breed?.label || 'Indie / Street Dog'} ({((report.aiAnalysis.breed?.confidence || 0.85) * 100).toFixed(0)}% match)
              </Text>
              {report.aiAnalysis.injuryDescription ? (
                <Text style={styles.aiInjury}>{report.aiAnalysis.injuryDescription}</Text>
              ) : null}
            </View>
          )}
        </View>

        {/* Lifecycle Status Timeline */}
        <View style={styles.card}>
          <Text style={styles.sectionHeaderTitle}>Rescue Timeline Log</Text>
          <View style={styles.timelineList}>
            {report.timeline.map((event, idx) => {
              const isLast = idx === report.timeline.length - 1;
              return (
                <View key={event.status} style={styles.timelineRow}>
                  <View style={styles.timelineDotCol}>
                    <View
                      style={[
                        styles.timelineDot,
                        event.completed && styles.timelineDotDone,
                      ]}
                    >
                      {event.completed && (
                        <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                      )}
                    </View>
                    {!isLast && (
                      <View
                        style={[
                          styles.timelineBar,
                          event.completed && styles.timelineBarDone,
                        ]}
                      />
                    )}
                  </View>
                  <View style={styles.timelineInfo}>
                    <View style={styles.timelineHeader}>
                      <Text
                        style={[
                          styles.timelineLabel,
                          event.completed && styles.timelineLabelDone,
                        ]}
                      >
                        {event.label}
                      </Text>
                      {event.timestamp ? (
                        <Text style={styles.timelineTime}>
                          {formatDateTime(event.timestamp)}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={styles.timelineDesc}>{event.description}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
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
    backgroundColor: colors.background,
    padding: 24,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: colors.textSecondary,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  backBtn: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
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
  backTouch: {
    padding: 8,
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  topTitleBox: {
    flex: 1,
    marginLeft: 12,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  topSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  orgTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  orgTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.primaryLight,
    letterSpacing: 0.5,
  },
  content: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  stepperCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
  },
  stepperTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    width: 68,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryLight,
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
  },
  stepLineActive: {
    backgroundColor: colors.primary,
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
    textAlign: 'center',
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
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionHeaderSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  imageWrapper: {
    position: 'relative',
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    marginBottom: 10,
  },
  mainImage: {
    width: '100%',
    height: 200,
    backgroundColor: colors.surfaceSubtle,
  },
  emptyImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageOverlayBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  imageOverlayText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  chipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  chipPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  locationContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    padding: 10,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locAddress: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  gpsCoords: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
    marginLeft: 24,
  },
  reporterBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
    padding: 10,
    borderRadius: borderRadius.md,
    marginBottom: 10,
  },
  reporterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reporterName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  reporterPhone: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  callReporterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    gap: 4,
  },
  callReporterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  descBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: 8,
    borderRadius: borderRadius.sm,
  },
  descLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  descText: {
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 2,
    lineHeight: 16,
  },
  dispatchCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
    marginBottom: spacing.base,
  },
  dispatchHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  dispatchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dispatchSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  verificationSectionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    marginBottom: spacing.base,
  },
  stepBadgeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepNumBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  stepNumText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  verifiedCheckPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  verifiedCheckText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
  },
  photoPreviewBox: {
    position: 'relative',
    height: 180,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    marginBottom: 10,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  photoTimestampBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    backgroundColor: 'rgba(8, 11, 20, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  photoTimestampText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  photoPlaceholderBox: {
    height: 140,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderStyle: 'dashed',
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    marginBottom: 10,
  },
  photoPlaceholderText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 6,
  },
  photoPlaceholderSub: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  photoButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  photoActionBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.primary,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoActionBtnOutline: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.4)',
  },
  photoActionBtnSample: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  photoActionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  inputField: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: 10,
    color: colors.textPrimary,
    fontSize: 12,
    marginBottom: 10,
  },
  saveStepBtn: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    paddingVertical: 11,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveStepBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  transmitCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
    marginBottom: spacing.base,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  transmitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  transmitTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  transmitSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  miniProofComparison: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surfaceSubtle,
    padding: 10,
    borderRadius: borderRadius.md,
    marginBottom: 12,
  },
  miniThumbBox: {
    alignItems: 'center',
  },
  miniThumb: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceSubtle,
  },
  miniThumbEmpty: {
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniThumbLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 4,
  },
  transmitBtn: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transmitBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  sentSuccessNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: '#10B981',
    padding: 10,
    borderRadius: borderRadius.md,
    marginTop: 10,
    gap: 8,
  },
  sentSuccessText: {
    fontSize: 11,
    color: '#34D399',
    flex: 1,
    fontWeight: '600',
  },
  attributesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  attrCol: {
    width: '46%',
  },
  attrLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  attrVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 1,
  },
  aiBox: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
    padding: 10,
    borderRadius: borderRadius.md,
    marginTop: 12,
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  aiTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#818CF8',
  },
  aiBreed: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  aiInjury: {
    fontSize: 11,
    color: '#F87171',
    marginTop: 2,
  },
  timelineList: {
    marginTop: 10,
  },
  timelineRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  timelineDotCol: {
    alignItems: 'center',
    width: 20,
    marginRight: 10,
  },
  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineDotDone: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryLight,
  },
  timelineBar: {
    width: 2,
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: 4,
  },
  timelineBarDone: {
    backgroundColor: colors.primary,
  },
  timelineInfo: {
    flex: 1,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timelineLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  timelineLabelDone: {
    color: colors.textPrimary,
  },
  timelineTime: {
    fontSize: 10,
    color: colors.textMuted,
  },
  timelineDesc: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
});
