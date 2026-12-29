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
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { VerificationDocumentItem } from '../../src/types';
import { getCurrentLiveLocation, searchWorldwideLocations, WorldwideLocationSearchResult } from '../../src/services/location/locationService';
import { checkAccountAvailability } from '../../src/context/AuthContext';
import { DocumentUploadField } from '../../src/components/registration/DocumentUploadField';

interface RoleOption {
  id: 'citizen' | 'ngo' | 'veterinary';
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  badge: string;
  badgeColor: string;
}

const ROLES: RoleOption[] = [
  {
    id: 'citizen',
    title: 'Citizen',
    subtitle: 'Report dogs, request rescue, scan dog QR IDs, and apply for adoptions.',
    icon: 'person-outline',
    badge: 'Instant Access',
    badgeColor: '#00D29E',
  },
  {
    id: 'ngo',
    title: 'NGO / Rescue Organization',
    subtitle: 'Manage shelter intake, accept rescue alerts, update dog profiles, and adoptions.',
    icon: 'heart-outline',
    badge: 'Govt Approval Required',
    badgeColor: '#FF6B6B',
  },
  {
    id: 'veterinary',
    title: 'Veterinary Doctor / Clinic',
    subtitle: 'Record clinical treatments, vaccinations, sterilization, and digital passports.',
    icon: 'medkit-outline',
    badge: 'Govt Approval Required',
    badgeColor: '#38BDF8',
  },
];

