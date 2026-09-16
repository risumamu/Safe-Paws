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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { UserRole } from '../../src/types';

interface RoleOption {
  id: UserRole;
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
    badgeColor: '#0284C7',
  },
  {
    id: 'ngo',
    title: 'NGO / Rescue Organization',
    subtitle: 'Manage shelter intake, accept rescue alerts, update dog profiles, and adoptions.',
    icon: 'heart-outline',
    badge: 'Verification Required',
    badgeColor: '#D97706',
  },
  {
    id: 'veterinary',
    title: 'Veterinary Doctor / Clinic',
    subtitle: 'Record clinical treatments, vaccinations, sterilization, and digital passports.',
    icon: 'medkit-outline',
    badge: 'License Verification',
    badgeColor: '#D97706',
  },
  {
    id: 'government',
    title: 'Government / Municipal Officer',
    subtitle: 'Oversee regional dog telemetry, bite hotspots, ABC drives, and verify NGOs.',
    icon: 'business-outline',
    badge: 'Official Authorization',
    badgeColor: '#7C3AED',
  },
];

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedRole, setSelectedRole] = useState<UserRole>('citizen');

  // Common Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Citizen Specific
  const [city, setCity] = useState('Chennai');

  // NGO Specific
  const [orgName, setOrgName] = useState('');
  const [ngoRegNo, setNgoRegNo] = useState('');
  const [ngoType, setNgoType] = useState('Rescue & Shelter');
  const [contactPerson, setContactPerson] = useState('');
  const [ngoAddress, setNgoAddress] = useState('');
  const [ngoDistrict, setNgoDistrict] = useState('Chennai');
  const [ngoState, setNgoState] = useState('Tamil Nadu');
  const [certificateUploaded, setCertificateUploaded] = useState(true);

  // Veterinary Specific
  const [clinicName, setClinicName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [vetQualification, setVetQualification] = useState('B.V.Sc & A.H.');
  const [vetDistrict, setVetDistrict] = useState('Chennai');
  const [licenseUploaded, setLicenseUploaded] = useState(true);

  // Government Specific
  const [department, setDepartment] = useState('Municipal Public Health Department');
  const [designation, setDesignation] = useState('Zonal Animal Control Officer');
  const [employeeId, setEmployeeId] = useState('');
  const [govDistrict, setGovDistrict] = useState('Chennai');
  const [authDocUploaded, setAuthDocUploaded] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleProceedToForm = () => {
    setStep(2);
  };

  const handleRegister = async () => {
    // Basic validation
    if (!name.trim()) {
      setErrorMessage('Please enter the full legal name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid official email address.');
      return;
    }
    if (!phone.trim()) {
      setErrorMessage('Please enter a mobile phone number.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    // Role-specific validation
    if (selectedRole === 'ngo') {
      if (!orgName.trim()) {
        setErrorMessage('Please enter your NGO or Trust name.');
        return;
      }
      if (!ngoRegNo.trim()) {
        setErrorMessage('Please provide your official NGO Registration / 80G Number.');
        return;
      }
    } else if (selectedRole === 'veterinary') {
      if (!clinicName.trim()) {
        setErrorMessage('Please enter your Veterinary Hospital / Clinic Name.');
        return;
      }
      if (!licenseNumber.trim()) {
        setErrorMessage('Please provide your Veterinary Council License Number.');
        return;
      }
    } else if (selectedRole === 'government') {
      if (!employeeId.trim()) {
        setErrorMessage('Please enter your Official Employee / Government ID number.');
        return;
      }
    } else if (selectedRole === 'citizen') {
      if (!agreeTerms) {
        setErrorMessage('You must agree to the Terms of Service & Animal Welfare Guidelines.');
        return;
      }
    }

    setErrorMessage('');
    setLoading(true);

    try {
      const registeredUser = await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role: selectedRole,
        password,
        city: selectedRole === 'citizen' ? city : undefined,
        organizationName: selectedRole === 'ngo' ? orgName : undefined,
        ngoRegistrationNumber: selectedRole === 'ngo' ? ngoRegNo : undefined,
        ngoType: selectedRole === 'ngo' ? ngoType : undefined,
        contactPerson: selectedRole === 'ngo' ? contactPerson || name : undefined,
        district:
          selectedRole === 'ngo'
            ? ngoDistrict
            : selectedRole === 'veterinary'
            ? vetDistrict
            : selectedRole === 'government'
            ? govDistrict
            : city,
        state: 'Tamil Nadu',
        certificateUrl:
          selectedRole === 'ngo'
            ? 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=400&q=80'
            : undefined,
        doctorName: selectedRole === 'veterinary' ? name : undefined,
        clinicName: selectedRole === 'veterinary' ? clinicName : undefined,
        licenseNumber: selectedRole === 'veterinary' ? licenseNumber : undefined,
        veterinaryQualification: selectedRole === 'veterinary' ? vetQualification : undefined,
        licenseDocUrl:
          selectedRole === 'veterinary'
            ? 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80'
            : undefined,
        department: selectedRole === 'government' ? department : undefined,
        designation: selectedRole === 'government' ? designation : undefined,
        employeeId: selectedRole === 'government' ? employeeId : undefined,
        authorizationDocUrl:
          selectedRole === 'government'
            ? 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?auto=format&fit=crop&w=400&q=80'
            : undefined,
      });

      if (registeredUser.verificationStatus === 'pending') {
        Alert.alert(
          'Application Submitted',
          'Your registration has been received and queued for administrative credential verification.'
        );
        router.replace('/(auth)/verification-pending');
      } else {
        Alert.alert('Account Created', 'Welcome to SafePaws AI!');
        router.replace('/(citizen)/home');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed. Please try again.');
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
            onPress={() => {
              if (step === 2) setStep(1);
              else router.back();
            }}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.stepBadge}>
            <Text style={styles.stepBadgeText}>STEP {step} OF 2</Text>
          </View>

          <Text style={styles.title}>
            {step === 1 ? 'Select Account Type' : `Register as ${selectedRole.toUpperCase()}`}
          </Text>
          <Text style={styles.subtitle}>
            {step === 1
              ? 'Choose your role to configure your platform privileges and tools'
              : 'Provide your verified details and official registration information'}
          </Text>
        </View>

        {/* Error Banner */}
        {errorMessage ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={20} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* STEP 1: ROLE SELECTION */}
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
                        isSelected && { backgroundColor: colors.primaryMuted },
                      ]}
                    >
                      <Ionicons
                        name={r.icon}
                        size={26}
                        color={isSelected ? colors.primary : colors.textSecondary}
                      />
                    </View>
                    <View style={[styles.badgePill, { backgroundColor: `${r.badgeColor}18` }]}>
                      <Text style={[styles.badgePillText, { color: r.badgeColor }]}>{r.badge}</Text>
                    </View>
                  </View>

                  <Text style={[styles.roleTitle, isSelected && { color: colors.primaryDark }]}>
                    {r.title}
                  </Text>
                  <Text style={styles.roleDesc}>{r.subtitle}</Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleProceedToForm}
              activeOpacity={0.88}
            >
              <Text style={styles.buttonText}>Continue with {selectedRole.toUpperCase()}</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 2: ROLE-SPECIFIC FORM */}
        {step === 2 && (
          <View style={styles.formContainer}>
            {/* Common Legal / Org Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {selectedRole === 'ngo'
                  ? 'Authorized Contact Person'
                  : selectedRole === 'veterinary'
                  ? 'Doctor Full Name'
                  : selectedRole === 'government'
                  ? 'Officer Legal Name'
                  : 'Full Name'}
              </Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Dr. Priya Ramesh"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Official Email Address</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. priya@veterinary.org"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Phone */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contact Phone Number</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. +91 98412 34567"
                placeholderTextColor={colors.textMuted}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>

            {/* NGO Fields */}
            {selectedRole === 'ngo' && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>NGO / Trust Registered Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Blue Cross Animal Shelter"
                    placeholderTextColor={colors.textMuted}
                    value={orgName}
                    onChangeText={setOrgName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Registration / 80G License Number</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. REG/NGO/2024/9912A"
                    placeholderTextColor={colors.textMuted}
                    value={ngoRegNo}
                    onChangeText={setNgoRegNo}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>NGO Organization Type</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Rescue & Shelter / ABC Sterilization"
                    placeholderTextColor={colors.textMuted}
                    value={ngoType}
                    onChangeText={setNgoType}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>District & State</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Chennai, Tamil Nadu"
                    placeholderTextColor={colors.textMuted}
                    value={ngoDistrict}
                    onChangeText={setNgoDistrict}
                  />
                </View>

                {/* Upload Certificate Widget */}
                <View style={styles.docUploadBox}>
                  <Ionicons name="document-attach" size={22} color={colors.primary} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.docUploadTitle}>NGO Registration Certificate</Text>
                    <Text style={styles.docUploadSub}>certificate_80g_scanned.pdf (Attached)</Text>
                  </View>
                  <Ionicons name="checkmark-circle" size={20} color={colors.status.green} />
                </View>
              </>
            )}

            {/* Veterinary Fields */}
            {selectedRole === 'veterinary' && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Veterinary Hospital / Clinic Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. St. Francis Veterinary Clinic"
                    placeholderTextColor={colors.textMuted}
                    value={clinicName}
                    onChangeText={setClinicName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>State Veterinary Council License Number</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. VET-TN-2022-8819"
                    placeholderTextColor={colors.textMuted}
                    value={licenseNumber}
                    onChangeText={setLicenseNumber}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Medical Qualification</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. B.V.Sc & A.H. / M.V.Sc Surgery"
                    placeholderTextColor={colors.textMuted}
                    value={vetQualification}
                    onChangeText={setVetQualification}
                  />
                </View>

                {/* Upload License Widget */}
                <View style={styles.docUploadBox}>
                  <Ionicons name="ribbon-outline" size={22} color={colors.primary} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.docUploadTitle}>State Veterinary License</Text>
                    <Text style={styles.docUploadSub}>state_council_license.pdf (Attached)</Text>
                  </View>
                  <Ionicons name="checkmark-circle" size={20} color={colors.status.green} />
                </View>
              </>
            )}

            {/* Government Fields */}
            {selectedRole === 'government' && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Government Department / Agency</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Municipal Health Directorate"
                    placeholderTextColor={colors.textMuted}
                    value={department}
                    onChangeText={setDepartment}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Officer Official Designation</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Senior Zonal Health Officer"
                    placeholderTextColor={colors.textMuted}
                    value={designation}
                    onChangeText={setDesignation}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Official Employee / Government ID</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. GOV-MHC-7734"
                    placeholderTextColor={colors.textMuted}
                    value={employeeId}
                    onChangeText={setEmployeeId}
                  />
                </View>

                {/* Upload Authorization Letter */}
                <View style={styles.docUploadBox}>
                  <Ionicons name="business-outline" size={22} color={colors.primary} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.docUploadTitle}>Department Authorization Letter</Text>
                    <Text style={styles.docUploadSub}>official_deputation_order.pdf (Attached)</Text>
                  </View>
                  <Ionicons name="checkmark-circle" size={20} color={colors.status.green} />
                </View>
              </>
            )}

            {/* Citizen Fields */}
            {selectedRole === 'citizen' && (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Residential City / Area</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Chennai, Adyar"
                  placeholderTextColor={colors.textMuted}
                  value={city}
                  onChangeText={setCity}
                />
              </View>
            )}

            {/* Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password (minimum 6 characters)</Text>
              <TextInput
                style={styles.input}
                placeholder="Create secure password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
            </View>

            {/* Confirm Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Repeat password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
            </View>

            {/* Citizen Terms Checkbox */}
            {selectedRole === 'citizen' ? (
              <TouchableOpacity
                style={styles.termsRow}
                onPress={() => setAgreeTerms(!agreeTerms)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={agreeTerms ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={agreeTerms ? colors.primary : colors.textMuted}
                />
                <Text style={styles.termsText}>
                  I agree to the SafePaws Community Guidelines & Ethical Animal Welfare Standards.
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.privilegedNotice}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#92400E" />
                <Text style={styles.privilegedNoticeText}>
                  By submitting, you certify that all uploaded credentials and registry numbers are authentic and subject to municipal verification.
                </Text>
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
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Text style={styles.buttonText}>
                    {selectedRole === 'citizen' ? 'Create Account' : 'Submit Application for Verification'}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  stepBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: spacing.xs,
  },
  stepBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: colors.status.red,
    lineHeight: 18,
  },
  roleList: {
    gap: spacing.md,
  },
  roleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  roleCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#F0FDF4',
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
    backgroundColor: colors.surfaceAlt,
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
    color: colors.text,
    marginTop: 4,
  },
  roleDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 18,
  },
  formContainer: {
    gap: spacing.sm,
  },
  inputGroup: {
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 48,
    fontSize: 14,
    color: colors.text,
  },
  docUploadBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderRadius: borderRadius.md,
    borderColor: '#BBF7D0',
    borderWidth: 1,
    padding: spacing.md,
    marginVertical: spacing.xs,
  },
  docUploadTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  docUploadSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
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
    color: colors.textSecondary,
    lineHeight: 16,
  },
  privilegedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: 8,
    marginVertical: spacing.xs,
  },
  privilegedNoticeText: {
    flex: 1,
    fontSize: 11,
    color: '#92400E',
    lineHeight: 15,
  },
  primaryButton: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    height: 52,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
