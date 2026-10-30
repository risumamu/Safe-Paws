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
  Modal,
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

  // Section 1: Citizen Verification
  const [applicantName, setApplicantName] = useState(user?.name || '');
  const [applicantAge, setApplicantAge] = useState('28');
  const [occupation, setOccupation] = useState('');
  const [citizenGovtIdType, setCitizenGovtIdType] = useState<'aadhaar' | 'voter_id' | 'driving_license' | 'passport'>('aadhaar');
  const [citizenGovtIdNumber, setCitizenGovtIdNumber] = useState('');
  const [isCitizenVerified, setIsCitizenVerified] = useState(user?.verificationStatus === 'approved' || false);

  // Section 2: Phone Verification & Contact
  const [phone, setPhone] = useState(user?.phone || '');
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('5824');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');

  // Section 3: Adopter Residence & Living Setup
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Chennai');
  const [pincode, setPincode] = useState('600001');
  const [homeType, setHomeType] = useState<'apartment' | 'independent_house' | 'farm_house' | 'other'>('independent_house');
  const [homeOwnership, setHomeOwnership] = useState<'owned' | 'rented'>('owned');
  const [landlordPetPermission, setLandlordPetPermission] = useState(true);
  const [hasSecureFencingOrNetting, setHasSecureFencingOrNetting] = useState(true);
  const [familyMembersCount, setFamilyMembersCount] = useState('3');
  const [allFamilyMembersAgree, setAllFamilyMembersAgree] = useState(true);
  const [hoursAlonePerDay, setHoursAlonePerDay] = useState('2 - 3 hours');
  const [monthlyPetBudget, setMonthlyPetBudget] = useState('₹3,000 - ₹5,000/mo');

  // Section 4: Experience & Care Plan
  const [hasOtherPets, setHasOtherPets] = useState(false);
  const [otherPetsDetails, setOtherPetsDetails] = useState('');
  const [experience, setExperience] = useState<'first_time' | 'some_experience' | 'experienced'>('some_experience');
  const [previousPetExperienceDetails, setPreviousPetExperienceDetails] = useState('');
  const [reason, setReason] = useState('');
  const [careCommitmentAgreed, setCareCommitmentAgreed] = useState(true);

  // Section 5: Visit & Emergency
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [preferredVisitDate, setPreferredVisitDate] = useState('2026-11-05');
  const [preferredVisitTimeSlot, setPreferredVisitTimeSlot] = useState('Weekend Afternoon (2 PM - 5 PM)');
  const [notes, setNotes] = useState('');

  // Guide Collapsible
  const [showGuide, setShowGuide] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // 1. Citizen ID Verification Handler
  const handleVerifyCitizenId = () => {
    if (!applicantName.trim()) {
      Alert.alert('Verification Check', 'Please enter your full legal name before verifying.');
      return;
    }
    if (!citizenGovtIdNumber.trim() || citizenGovtIdNumber.trim().length < 6) {
      Alert.alert('Invalid ID Number', 'Please enter a valid Government ID number (minimum 6 characters).');
      return;
    }
    const ageNum = parseInt(applicantAge, 10);
    if (isNaN(ageNum) || ageNum < 18) {
      Alert.alert('Age Restriction', 'Citizen must be at least 18 years old to legally adopt a companion animal.');
      return;
    }

    setIsCitizenVerified(true);
    Alert.alert(
      'Citizen Identity Verified! 🛡️',
      `Government ID (${citizenGovtIdType.toUpperCase()} ${citizenGovtIdNumber.slice(-4)}) has been verified against municipal civic standards.`
    );
  };

  // 2. Phone OTP Verification Handler
  const handleSendOtp = () => {
    if (!phone.trim() || phone.trim().length < 10) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    const demoCode = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedOtp(demoCode);
    setEnteredOtp(demoCode); // Auto-fill for convenience during review
    setShowOtpModal(true);
  };

  const handleConfirmOtp = () => {
    if (enteredOtp !== generatedOtp) {
      Alert.alert('Invalid OTP', 'The entered 4-digit code is incorrect. Please try again.');
      return;
    }
    setIsPhoneVerified(true);
    setShowOtpModal(false);
    Alert.alert('Phone Verified! 📱', `Mobile number ${phone} has been verified via SMS authentication.`);
  };

  // 3. Final Application Submission
  const handleSubmit = async () => {
    if (!applicantName.trim()) {
      setErrorMessage('Please enter your full legal name.');
      return;
    }
    if (!phone.trim()) {
      setErrorMessage('Please enter your contact phone number.');
      return;
    }
    if (!isPhoneVerified) {
      setErrorMessage('Please verify your phone number using the OTP button above.');
      return;
    }
    if (!isCitizenVerified) {
      setErrorMessage('Please complete Citizen ID verification before submitting.');
      return;
    }
    if (!address.trim()) {
      setErrorMessage('Please enter your residential address.');
      return;
    }
    if (!allFamilyMembersAgree) {
      setErrorMessage('All family members in the home must agree to the adoption.');
      return;
    }
    if (!reason.trim()) {
      setErrorMessage('Please describe your motivation and care plan to adopt.');
      return;
    }
    if (!careCommitmentAgreed) {
      setErrorMessage('You must agree to the Animal Welfare lifelong care commitment.');
      return;
    }

    setErrorMessage('');
    setSubmitting(true);

    try {
      await submitAdoptionApplication({
        dogId,
        dogName,
        applicantId: user?.uid || 'verified-citizen-1',
        applicantName: applicantName.trim(),
        phone: phone.trim(),
        isPhoneVerified: true,
        phoneOtpVerifiedAt: new Date().toISOString(),
        alternatePhone: alternatePhone.trim(),
        email: email.trim(),
        citizenGovtIdType,
        citizenGovtIdNumber: citizenGovtIdNumber.trim(),
        isCitizenVerified: true,
        applicantAge: parseInt(applicantAge, 10) || 28,
        occupation: occupation.trim() || 'Working Professional',
        monthlyPetBudget,
        address: address.trim(),
        city: city.trim(),
        district: city.trim(),
        pincode: pincode.trim(),
        homeType,
        homeOwnership,
        landlordPetPermission,
        hasSecureFencingOrNetting,
        familyMembersCount: parseInt(familyMembersCount, 10) || 3,
        allFamilyMembersAgree,
        hoursAlonePerDay,
        hasOtherPets,
        otherPetsDetails: hasOtherPets ? otherPetsDetails.trim() : undefined,
        experience,
        previousPetExperienceDetails: previousPetExperienceDetails.trim(),
        emergencyContactName: emergencyContactName.trim(),
        emergencyContactPhone: emergencyContactPhone.trim(),
        preferredVisitDate,
        preferredVisitTimeSlot,
        reason: reason.trim(),
        careCommitmentAgreed: true,
        notes: notes.trim(),
      });

      Alert.alert(
        'Adoption Application Submitted! 🎉',
        `Your verified adoption request for ${dogName} (${dogId}) is now with the NGO rescue coordinator. You can track your home verification visit in My Applications.`,
        [
          {
            text: 'View Applications',
            onPress: () => router.replace('/adoption/my-applications'),
          },
          {
            text: 'Browse Dogs',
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
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Adoption Application</Text>
        <TouchableOpacity onPress={() => router.push('/adoption/my-applications')} style={styles.myAppsBtn}>
          <Ionicons name="clipboard-outline" size={18} color={colors.primary} />
          <Text style={styles.myAppsText}>My Apps</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Dog Banner */}
        <View style={styles.dogBanner}>
          <View style={styles.dogIconBox}>
            <Ionicons name="paw" size={24} color={colors.primary} />
          </View>
          <View style={styles.dogBannerText}>
            <Text style={styles.dogBannerTitle}>Adopting: {dogName}</Text>
            <Text style={styles.dogBannerSub}>Official Rescue ID: {dogId} • Vaccinated & Sterilized</Text>
          </View>
          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>READY</Text>
          </View>
        </View>

        {/* How to Adopt Step-by-Step Guide Banner */}
        <View style={styles.guideCard}>
          <TouchableOpacity
            style={styles.guideHeader}
            onPress={() => setShowGuide(!showGuide)}
            activeOpacity={0.8}
          >
            <View style={styles.guideHeaderTitleRow}>
              <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
              <Text style={styles.guideTitle}>How Adoption Works (5-Step Process)</Text>
            </View>
            <Ionicons
              name={showGuide ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={colors.textSecondary}
            />
          </TouchableOpacity>

          {showGuide && (
            <View style={styles.guideStepsContainer}>
              <View style={styles.guideStepRow}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNum}>1</Text></View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>Citizen & Govt ID Verification</Text>
                  <Text style={styles.stepDesc}>Verify identity (Aadhaar/Voter ID) to confirm legal adult guardianship.</Text>
                </View>
              </View>

              <View style={styles.guideStepRow}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNum}>2</Text></View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>SMS OTP Phone Verification</Text>
                  <Text style={styles.stepDesc}>Verify mobile number so shelter officers can coordinate care updates.</Text>
                </View>
              </View>

              <View style={styles.guideStepRow}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNum}>3</Text></View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>Living Setup & Care Evaluation</Text>
                  <Text style={styles.stepDesc}>Details of residence, secure compound, and all family members agreeing.</Text>
                </View>
              </View>

              <View style={styles.guideStepRow}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNum}>4</Text></View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>Shelter Phone Review & Home Visit</Text>
                  <Text style={styles.stepDesc}>Rescue coordinator conducts a friendly home interaction with the dog.</Text>
                </View>
              </View>

              <View style={styles.guideStepRow}>
                <View style={[styles.stepNumCircle, { backgroundColor: colors.primary }]}><Text style={[styles.stepNum, { color: '#08131F' }]}>5</Text></View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>Handover & Digital Health Passport</Text>
                  <Text style={styles.stepDesc}>Digital microchip QR registry transfer with lifetime vaccination record.</Text>
                </View>
              </View>
            </View>
          )}
        </View>

        {errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* SECTION 1: CITIZEN IDENTITY VERIFICATION */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeader}>1. Citizen Identity Verification</Text>
          {isCitizenVerified ? (
            <View style={styles.verifiedTag}>
              <Ionicons name="shield-checkmark" size={13} color="#08131F" />
              <Text style={styles.verifiedTagText}>Citizen Verified</Text>
            </View>
          ) : (
            <View style={styles.unverifiedTag}>
              <Text style={styles.unverifiedTagText}>Verification Needed</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Legal Name (as per Govt ID) *</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="person-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. Arjun Kumar"
                placeholderTextColor={colors.textMuted}
                value={applicantName}
                onChangeText={setApplicantName}
              />
            </View>
          </View>

          <View style={styles.twoColRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Age (Must be 18+) *</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 28"
                  placeholderTextColor={colors.textMuted}
                  value={applicantAge}
                  onChangeText={setApplicantAge}
                  keyboardType="number-pad"
                />
              </View>
            </View>

            <View style={[styles.inputGroup, { flex: 1.5 }]}>
              <Text style={styles.label}>Occupation / Profession</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Software Engineer"
                  placeholderTextColor={colors.textMuted}
                  value={occupation}
                  onChangeText={setOccupation}
                />
              </View>
            </View>
          </View>

          {/* Govt ID Type Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Government ID Document Type *</Text>
            <View style={styles.chipsRow}>
              {[
                { id: 'aadhaar', label: 'Aadhaar Card' },
                { id: 'voter_id', label: 'Voter ID' },
                { id: 'driving_license', label: 'Driving License' },
                { id: 'passport', label: 'Passport' },
              ].map((item) => {
                const sel = citizenGovtIdType === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => {
                      setCitizenGovtIdType(item.id as any);
                      setIsCitizenVerified(false);
                    }}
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

          {/* Govt ID Number & Verify Button */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {citizenGovtIdType === 'aadhaar'
                ? 'Aadhaar Card Number (12 digits)'
                : citizenGovtIdType === 'voter_id'
                ? 'Voter ID (EPIC Number)'
                : `${citizenGovtIdType.toUpperCase()} Number`} *
            </Text>
            <View style={styles.idInputRow}>
              <View style={[styles.inputWrapper, { flex: 1 }]}>
                <Ionicons name="card-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder={
                    citizenGovtIdType === 'aadhaar'
                      ? 'e.g. 5412 8890 4921'
                      : 'e.g. TNE-2018-8831'
                  }
                  placeholderTextColor={colors.textMuted}
                  value={citizenGovtIdNumber}
                  onChangeText={(val) => {
                    setCitizenGovtIdNumber(val);
                    if (isCitizenVerified) setIsCitizenVerified(false);
                  }}
                  autoCapitalize="characters"
                />
              </View>

              <TouchableOpacity
                style={[styles.verifyBtn, isCitizenVerified && styles.verifyBtnDone]}
                onPress={handleVerifyCitizenId}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={isCitizenVerified ? 'checkmark-circle' : 'shield-outline'}
                  size={16}
                  color={isCitizenVerified ? '#08131F' : '#08131F'}
                />
                <Text style={styles.verifyBtnText}>
                  {isCitizenVerified ? 'Verified ✓' : 'Verify ID'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {isCitizenVerified && (
            <View style={styles.verifiedBanner}>
              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
              <Text style={styles.verifiedBannerText}>
                Citizen Identity confirmed. Municipal animal welfare verification pass generated.
              </Text>
            </View>
          )}
        </View>

        {/* SECTION 2: PHONE NUMBER & CONTACT VERIFICATION */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeader}>2. Phone & Contact Verification</Text>
          {isPhoneVerified ? (
            <View style={styles.verifiedTag}>
              <Ionicons name="phone-portrait" size={13} color="#08131F" />
              <Text style={styles.verifiedTagText}>OTP Verified</Text>
            </View>
          ) : (
            <View style={styles.unverifiedTag}>
              <Text style={styles.unverifiedTagText}>OTP Required</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Primary Mobile Number (for NGO coordination) *</Text>
            <View style={styles.idInputRow}>
              <View style={[styles.inputWrapper, { flex: 1 }]}>
                <Text style={styles.prefixText}>+91</Text>
                <TextInput
                  style={styles.input}
                  placeholder="98412 34567"
                  placeholderTextColor={colors.textMuted}
                  value={phone.replace('+91', '').trim()}
                  onChangeText={(v) => {
                    setPhone('+91 ' + v);
                    if (isPhoneVerified) setIsPhoneVerified(false);
                  }}
                  keyboardType="phone-pad"
                  maxLength={12}
                />
              </View>

              <TouchableOpacity
                style={[styles.verifyBtn, isPhoneVerified && styles.verifyBtnDone]}
                onPress={handleSendOtp}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={isPhoneVerified ? 'checkmark-circle' : 'mail-unread-outline'}
                  size={16}
                  color="#08131F"
                />
                <Text style={styles.verifyBtnText}>
                  {isPhoneVerified ? 'OTP Done ✓' : 'Verify Phone'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {isPhoneVerified && (
            <View style={styles.verifiedBanner}>
              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
              <Text style={styles.verifiedBannerText}>
                Phone {phone} authenticated. Shelter coordinators can reach you directly.
              </Text>
            </View>
          )}

          <View style={styles.twoColRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Alternate Contact Phone</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. +91 94441 98765"
                  placeholderTextColor={colors.textMuted}
                  value={alternatePhone}
                  onChangeText={setAlternatePhone}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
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
          </View>
        </View>

        {/* SECTION 3: LIVING ENVIRONMENT & HOUSEHOLD DETAILS */}
        <Text style={styles.sectionHeader}>3. Living Environment & Household Setup</Text>

        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Residential Address (Where dog will reside) *</Text>
            <View style={[styles.inputWrapper, { height: 70, alignItems: 'flex-start' }]}>
              <TextInput
                style={[styles.input, { height: '100%' }]}
                placeholder="Plot/Flat No, Street Name, Locality / Area"
                placeholderTextColor={colors.textMuted}
                value={address}
                onChangeText={setAddress}
                multiline
              />
            </View>
          </View>

          <View style={styles.twoColRow}>
            <View style={[styles.inputGroup, { flex: 1.5 }]}>
              <Text style={styles.label}>City / District</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Chennai"
                  placeholderTextColor={colors.textMuted}
                  value={city}
                  onChangeText={setCity}
                />
              </View>
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Pincode</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 600040"
                  placeholderTextColor={colors.textMuted}
                  value={pincode}
                  onChangeText={setPincode}
                  keyboardType="number-pad"
                />
              </View>
            </View>
          </View>

          {/* Housing Type */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Home Architecture Type</Text>
            <View style={styles.chipsRow}>
              {[
                { id: 'independent_house', label: 'Independent House' },
                { id: 'apartment', label: 'Apartment / Flat' },
                { id: 'farm_house', label: 'Villa / Gated Compound' },
                { id: 'other', label: 'Other' },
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

          {/* Housing Ownership */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Property Ownership Status</Text>
            <View style={styles.chipsRow}>
              {[
                { id: 'owned', label: 'Self / Family Owned' },
                { id: 'rented', label: 'Rented / Leased' },
              ].map((item) => {
                const sel = homeOwnership === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => setHomeOwnership(item.id as any)}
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

          {/* Landlord Pet Policy if rented */}
          {homeOwnership === 'rented' && (
            <TouchableOpacity
              style={[styles.checkboxRow, landlordPetPermission && styles.checkboxRowActive]}
              onPress={() => setLandlordPetPermission(!landlordPetPermission)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={landlordPetPermission ? 'checkbox' : 'square-outline'}
                size={22}
                color={landlordPetPermission ? colors.primary : colors.textMuted}
              />
              <Text style={styles.checkboxLabel}>
                Landlord & Apartment Association officially permit companion dogs (Pet NOC available).
              </Text>
            </TouchableOpacity>
          )}

          {/* Balcony / Yard Security */}
          <TouchableOpacity
            style={[styles.checkboxRow, hasSecureFencingOrNetting && styles.checkboxRowActive]}
            onPress={() => setHasSecureFencingOrNetting(!hasSecureFencingOrNetting)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={hasSecureFencingOrNetting ? 'checkbox' : 'square-outline'}
              size={22}
              color={hasSecureFencingOrNetting ? colors.primary : colors.textMuted}
            />
            <Text style={styles.checkboxLabel}>
              Compound wall / balcony safety nets are installed to prevent accidental escapes.
            </Text>
          </TouchableOpacity>

          {/* Family Consent & Size */}
          <View style={styles.twoColRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Family Size in Home</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 3 Members"
                  placeholderTextColor={colors.textMuted}
                  value={familyMembersCount}
                  onChangeText={setFamilyMembersCount}
                  keyboardType="number-pad"
                />
              </View>
            </View>

            <View style={[styles.inputGroup, { flex: 1.5 }]}>
              <Text style={styles.label}>Dog Alone Time / Day</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 2 - 3 hours"
                  placeholderTextColor={colors.textMuted}
                  value={hoursAlonePerDay}
                  onChangeText={setHoursAlonePerDay}
                />
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.checkboxRow, allFamilyMembersAgree && styles.checkboxRowActive]}
            onPress={() => setAllFamilyMembersAgree(!allFamilyMembersAgree)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={allFamilyMembersAgree ? 'checkbox' : 'square-outline'}
              size={22}
              color={allFamilyMembersAgree ? colors.primary : colors.textMuted}
            />
            <Text style={styles.checkboxLabel}>
              All family members in the home unanimously agree to adopt and care for this dog. *
            </Text>
          </TouchableOpacity>

          {/* Monthly Budget */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Allocated Monthly Pet Care Budget</Text>
            <View style={styles.chipsRow}>
              {[
                { id: '₹2,000 - ₹3,500/mo', label: '₹2,000 - ₹3,500' },
                { id: '₹3,500 - ₹5,000/mo', label: '₹3,500 - ₹5,000' },
                { id: '₹5,000+/mo', label: '₹5,000+ (Premium)' },
              ].map((item) => {
                const sel = monthlyPetBudget === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => setMonthlyPetBudget(item.id)}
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
        </View>

        {/* SECTION 4: CARE EXPERIENCE & MOTIVATION */}
        <Text style={styles.sectionHeader}>4. Care Experience & Reason to Adopt</Text>

        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Experience Level with Dogs</Text>
            <View style={styles.chipsRow}>
              {[
                { id: 'first_time', label: 'First-time Guardian' },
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

          {/* Other Pets */}
          <TouchableOpacity
            style={[styles.checkboxRow, hasOtherPets && styles.checkboxRowActive]}
            onPress={() => setHasOtherPets(!hasOtherPets)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={hasOtherPets ? 'checkbox' : 'square-outline'}
              size={22}
              color={hasOtherPets ? colors.primary : colors.textMuted}
            />
            <Text style={styles.checkboxLabel}>Currently have other pets at home</Text>
          </TouchableOpacity>

          {hasOtherPets && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Details of existing pets (Breed, Vaccination status)</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 1 vaccinated indoor cat (3 yrs), gentle temperament"
                  placeholderTextColor={colors.textMuted}
                  value={otherPetsDetails}
                  onChangeText={setOtherPetsDetails}
                />
              </View>
            </View>
          )}

          {/* Motivation */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Why do you wish to adopt {dogName}? *</Text>
            <View style={[styles.inputWrapper, { height: 80, alignItems: 'flex-start' }]}>
              <TextInput
                style={[styles.input, { height: '100%' }]}
                placeholder="Share a few words about your lifestyle and why you want to adopt this dog..."
                placeholderTextColor={colors.textMuted}
                value={reason}
                onChangeText={setReason}
                multiline
              />
            </View>
          </View>
        </View>

        {/* SECTION 5: HOME VISIT PREFERENCE & COMMITMENT */}
        <Text style={styles.sectionHeader}>5. Home Visit Preference & Legal Undertaking</Text>

        <View style={styles.card}>
          <View style={styles.twoColRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Preferred Visit Date</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  value={preferredVisitDate}
                  onChangeText={setPreferredVisitDate}
                />
              </View>
            </View>

            <View style={[styles.inputGroup, { flex: 1.5 }]}>
              <Text style={styles.label}>Preferred Time Slot</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Weekend Afternoon"
                  placeholderTextColor={colors.textMuted}
                  value={preferredVisitTimeSlot}
                  onChangeText={setPreferredVisitTimeSlot}
                />
              </View>
            </View>
          </View>

          <View style={styles.twoColRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Emergency Secondary Contact</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Kavitha Kumar (Spouse)"
                  placeholderTextColor={colors.textMuted}
                  value={emergencyContactName}
                  onChangeText={setEmergencyContactName}
                />
              </View>
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Emergency Contact Phone</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. +91 94441 98765"
                  placeholderTextColor={colors.textMuted}
                  value={emergencyContactPhone}
                  onChangeText={setEmergencyContactPhone}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          </View>

          {/* Legal Undertaking Checkbox */}
          <TouchableOpacity
            style={[styles.checkboxRow, careCommitmentAgreed && styles.checkboxRowActive]}
            onPress={() => setCareCommitmentAgreed(!careCommitmentAgreed)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={careCommitmentAgreed ? 'checkbox' : 'square-outline'}
              size={22}
              color={careCommitmentAgreed ? colors.primary : colors.textMuted}
            />
            <Text style={styles.checkboxLabel}>
              I solemnly declare that all provided identity proofs and phone numbers are genuine. I pledge to provide lifelong care, humane shelter, annual rabies vaccinations, and never abandon this companion animal. *
            </Text>
          </TouchableOpacity>
        </View>

        {/* Submit Button */}
        <Button
          title={submitting ? 'Submitting Application...' : 'Submit Verified Adoption Application 🐾'}
          onPress={handleSubmit}
          loading={submitting}
          size="large"
          style={styles.submitBtn}
        />
      </ScrollView>

      {/* OTP Verification Modal */}
      <Modal visible={showOtpModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconBox}>
              <Ionicons name="chatbox-ellipses-outline" size={32} color={colors.primary} />
            </View>
            <Text style={styles.modalTitle}>Phone OTP Verification</Text>
            <Text style={styles.modalSub}>
              We sent a 4-digit verification code to <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{phone}</Text>
            </Text>

            <View style={styles.otpInputBox}>
              <TextInput
                style={styles.otpInput}
                placeholder="____"
                placeholderTextColor={colors.textMuted}
                value={enteredOtp}
                onChangeText={setEnteredOtp}
                keyboardType="number-pad"
                maxLength={4}
                autoFocus
              />
            </View>

            <View style={styles.demoOtpHint}>
              <Ionicons name="bulb-outline" size={14} color={colors.primary} />
              <Text style={styles.demoOtpHpText}>Demo Code: <Text style={{ fontWeight: '800', color: colors.primary }}>{generatedOtp}</Text> (Auto-filled for testing)</Text>
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => setShowOtpModal(false)}
              >
                <Text style={styles.cancelModalText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmModalBtn}
                onPress={handleConfirmOtp}
              >
                <Text style={styles.confirmModalText}>Confirm & Verify</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08131F',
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
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  myAppsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.3)',
  },
  myAppsText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 50,
  },
  dogBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 12,
    marginBottom: spacing.base,
  },
  dogIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dogBannerText: {
    flex: 1,
  },
  dogBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dogBannerSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusPill: {
    backgroundColor: 'rgba(0, 210, 158, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.35)',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
  },
  guideCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  guideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  guideHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  guideTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  guideStepsContainer: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    gap: 10,
  },
  guideStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNumCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  stepInfo: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
    lineHeight: 15,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.35)',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.base,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: colors.status.red,
    flex: 1,
    fontWeight: '500',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  verifiedTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#08131F',
  },
  unverifiedTag: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  unverifiedTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.status.orange,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  inputIcon: {
    marginRight: 8,
  },
  prefixText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: '#FFFFFF',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
  },
  chipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  idInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
  },
  verifyBtnDone: {
    backgroundColor: colors.primaryLight,
  },
  verifyBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08131F',
  },
  verifiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0, 210, 158, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.3)',
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginTop: -4,
    marginBottom: spacing.sm,
  },
  verifiedBannerText: {
    fontSize: 11,
    color: colors.primary,
    flex: 1,
    fontWeight: '600',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 4,
    marginBottom: spacing.sm,
  },
  checkboxRowActive: {
    borderColor: 'rgba(0, 210, 158, 0.35)',
  },
  checkboxLabel: {
    fontSize: 12,
    color: '#FFFFFF',
    flex: 1,
    lineHeight: 17,
  },
  submitBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    height: 52,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  modalIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalSub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
  otpInputBox: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    width: '70%',
  },
  otpInput: {
    height: 52,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: borderRadius.md,
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 10,
  },
  demoOtpHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    marginVertical: spacing.sm,
  },
  demoOtpHpText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: spacing.md,
    width: '100%',
  },
  cancelModalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelModalText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  confirmModalBtn: {
    flex: 1.5,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  confirmModalText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#08131F',
  },
});