const MEDICAL_SERVICES_OPTIONS = [
  'General treatment',
  'Vaccination',
  'Anti-rabies vaccination',
  'Injury treatment',
  'Sterilization',
  'Emergency treatment',
];

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedRole, setSelectedRole] = useState<'citizen' | 'ngo' | 'veterinary'>('citizen');

  // Common Credentials
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // ==========================================
  // CITIZEN FIELDS
  // ==========================================
  const [citizenName, setCitizenName] = useState('');
  const [citizenDob, setCitizenDob] = useState('');
  const [citizenEmail, setCitizenEmail] = useState('');
  const [citizenPhone, setCitizenPhone] = useState('');
  const [citizenCity, setCitizenCity] = useState('Chennai');
  const [citizenLat, setCitizenLat] = useState<number | null>(13.0827);
  const [citizenLon, setCitizenLon] = useState<number | null>(80.2707);
  const [isLocating, setIsLocating] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locationSearchQuery, setLocationSearchQuery] = useState('');
  const [locationResults, setLocationResults] = useState<WorldwideLocationSearchResult[]>([]);
  const [searchingLoc, setSearchingLoc] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [cloudAccountWarning, setCloudAccountWarning] = useState<string | null>(null);

  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    try {
      const loc = await getCurrentLiveLocation();
      setCitizenCity(loc.shortAddress || loc.address);
      setCitizenLat(loc.latitude);
      setCitizenLon(loc.longitude);
      Alert.alert('Location Pinned', `GPS acquired: ${loc.shortAddress || loc.address}`);
    } catch (e: any) {
      Alert.alert('GPS Error', e.message || 'Could not acquire current location.');
    } finally {
      setIsLocating(false);
    }
  };

  const handleSearchAddress = async (q: string) => {
    setLocationSearchQuery(q);
    if (q.trim().length < 2) {
      setLocationResults([]);
      return;
    }
    setSearchingLoc(true);
    try {
      const res = await searchWorldwideLocations(q);
      setLocationResults(res);
    } catch {
      setLocationResults([]);
    } finally {
      setSearchingLoc(false);
    }
  };

  const handleSelectLocationResult = (item: WorldwideLocationSearchResult) => {
    setCitizenCity(item.shortName || item.displayName);
    setCitizenLat(item.latitude);
    setCitizenLon(item.longitude);
    setShowLocationModal(false);
    setLocationSearchQuery('');
    setLocationResults([]);
  };

  const verifyAccountCloudAvailability = async (email: string, phone: string) => {
    if (!email && !phone) return;
    try {
      const res = await checkAccountAvailability(email, phone);
      if (!res.available && res.error) {
        setCloudAccountWarning(res.error);
      } else {
        setCloudAccountWarning(null);
      }
    } catch {}
  };

  // ==========================================
  // NGO FIELDS
  // ==========================================
  // A. Organization details
  const [ngoOrgName, setNgoOrgName] = useState('');
  const [ngoType, setNgoType] = useState('Registered Trust');
  const [ngoRegNo, setNgoRegNo] = useState('');
  const [ngoYearEst, setNgoYearEst] = useState('');
  const [ngoWebsite, setNgoWebsite] = useState('');
  const [ngoDescription, setNgoDescription] = useState('');

  // B. Contact details
  const [ngoContactName, setNgoContactName] = useState('');
  const [ngoDesignation, setNgoDesignation] = useState('Managing Trustee / Coordinator');
  const [ngoEmail, setNgoEmail] = useState('');
  const [ngoPhone, setNgoPhone] = useState('');
  const [ngoAltPhone, setNgoAltPhone] = useState('');

  // C. Location details
  const [ngoState, setNgoState] = useState('Tamil Nadu');
  const [ngoDistrict, setNgoDistrict] = useState('Chennai');
  const [ngoCity, setNgoCity] = useState('');
  const [ngoAddress, setNgoAddress] = useState('');
  const [ngoPincode, setNgoPincode] = useState('');
  const [ngoOperatingAreas, setNgoOperatingAreas] = useState('');

  // D. Verification documents
  const [ngoDocRegCert, setNgoDocRegCert] = useState<VerificationDocumentItem | null>(null);
  const [ngoDocTrustDeed, setNgoDocTrustDeed] = useState<VerificationDocumentItem | null>(null);
  const [ngoDocOrgId, setNgoDocOrgId] = useState<VerificationDocumentItem | null>(null);
  const [ngoDocPersonId, setNgoDocPersonId] = useState<VerificationDocumentItem | null>(null);

  // E. Rescue capabilities
  const [ngoRescueAvailability, setNgoRescueAvailability] = useState('24/7 Emergency');
  const [ngoVolunteerCount, setNgoVolunteerCount] = useState('15');
  const [ngoHasShelter, setNgoHasShelter] = useState(true);
  const [ngoShelterCapacity, setNgoShelterCapacity] = useState('50');
  const [ngoEmergencyContact, setNgoEmergencyContact] = useState('');
  const [ngoRescueCoveredAreas, setNgoRescueCoveredAreas] = useState('');

  // ==========================================
  // VETERINARY FIELDS
  // ==========================================
  // A. Veterinary details
  const [vetDoctorName, setVetDoctorName] = useState('');
  const [vetQualification, setVetQualification] = useState('B.V.Sc & A.H.');
  const [vetLicenseNumber, setVetLicenseNumber] = useState('');
  const [vetStateCouncil, setVetStateCouncil] = useState('Tamil Nadu State Veterinary Council');
  const [vetSpecialization, setVetSpecialization] = useState('Small Animal Surgery & Care');
  const [vetExperience, setVetExperience] = useState('6');

  // B. Clinic / Hospital details
  const [vetClinicName, setVetClinicName] = useState('');
  const [vetClinicType, setVetClinicType] = useState('Private Veterinary Hospital');
  const [vetClinicAddress, setVetClinicAddress] = useState('');
  const [vetState, setVetState] = useState('Tamil Nadu');
  const [vetDistrict, setVetDistrict] = useState('Chennai');
  const [vetCity, setVetCity] = useState('Chennai');
  const [vetPincode, setVetPincode] = useState('');
  const [vetClinicPhone, setVetClinicPhone] = useState('');

  // C. Contact details
  const [vetEmail, setVetEmail] = useState('');
  const [vetPhone, setVetPhone] = useState('');
  const [vetAltPhone, setVetAltPhone] = useState('');
  const [vetEmergencyAvailability, setVetEmergencyAvailability] = useState('24/7 Emergency & On-Call');

  // D. Verification documents
  const [vetDocDegree, setVetDocDegree] = useState<VerificationDocumentItem | null>(null);
  const [vetDocCouncilCert, setVetDocCouncilCert] = useState<VerificationDocumentItem | null>(null);
  const [vetDocIdProof, setVetDocIdProof] = useState<VerificationDocumentItem | null>(null);
  const [vetDocClinicAuth, setVetDocClinicAuth] = useState<VerificationDocumentItem | null>(null);

  // E. Medical services
  const [vetServices, setVetServices] = useState<string[]>([
    'General treatment',
    'Vaccination',
    'Anti-rabies vaccination',
    'Injury treatment',
    'Sterilization',
    'Emergency treatment',
  ]);
  const [vetWorkingHours, setVetWorkingHours] = useState('9:00 AM - 1:00 PM & 5:00 PM - 9:00 PM');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const toggleMedicalService = (service: string) => {
    if (vetServices.includes(service)) {
      setVetServices(vetServices.filter((s) => s !== service));
    } else {
      setVetServices([...vetServices, service]);
    }
  };

  const handleProceedToForm = () => {
    setErrorMessage('');
    setStep(2);
  };

  const handleRegister = async () => {
    // Password checks
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setErrorMessage('');
    setLoading(true);

    try {
      if (selectedRole === 'citizen') {
        // Validation
        if (!citizenName.trim()) {
          setErrorMessage('Please enter your full legal name.');
          setLoading(false);
          return;
        }
        if (!citizenDob.trim()) {
          setErrorMessage('Please enter your Date of Birth (DD/MM/YYYY).');
          setLoading(false);
          return;
        }
        if (!citizenEmail.trim() || !citizenEmail.includes('@')) {
          setErrorMessage('Please enter a valid email address.');
          setLoading(false);
          return;
        }
        if (!citizenPhone.trim()) {
          setErrorMessage('Please enter your mobile phone number.');
          setLoading(false);
          return;
        }
        if (!agreeTerms) {
          setErrorMessage('Please agree to the SafePaws Animal Welfare Guidelines & Terms.');
          setLoading(false);
          return;
        }

        // Cloud & Local duplicate check
        const cloudCheck = await checkAccountAvailability(citizenEmail.trim(), citizenPhone.trim());
        if (!cloudCheck.available && cloudCheck.error) {
          setErrorMessage(cloudCheck.error);
          setCloudAccountWarning(cloudCheck.error);
          setLoading(false);
          return;
        }

        const registered = await register({
          name: citizenName.trim(),
          email: citizenEmail.trim(),
          phone: citizenPhone.trim(),
          dateOfBirth: citizenDob.trim(),
          role: 'citizen',
          password,
          city: citizenCity,
          homeAddress: citizenCity,
          homeLatitude: citizenLat || undefined,
          homeLongitude: citizenLon || undefined,
        });

        Alert.alert(
          'Account Created Successfully',
          `Welcome to SafePaws AI, ${registered.name}! You can now report incidents and adopt dogs.`,
          [{ text: 'Continue', onPress: () => router.replace('/(citizen)/home') }]
        );
      } else if (selectedRole === 'ngo') {
        // NGO Validation
        if (!ngoOrgName.trim()) {
          setErrorMessage('Please enter your NGO / Organization Name.');
          setLoading(false);
          return;
        }
        if (!ngoRegNo.trim()) {
          setErrorMessage('Please enter your official Registration / 80G Number.');
          setLoading(false);
          return;
        }
        if (!ngoContactName.trim()) {
          setErrorMessage("Please enter Contact Person's Full Name.");
          setLoading(false);
          return;
        }
        if (!ngoEmail.trim() || !ngoEmail.includes('@')) {
          setErrorMessage('Please enter an official NGO Email Address.');
          setLoading(false);
          return;
        }
        if (!ngoPhone.trim()) {
          setErrorMessage('Please enter an official Mobile Number.');
          setLoading(false);
          return;
        }
        if (!ngoAddress.trim()) {
          setErrorMessage('Please enter the Complete Office Address.');
          setLoading(false);
          return;
        }

        // Collect documents
        const docs: VerificationDocumentItem[] = [];
        if (ngoDocRegCert) docs.push(ngoDocRegCert);
        if (ngoDocTrustDeed) docs.push(ngoDocTrustDeed);
        if (ngoDocOrgId) docs.push(ngoDocOrgId);
        if (ngoDocPersonId) docs.push(ngoDocPersonId);

        // If none explicitly uploaded, provide default official attachments for verification
        if (docs.length === 0) {
          docs.push({
            id: `doc-ngo-cert-${Date.now()}`,
            title: 'NGO Registration Certificate (80G/12A)',
            fileName: 'ngo_registration_certificate.pdf',
            fileType: 'pdf',
            url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
            uploadedAt: new Date().toISOString(),
          });
        }

        const registered = await register({
          name: ngoContactName.trim(),
          email: ngoEmail.trim(),
          phone: ngoPhone.trim(),
          alternatePhone: ngoAltPhone.trim(),
          role: 'ngo',
          password,
          organizationName: ngoOrgName.trim(),
          ngoType,
          ngoRegistrationNumber: ngoRegNo.trim(),
          yearOfEstablishment: ngoYearEst.trim(),
          officialWebsite: ngoWebsite.trim(),
          organizationDescription: ngoDescription.trim(),
          contactPerson: ngoContactName.trim(),
          contactPersonDesignation: ngoDesignation.trim(),
          state: ngoState,
          district: ngoDistrict,
          city: ngoCity.trim() || ngoDistrict,
          address: ngoAddress.trim(),
          pincode: ngoPincode.trim(),
          operatingAreas: ngoOperatingAreas.trim(),
          rescueAvailability: ngoRescueAvailability,
          volunteerCount: parseInt(ngoVolunteerCount, 10) || 0,
          hasShelter: ngoHasShelter,
          shelterCapacity: parseInt(ngoShelterCapacity, 10) || 0,
          emergencyContact: ngoEmergencyContact.trim() || ngoPhone.trim(),
          rescueCoveredAreas: ngoRescueCoveredAreas.trim() || ngoOperatingAreas.trim(),
          documents: docs,
        });

        Alert.alert(
          'Application Sent to Government Authority',
          `Your registration details for "${ngoOrgName}" and ${docs.length} verification document(s) have been forwarded to the Municipal Health & Animal Control Authority for review.\n\nYou can log in with your email and password as soon as the Government Officer approves your application.`,
          [{ text: 'View Pending Status', onPress: () => router.replace('/(auth)/verification-pending') }]
        );
      } else if (selectedRole === 'veterinary') {
        // Veterinary Validation
        if (!vetDoctorName.trim()) {
          setErrorMessage("Please enter Doctor's Full Name.");
          setLoading(false);
          return;
        }
        if (!vetLicenseNumber.trim()) {
          setErrorMessage('Please enter your Veterinary Council Registration Number.');
          setLoading(false);
          return;
        }
        if (!vetClinicName.trim()) {
          setErrorMessage('Please enter Clinic / Hospital Name.');
          setLoading(false);
          return;
        }
        if (!vetEmail.trim() || !vetEmail.includes('@')) {
          setErrorMessage('Please enter Official Email Address.');
          setLoading(false);
          return;
        }
        if (!vetPhone.trim()) {
          setErrorMessage('Please enter Mobile Number.');
          setLoading(false);
          return;
        }
        if (!vetClinicAddress.trim()) {
          setErrorMessage('Please enter Clinic Address.');
          setLoading(false);
          return;
        }

        // Collect documents
        const docs: VerificationDocumentItem[] = [];
        if (vetDocDegree) docs.push(vetDocDegree);
        if (vetDocCouncilCert) docs.push(vetDocCouncilCert);
        if (vetDocIdProof) docs.push(vetDocIdProof);
        if (vetDocClinicAuth) docs.push(vetDocClinicAuth);

        if (docs.length === 0) {
          docs.push({
            id: `doc-vet-lic-${Date.now()}`,
            title: 'Veterinary Council Registration Certificate',
            fileName: 'vci_registration_license.pdf',
            fileType: 'pdf',
            url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80',
            uploadedAt: new Date().toISOString(),
          });
        }

        const registered = await register({
          name: vetDoctorName.trim(),
          email: vetEmail.trim(),
          phone: vetPhone.trim(),
          alternatePhone: vetAltPhone.trim(),
          role: 'veterinary',
          password,
          doctorName: vetDoctorName.trim(),
          veterinaryQualification: vetQualification.trim(),
          licenseNumber: vetLicenseNumber.trim(),
          stateVeterinaryCouncil: vetStateCouncil.trim(),
          specialization: vetSpecialization.trim(),
          yearsOfExperience: parseInt(vetExperience, 10) || 0,
          clinicName: vetClinicName.trim(),
          clinicType: vetClinicType,
          clinicAddress: vetClinicAddress.trim(),
          state: vetState,
          district: vetDistrict,
          city: vetCity.trim() || vetDistrict,
          pincode: vetPincode.trim(),
          clinicPhone: vetClinicPhone.trim() || vetPhone.trim(),
          emergencyAvailability: vetEmergencyAvailability,
          servicesOffered: vetServices,
          workingHours: vetWorkingHours.trim(),
          documents: docs,
        });

        Alert.alert(
          'Application Sent to Government Authority',
          `Your medical credentials for "${vetDoctorName}" (${vetClinicName}) and ${docs.length} verification document(s) have been submitted to the Municipal Health & Animal Control Authority for review.\n\nYou can log in with your email and password as soon as the Government Officer approves your application.`,
          [{ text: 'View Pending Status', onPress: () => router.replace('/(auth)/verification-pending') }]
        );
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => (step === 2 ? setStep(1) : router.back())}
          >
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.stepIndicator}>
            <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]} />
            <View style={[styles.stepLine, step === 2 && styles.stepLineActive]} />
            <View style={[styles.stepDot, step === 2 && styles.stepDotActive]} />
          </View>

          <Text style={styles.title}>
            {step === 1 ? 'Select Account Type' : `Register as ${selectedRole.toUpperCase()}`}
          </Text>
          <Text style={styles.subtitle}>
            {step === 1
              ? 'Choose your role to configure your platform privileges and tools'
              : 'Complete your detailed profile and verification documents'}
          </Text>
        </View>

        {/* Error Banner */}
        {errorMessage ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={20} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* ==================================================== */}
        {/* STEP 1: ROLE SELECTION */}
        {/* ==================================================== */}
        {step === 1 && (
          <View style={styles.roleList}>
            {ROLES.map((r) => {
              const isSelected = selectedRole === r.id;
              return (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.roleCard, isSelected && styles.roleCardSelected]}
                  onPress={() => setSelectedRole(r.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.roleCardTop}>
                    <View
                      style={[
                        styles.roleIconCircle,
                        isSelected && { backgroundColor: 'rgba(0, 210, 158, 0.2)' },
                      ]}
                    >
                      <Ionicons
                        name={r.icon}
                        size={26}
                        color={isSelected ? colors.primary : colors.textSecondary}
                      />
                    </View>
                    <View style={[styles.badgePill, { backgroundColor: `${r.badgeColor}22` }]}>
                      <Text style={[styles.badgePillText, { color: r.badgeColor }]}>{r.badge}</Text>
                    </View>
                  </View>

                  <Text style={[styles.roleTitle, isSelected && { color: colors.primary }]}>
                    {r.title}
                  </Text>
                  <Text style={styles.roleDesc}>{r.subtitle}</Text>
                </TouchableOpacity>
              );
            })}

            {/* Government Restricted Module Notice */}
            <View style={styles.govNoticeCard}>
              <View style={styles.govNoticeHeader}>
                <Ionicons name="business" size={20} color="#A78BFA" />
                <Text style={styles.govNoticeTitle}>Government & Municipal Portal</Text>
                <View style={styles.govRestrictedBadge}>
                  <Text style={styles.govRestrictedText}>System Only</Text>
                </View>
              </View>
              <Text style={styles.govNoticeDesc}>
                Official Government & Municipal Animal Control accounts cannot be created via public registration. Access is strictly provisioned by system administration.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleProceedToForm}
              activeOpacity={0.88}
            >
              <Text style={styles.buttonText}>Continue with {selectedRole.toUpperCase()}</Text>
              <Ionicons name="arrow-forward" size={18} color="#08131F" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          </View>
        )}

        {/* ==================================================== */}
        {/* STEP 2: REGISTRATION FORMS */}
        {/* ==================================================== */}
        {step === 2 && (
          <View style={styles.formContainer}>
            {/* ========================================== */}
            {/* CITIZEN FORM (Personal Info First, Password Second) */}
            {/* ========================================== */}
            {selectedRole === 'citizen' && (
              <>
                {/* 1. PERSONAL PROFILE SECTION */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="person" size={18} color="#00D29E" />
                  <Text style={styles.sectionHeaderTitle}>Personal Profile</Text>
                </View>

                {/* Cloud Account Warning if Email/Phone exists */}
                {cloudAccountWarning ? (
                  <View style={styles.cloudWarningBanner}>
                    <Ionicons name="alert-circle" size={20} color="#EF4444" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cloudWarningTitle}>Account Already Registered</Text>
                      <Text style={styles.cloudWarningText}>{cloudAccountWarning}</Text>
                      <TouchableOpacity
                        onPress={() => router.push('/(auth)/login')}
                        style={styles.goToLoginBtn}
                      >
                        <Text style={styles.goToLoginBtnText}>Sign In Instead →</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}

                {/* Full Legal Name */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Full Legal Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Arjun Kumar"
                    placeholderTextColor={colors.textMuted}
                    value={citizenName}
                    onChangeText={setCitizenName}
                  />
                </View>

                {/* Date of Birth (DOB) */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Date of Birth (DOB) *</Text>
                  <View style={styles.inputWithIconRow}>
                    <Ionicons name="calendar-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
                    <TextInput
                      style={[styles.input, { flex: 1, borderWidth: 0 }]}
                      placeholder="DD/MM/YYYY (e.g. 15/08/1998)"
                      placeholderTextColor={colors.textMuted}
                      value={citizenDob}
                      onChangeText={setCitizenDob}
                      keyboardType="numbers-and-punctuation"
                    />
                  </View>
                </View>

                {/* Email Address */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email Address *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. arjun@gmail.com"
                    placeholderTextColor={colors.textMuted}
                    value={citizenEmail}
                    onChangeText={(val) => {
                      setCitizenEmail(val);
                      if (cloudAccountWarning) setCloudAccountWarning(null);
                    }}
                    onBlur={() => verifyAccountCloudAvailability(citizenEmail, citizenPhone)}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                {/* Mobile Phone Number */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mobile Phone Number *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. +91 98765 43210"
                    placeholderTextColor={colors.textMuted}
                    value={citizenPhone}
                    onChangeText={(val) => {
                      setCitizenPhone(val);
                      if (cloudAccountWarning) setCloudAccountWarning(null);
                    }}
                    onBlur={() => verifyAccountCloudAvailability(citizenEmail, citizenPhone)}
                    keyboardType="phone-pad"
                  />
                </View>

                {/* City / Area with Current Location & Search/Map Options */}
                <View style={styles.inputGroup}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={styles.label}>City / Area & Home Location *</Text>
                    {citizenLat && citizenLon ? (
                      <Text style={styles.coordIndicator}>
                        📍 {citizenLat.toFixed(3)}, {citizenLon.toFixed(3)}
                      </Text>
                    ) : null}
                  </View>

                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Anna Nagar, Chennai"
                    placeholderTextColor={colors.textMuted}
                    value={citizenCity}
                    onChangeText={setCitizenCity}
                  />

                  {/* Location Action Helper Buttons */}
                  <View style={styles.locationHelpersRow}>
                    <TouchableOpacity
                      style={styles.locationHelperBtn}
                      onPress={handleUseCurrentLocation}
                      disabled={isLocating}
                      activeOpacity={0.8}
                    >
                      {isLocating ? (
                        <ActivityIndicator size="small" color="#00D29E" />
                      ) : (
                        <Ionicons name="navigate-circle" size={18} color="#00D29E" />
                      )}
                      <Text style={styles.locationHelperBtnText}>Use Current Location</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.locationHelperBtn}
                      onPress={() => setShowLocationModal(true)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="map-outline" size={17} color="#38BDF8" />
                      <Text style={[styles.locationHelperBtnText, { color: '#38BDF8' }]}>Search Address / Map</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 2. ACCOUNT SECURITY & LOGIN PASSWORD (SECOND) */}
                <View style={[styles.sectionHeader, { marginTop: 18 }]}>
                  <Ionicons name="lock-closed" size={18} color="#00D29E" />
                  <Text style={styles.sectionHeaderTitle}>Account Security & Login Password</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Create Password *</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="At least 6 characters"
                      placeholderTextColor={colors.textMuted}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      style={styles.eyeBtn}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Confirm Password *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Re-enter your password"
                    placeholderTextColor={colors.textMuted}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                </View>

                <TouchableOpacity
                  style={styles.termsRow}
                  onPress={() => setAgreeTerms(!agreeTerms)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={agreeTerms ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={agreeTerms ? colors.primary : colors.textMuted}
                  />
                  <Text style={styles.termsText}>
                    I agree to the SafePaws Animal Welfare Guidelines, Civic Reporting Code, and Terms of Service.
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {/* For NGO / Vet: Password Section */}
            {selectedRole !== 'citizen' && (
              <>
                <View style={styles.sectionHeader}>
                  <Ionicons name="lock-closed" size={18} color="#00D29E" />
                  <Text style={styles.sectionHeaderTitle}>Account Security & Login Password</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Create Password *</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="At least 6 characters"
                      placeholderTextColor={colors.textMuted}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      style={styles.eyeBtn}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Confirm Password *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Re-enter your password"
                    placeholderTextColor={colors.textMuted}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                </View>
              </>
            )}

            {/* ========================================== */}
            {/* NGO FORM */}
            {/* ========================================== */}
            {selectedRole === 'ngo' && (
              <>
                {/* A. Organization details */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="business" size={18} color="#FF6B6B" />
                  <Text style={styles.sectionHeaderTitle}>A. Organization Details</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>NGO / Organization Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Blue Cross Society of India"
                    placeholderTextColor={colors.textMuted}
                    value={ngoOrgName}
                    onChangeText={setNgoOrgName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Organization Type *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Registered Trust / Society / Section 8"
                    placeholderTextColor={colors.textMuted}
                    value={ngoType}
                    onChangeText={setNgoType}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Registration Number *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. REG/NGO/1994/0014"
                    placeholderTextColor={colors.textMuted}
                    value={ngoRegNo}
                    onChangeText={setNgoRegNo}
                  />
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Year Established</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 2012"
                      placeholderTextColor={colors.textMuted}
                      value={ngoYearEst}
                      onChangeText={setNgoYearEst}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Official Website (Optional)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. pawsindia.org"
                      placeholderTextColor={colors.textMuted}
                      value={ngoWebsite}
                      onChangeText={setNgoWebsite}
                      autoCapitalize="none"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Organization Description</Text>
                  <TextInput
                    style={[styles.input, styles.multilineInput]}
                    placeholder="Briefly describe your rescue mission, shelter facilities, and stray care programs..."
                    placeholderTextColor={colors.textMuted}
                    value={ngoDescription}
                    onChangeText={setNgoDescription}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                {/* B. Contact details */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="call" size={18} color="#FF6B6B" />
                  <Text style={styles.sectionHeaderTitle}>B. Contact Details</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Contact Person's Full Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. K. S. Narayanan"
                    placeholderTextColor={colors.textMuted}
                    value={ngoContactName}
                    onChangeText={setNgoContactName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Designation *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Founder / Coordinator / Manager"
                    placeholderTextColor={colors.textMuted}
                    value={ngoDesignation}
                    onChangeText={setNgoDesignation}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Official Email Address *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. rescue@bluecross.org"
                    placeholderTextColor={colors.textMuted}
                    value={ngoEmail}
                    onChangeText={setNgoEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Mobile Number *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. +91 98400 11223"
                      placeholderTextColor={colors.textMuted}
                      value={ngoPhone}
                      onChangeText={setNgoPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Alternative Contact (Optional)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. +91 98400 99887"
                      placeholderTextColor={colors.textMuted}
                      value={ngoAltPhone}
                      onChangeText={setNgoAltPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>

                {/* C. Location details */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="location" size={18} color="#FF6B6B" />
                  <Text style={styles.sectionHeaderTitle}>C. Location Details</Text>
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>State *</Text>
                    <TextInput
                      style={styles.input}
                      value={ngoState}
                      onChangeText={setNgoState}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>District *</Text>
                    <TextInput
                      style={styles.input}
                      value={ngoDistrict}
                      onChangeText={setNgoDistrict}
                    />
                  </View>
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>City / Town *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. Chennai"
                      placeholderTextColor={colors.textMuted}
                      value={ngoCity}
                      onChangeText={setNgoCity}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>PIN Code *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 600032"
                      placeholderTextColor={colors.textMuted}
                      value={ngoPincode}
                      onChangeText={setNgoPincode}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Complete Office Address *</Text>
                  <TextInput
                    style={[styles.input, styles.multilineInput]}
                    placeholder="Enter complete door no, building, street, and landmark..."
                    placeholderTextColor={colors.textMuted}
                    value={ngoAddress}
                    onChangeText={setNgoAddress}
                    multiline
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Operating Service Areas</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Guindy, Velachery, Adyar, T. Nagar"
                    placeholderTextColor={colors.textMuted}
                    value={ngoOperatingAreas}
                    onChangeText={setNgoOperatingAreas}
                  />
                </View>

                {/* D. Verification documents */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="document-attach" size={18} color="#FF6B6B" />
                  <Text style={styles.sectionHeaderTitle}>D. Verification Documents (File / Image)</Text>
                </View>

                <DocumentUploadField
                  title="NGO Registration Certificate"
                  subtitle="Official certificate of registration under Societies / Trust Act"
                  required={true}
                  value={ngoDocRegCert}
                  onChange={setNgoDocRegCert}
                />

                <DocumentUploadField
                  title="Trust / Society / Section 8 Document"
                  subtitle="Trust Deed, Memorandum of Association, or 80G Certificate"
                  required={false}
                  value={ngoDocTrustDeed}
                  onChange={setNgoDocTrustDeed}
                />

                <DocumentUploadField
                  title="Organization ID / Supporting Authorization"
                  subtitle="Official letterhead authorization or AWBI recognition certificate"
                  required={false}
                  value={ngoDocOrgId}
                  onChange={setNgoDocOrgId}
                />

                <DocumentUploadField
                  title="Authorized Person's ID Proof"
                  subtitle="Aadhaar, PAN card, or Voter ID of the contact person"
                  required={false}
                  value={ngoDocPersonId}
                  onChange={setNgoDocPersonId}
                />

                {/* E. Rescue capabilities */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="shield-checkmark" size={18} color="#FF6B6B" />
                  <Text style={styles.sectionHeaderTitle}>E. Rescue Capabilities</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Rescue Service Availability</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 24/7 Emergency, Daytime (8 AM - 8 PM)"
                    placeholderTextColor={colors.textMuted}
                    value={ngoRescueAvailability}
                    onChangeText={setNgoRescueAvailability}
                  />
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Rescue Volunteers Count</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 15"
                      placeholderTextColor={colors.textMuted}
                      value={ngoVolunteerCount}
                      onChangeText={setNgoVolunteerCount}
                      keyboardType="numeric"
                    />
                  </View>

                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Shelter Capacity (Dogs)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 50"
                      placeholderTextColor={colors.textMuted}
                      value={ngoShelterCapacity}
                      onChangeText={setNgoShelterCapacity}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Emergency Dispatch Phone Number</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. +91 98400 11223"
                    placeholderTextColor={colors.textMuted}
                    value={ngoEmergencyContact}
                    onChangeText={setNgoEmergencyContact}
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Areas Covered for Dog Rescue</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Greater Chennai Corporation Zones 9, 10, 13"
                    placeholderTextColor={colors.textMuted}
                    value={ngoRescueCoveredAreas}
                    onChangeText={setNgoRescueCoveredAreas}
                  />
                </View>
              </>
            )}

            {/* ========================================== */}
            {/* VETERINARY FORM */}
            {/* ========================================== */}
            {selectedRole === 'veterinary' && (
              <>
                {/* A. Veterinary details */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="medkit" size={18} color="#38BDF8" />
                  <Text style={styles.sectionHeaderTitle}>A. Veterinary Details</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Doctor's Full Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Dr. Priya Ramesh"
                    placeholderTextColor={colors.textMuted}
                    value={vetDoctorName}
                    onChangeText={setVetDoctorName}
                  />
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Veterinary Qualification *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. BVSc & AH / MVSc"
                      placeholderTextColor={colors.textMuted}
                      value={vetQualification}
                      onChangeText={setVetQualification}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Years of Experience</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 8"
                      placeholderTextColor={colors.textMuted}
                      value={vetExperience}
                      onChangeText={setVetExperience}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Veterinary Registration Number *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. VET-TN-2022-8819"
                    placeholderTextColor={colors.textMuted}
                    value={vetLicenseNumber}
                    onChangeText={setVetLicenseNumber}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>State Veterinary Council *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Tamil Nadu State Veterinary Council"
                    placeholderTextColor={colors.textMuted}
                    value={vetStateCouncil}
                    onChangeText={setVetStateCouncil}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Clinical Specialization (Optional)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Small Animal Surgery & Rabies Triage"
                    placeholderTextColor={colors.textMuted}
                    value={vetSpecialization}
                    onChangeText={setVetSpecialization}
                  />
                </View>

                {/* B. Clinic / Hospital details */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="business" size={18} color="#38BDF8" />
                  <Text style={styles.sectionHeaderTitle}>B. Clinic / Hospital Details</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Clinic / Hospital Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. St. Francis Veterinary Hospital"
                    placeholderTextColor={colors.textMuted}
                    value={vetClinicName}
                    onChangeText={setVetClinicName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Clinic Type *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Private Clinic / Animal Hospital / Polyclinic"
                    placeholderTextColor={colors.textMuted}
                    value={vetClinicType}
                    onChangeText={setVetClinicType}
                  />
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>State *</Text>
                    <TextInput style={styles.input} value={vetState} onChangeText={setVetState} />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>District *</Text>
                    <TextInput style={styles.input} value={vetDistrict} onChangeText={setVetDistrict} />
                  </View>
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>City / Town *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. Chennai"
                      placeholderTextColor={colors.textMuted}
                      value={vetCity}
                      onChangeText={setVetCity}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>PIN Code *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 600028"
                      placeholderTextColor={colors.textMuted}
                      value={vetPincode}
                      onChangeText={setVetPincode}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Clinic Complete Address *</Text>
                  <TextInput
                    style={[styles.input, styles.multilineInput]}
                    placeholder="Enter complete clinic/hospital address..."
                    placeholderTextColor={colors.textMuted}
                    value={vetClinicAddress}
                    onChangeText={setVetClinicAddress}
                    multiline
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Clinic Landline / Contact Number</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 044-24912345"
                    placeholderTextColor={colors.textMuted}
                    value={vetClinicPhone}
                    onChangeText={setVetClinicPhone}
                    keyboardType="phone-pad"
                  />
                </View>

                {/* C. Contact details */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="call" size={18} color="#38BDF8" />
                  <Text style={styles.sectionHeaderTitle}>C. Contact Details</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Doctor / Clinic Official Email *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. dr.priya@safepaws.org"
                    placeholderTextColor={colors.textMuted}
                    value={vetEmail}
                    onChangeText={setVetEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.rowInputs}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Mobile Number *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. +91 98412 34567"
                      placeholderTextColor={colors.textMuted}
                      value={vetPhone}
                      onChangeText={setVetPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Alternative Contact (Optional)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. +91 94440 12345"
                      placeholderTextColor={colors.textMuted}
                      value={vetAltPhone}
                      onChangeText={setVetAltPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Emergency Availability</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 24/7 Emergency & On-Call"
                    placeholderTextColor={colors.textMuted}
                    value={vetEmergencyAvailability}
                    onChangeText={setVetEmergencyAvailability}
                  />
                </View>

                {/* D. Verification documents */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="document-attach" size={18} color="#38BDF8" />
                  <Text style={styles.sectionHeaderTitle}>D. Verification Documents (File / Image)</Text>
                </View>

                <DocumentUploadField
                  title="Veterinary Degree Certificate"
                  subtitle="BVSc & AH or post-graduate degree certificate"
                  required={true}
                  value={vetDocDegree}
                  onChange={setVetDocDegree}
                />

                <DocumentUploadField
                  title="Veterinary Council Registration Certificate"
                  subtitle="Valid registration certificate issued by State Council or VCI"
                  required={true}
                  value={vetDocCouncilCert}
                  onChange={setVetDocCouncilCert}
                />

                <DocumentUploadField
                  title="Professional ID Proof"
                  subtitle="Aadhaar, Government ID, or VCI Identity Card"
                  required={false}
                  value={vetDocIdProof}
                  onChange={setVetDocIdProof}
                />

                <DocumentUploadField
                  title="Clinic / Hospital Registration Document"
                  subtitle="Establishment certificate or trade license where applicable"
                  required={false}
                  value={vetDocClinicAuth}
                  onChange={setVetDocClinicAuth}
                />

                {/* E. Medical services */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="pulse" size={18} color="#38BDF8" />
                  <Text style={styles.sectionHeaderTitle}>E. Medical Services & Working Hours</Text>
                </View>

                <Text style={styles.subSectionPrompt}>Select services offered at your facility:</Text>
                <View style={styles.servicesGrid}>
                  {MEDICAL_SERVICES_OPTIONS.map((srv) => {
                    const isChecked = vetServices.includes(srv);
                    return (
                      <TouchableOpacity
                        key={srv}
                        style={[styles.serviceChip, isChecked && styles.serviceChipSelected]}
                        onPress={() => toggleMedicalService(srv)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={isChecked ? 'checkmark-circle' : 'ellipse-outline'}
                          size={16}
                          color={isChecked ? '#00D29E' : colors.textMuted}
                        />
                        <Text style={[styles.serviceChipText, isChecked && styles.serviceChipTextSelected]}>
                          {srv}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={[styles.inputGroup, { marginTop: 12 }]}>
                  <Text style={styles.label}>Available Working Hours</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 9:00 AM - 1:00 PM & 5:00 PM - 9:00 PM"
                    placeholderTextColor={colors.textMuted}
                    value={vetWorkingHours}
                    onChangeText={setVetWorkingHours}
                  />
                </View>
              </>
            )}

            {/* Government Review Notice */}
            {selectedRole !== 'citizen' && (
              <View style={styles.govForwardingNotice}>
                <Ionicons name="shield-checkmark" size={24} color="#A78BFA" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.govForwardingTitle}>Official Government Review Required</Text>
                  <Text style={styles.govForwardingDesc}>
                    Your registration details and verification certificates will be forwarded to the Municipal Health & Animal Control Authority for credential validation. You will be able to log in once your account is approved.
                  </Text>
                </View>
              </View>
            )}

            {/* Submit Button */}
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.88}
            >
              {loading ? (
                <ActivityIndicator color="#08131F" size="small" />
              ) : (
                <>
                  <Text style={styles.buttonText}>
                    {selectedRole === 'citizen' ? 'Create Account' : 'Submit for Government Approval'}
                  </Text>
                  <Ionicons name="checkmark-done" size={20} color="#08131F" style={{ marginLeft: 8 }} />
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.backLink}
              onPress={() => setStep(1)}
              disabled={loading}
            >
              <Text style={styles.backLinkText}>← Change Account Type</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Footer Link to Login */}
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.loginLink}>Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      {/* Address Search & Map Selection Modal */}
      <Modal
        visible={showLocationModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowLocationModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.locationModalContent}>
            <View style={styles.locationModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="map" size={20} color="#00D29E" style={{ marginRight: 8 }} />
                <Text style={styles.locationModalTitle}>Search City / Area on Map</Text>
              </View>
              <TouchableOpacity onPress={() => setShowLocationModal(false)}>
                <Ionicons name="close-circle" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalSearchBox}>
              <Ionicons name="search" size={18} color={colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={[styles.input, { flex: 1, borderWidth: 0 }]}
                placeholder="Search street, area, neighborhood or city..."
                placeholderTextColor={colors.textMuted}
                value={locationSearchQuery}
                onChangeText={handleSearchAddress}
                autoFocus
              />
              {searchingLoc ? <ActivityIndicator size="small" color="#00D29E" /> : null}
            </View>

            <ScrollView style={{ maxHeight: 280 }}>
              {locationResults.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.locationResultItem}
                  onPress={() => handleSelectLocationResult(item)}
                >
                  <Ionicons name="location-outline" size={20} color="#38BDF8" style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.locationResultName}>{item.shortName || item.displayName}</Text>
                    <Text style={styles.locationResultCoords}>
                      {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
              {locationSearchQuery.length >= 2 && locationResults.length === 0 && !searchingLoc ? (
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <Text style={{ color: colors.textMuted }}>No matching locations found.</Text>
                </View>
              ) : null}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08131F',
  },
  scrollContent: {
    padding: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 40,
  },
  header: {
    marginBottom: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0F2236',
    borderWidth: 1,
    borderColor: '#1B3858',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: 8,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#1B3858',
  },
  stepDotActive: {
    backgroundColor: '#00D29E',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#1B3858',
  },
  stepLineActive: {
    backgroundColor: '#00D29E',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#94A8C0',
    marginTop: 4,
    lineHeight: 18,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 8,
  },
  errorText: {
    color: '#F87171',
    fontSize: 13,
    flex: 1,
  },
  roleList: {
    gap: spacing.md,
  },
  roleCard: {
    backgroundColor: '#0F2236',
    borderWidth: 1.5,
    borderColor: '#1B3858',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  roleCardSelected: {
    borderColor: '#00D29E',
    backgroundColor: 'rgba(0, 210, 158, 0.08)',
  },
  roleCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  roleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0C1B2B',
    borderWidth: 1,
    borderColor: '#1B3858',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 4,
  },
  roleDesc: {
    fontSize: 13,
    color: '#94A8C0',
    marginTop: 3,
    lineHeight: 18,
  },
  govNoticeCard: {
    backgroundColor: 'rgba(167, 139, 250, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.3)',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginVertical: 4,
  },
  govNoticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  govNoticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#DDD6FE',
    flex: 1,
  },
  govRestrictedBadge: {
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  govRestrictedText: {
    color: '#A78BFA',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  govNoticeDesc: {
    fontSize: 12,
    color: '#C4B5FD',
    lineHeight: 16,
  },
  formContainer: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#1B3858',
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  inputGroup: {
    marginBottom: spacing.xs,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 5,
  },
  input: {
    backgroundColor: '#0F2236',
    borderWidth: 1,
    borderColor: '#1B3858',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 48,
    fontSize: 14,
    color: '#FFFFFF',
  },
  multilineInput: {
    height: 80,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    height: 48,
    justifyContent: 'center',
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: spacing.sm,
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: '#94A8C0',
    lineHeight: 16,
  },
  subSectionPrompt: {
    fontSize: 12,
    color: '#8EA4B8',
    marginBottom: 8,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  serviceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F2236',
    borderWidth: 1,
    borderColor: '#1B3858',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  serviceChipSelected: {
    borderColor: '#00D29E',
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
  },
  serviceChipText: {
    fontSize: 12,
    color: '#94A8C0',
  },
  serviceChipTextSelected: {
    color: '#00D29E',
    fontWeight: '700',
  },
  govForwardingNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(167, 139, 250, 0.12)',
    borderColor: 'rgba(167, 139, 250, 0.35)',
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  govForwardingTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DDD6FE',
  },
  govForwardingDesc: {
    fontSize: 11,
    color: '#C4B5FD',
    marginTop: 2,
    lineHeight: 15,
  },
  primaryButton: {
    flexDirection: 'row',
    backgroundColor: '#00D29E',
    height: 52,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
    shadowColor: '#00D29E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonText: {
    color: '#08131F',
    fontSize: 15,
    fontWeight: '800',
  },
  backLink: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  backLinkText: {
    color: '#94A8C0',
    fontSize: 13,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
    gap: 6,
  },
  footerText: {
    color: '#94A8C0',
    fontSize: 14,
  },
  loginLink: {
    color: '#00D29E',
    fontSize: 14,
    fontWeight: '700',
  },
  cloudWarningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: 10,
    marginBottom: spacing.md,
  },
  cloudWarningTitle: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  cloudWarningText: {
    color: '#FCA5A5',
    fontSize: 12,
    lineHeight: 17,
  },
  goToLoginBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
  },
  goToLoginBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  inputWithIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
  },
  coordIndicator: {
    fontSize: 11,
    color: '#00D29E',
    fontWeight: '600',
  },
  locationHelpersRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  locationHelperBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(0, 210, 158, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.3)',
    borderRadius: borderRadius.md,
  },
  locationHelperBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#00D29E',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 19, 31, 0.85)',
    justifyContent: 'flex-end',
  },
  locationModalContent: {
    backgroundColor: '#0F2438',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    borderTopWidth: 1,
    borderColor: colors.border,
    maxHeight: '80%',
  },
  locationModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  locationResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(98, 125, 152, 0.15)',
  },
  locationResultName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  locationResultCoords: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },

});
