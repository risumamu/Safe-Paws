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
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, DEMO_PROFILES } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { UserProfile } from '../../src/types';

export default function LoginScreen() {
  const router = useRouter();
  const { login, switchDemoProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showDemoModal, setShowDemoModal] = useState(false);

  const routeByProfile = (profile: UserProfile) => {
    if (profile.verificationStatus === 'suspended') {
      router.replace('/(auth)/account-suspended');
      return;
    }
    if (profile.verificationStatus === 'rejected') {
      router.replace('/(auth)/account-rejected');
      return;
    }
    if (profile.verificationStatus === 'pending' && profile.role !== 'citizen') {
      router.replace('/(auth)/verification-pending');
      return;
    }

    switch (profile.role) {
      case 'ngo':
        router.replace('/ngo/dashboard');
        break;
      case 'veterinary':
        router.replace('/veterinary/dashboard');
        break;
      case 'government':
        router.replace('/government/dashboard');
        break;
      case 'admin':
        router.replace('/admin/dashboard');
        break;
      case 'citizen':
      default:
        router.replace('/(citizen)/home');
        break;
    }
  };

  const handleLogin = async () => {
    if (!email.trim()) {
      setErrorMessage('Please enter your email or phone number.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setErrorMessage('');
    setLoading(true);
    try {
      const loggedInProfile = await login(email.trim(), password);
      routeByProfile(loggedInProfile);
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDemoProfile = async (key: string) => {
    setShowDemoModal(false);
    setLoading(true);
    try {
      const profile = await switchDemoProfile(key);
      routeByProfile(profile);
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
        {/* Brand Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="paw" size={38} color="#00D29E" />
          </View>
          <Text style={styles.brandTitle}>SafePaws AI</Text>
          <Text style={styles.welcomeTitle}>Welcome Back</Text>
          <Text style={styles.subtitle}>Login to your account</Text>
        </View>

        {/* Error Banner */}
        {errorMessage ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={20} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* Input: Email / Mobile */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email Address or Mobile</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="mail-outline" size={20} color={colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. arjun.citizen@safepaws.org"
              placeholderTextColor={colors.textMuted}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errorMessage) setErrorMessage('');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        </View>

        {/* Input: Password */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed-outline" size={20} color={colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor={colors.textMuted}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errorMessage) setErrorMessage('');
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeIcon}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Remember Session & Forgot Password Row */}
        <View style={styles.optionsRow}>
          <TouchableOpacity
            style={styles.rememberRow}
            onPress={() => setRememberSession(!rememberSession)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={rememberSession ? 'checkbox' : 'square-outline'}
              size={18}
              color={rememberSession ? colors.primary : colors.textMuted}
            />
            <Text style={styles.rememberText}>Remember session</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        {/* Login Button */}
        <TouchableOpacity
          style={styles.loginButton}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.88}
        >
          {loading ? (
            <ActivityIndicator color="#08131F" size="small" />
          ) : (
            <Text style={styles.loginButtonText}>Login</Text>
          )}
        </TouchableOpacity>

        {/* Register Navigation Link */}
        <View style={styles.registerRow}>
          <Text style={styles.registerPrompt}>Don't have an account?</Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <Text style={styles.registerLink}>Create Account</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Demo Access Buttons */}
        <View style={styles.quickAccessSection}>
          <Text style={styles.quickAccessTitle}>FAST ROLE SIGN-IN</Text>
          <View style={styles.quickAccessGrid}>
            <TouchableOpacity
              style={[styles.quickPill, { borderColor: colors.primaryLight }]}
              onPress={() => handleSelectDemoProfile('citizen_approved')}
            >
              <View style={[styles.quickPillIconBox, { backgroundColor: colors.primaryMuted }]}>
                <Ionicons name="person" size={16} color={colors.primaryLight} />
              </View>
              <View>
                <Text style={styles.quickPillRole}>Citizen</Text>
                <Text style={styles.quickPillName}>Arjun</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickPill, { borderColor: colors.status.green }]}
              onPress={() => handleSelectDemoProfile('ngo_approved')}
            >
              <View style={[styles.quickPillIconBox, { backgroundColor: colors.status.greenLight }]}>
                <Ionicons name="business" size={16} color={colors.status.green} />
              </View>
              <View>
                <Text style={styles.quickPillRole}>NGO</Text>
                <Text style={styles.quickPillName}>Blue Cross</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickPill, { borderColor: colors.secondary }]}
              onPress={() => handleSelectDemoProfile('vet_approved')}
            >
              <View style={[styles.quickPillIconBox, { backgroundColor: colors.secondaryLight }]}>
                <Ionicons name="medkit" size={16} color={colors.secondary} />
              </View>
              <View>
                <Text style={styles.quickPillRole}>Veterinary</Text>
                <Text style={styles.quickPillName}>Dr. Priya</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickPill, { borderColor: colors.accentAmethyst }]}
              onPress={() => handleSelectDemoProfile('gov_approved')}
            >
              <View style={[styles.quickPillIconBox, { backgroundColor: 'rgba(124, 58, 237, 0.12)' }]}>
                <Ionicons name="shield" size={16} color={colors.accentAmethyst} />
              </View>
              <View>
                <Text style={styles.quickPillRole}>Government</Text>
                <Text style={styles.quickPillName}>Officer Nathan</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Demo Persona Evaluator Switcher */}
        <View style={styles.evaluatorSection}>
          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>ALL 9 TEST PERSONAS & GATES</Text>
            <View style={styles.divider} />
          </View>

          <TouchableOpacity
            style={styles.demoSuiteButton}
            onPress={() => setShowDemoModal(true)}
            activeOpacity={0.85}
          >
            <View style={styles.demoButtonLeft}>
              <Ionicons name="people-circle" size={24} color={colors.primary} />
              <View>
                <Text style={styles.demoButtonTitle}>One-Tap Test Personas</Text>
                <Text style={styles.demoButtonSub}>Switch between 9 roles & verification states</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Demo Personas Modal */}
      <Modal
        visible={showDemoModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDemoModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Evaluation Test Profiles</Text>
                <Text style={styles.modalSubtitle}>Test each role and verification gate immediately</Text>
              </View>
              <TouchableOpacity onPress={() => setShowDemoModal(false)}>
                <Ionicons name="close-circle" size={28} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              {/* Citizen */}
              <TouchableOpacity
                style={styles.personaCard}
                onPress={() => handleSelectDemoProfile('citizen_approved')}
              >
                <View style={[styles.personaBadge, { backgroundColor: 'rgba(99, 102, 241, 0.16)', borderColor: 'rgba(99, 102, 241, 0.4)', borderWidth: 1 }]}>
                  <Text style={[styles.personaBadgeText, { color: '#818CF8' }]}>CITIZEN (APPROVED)</Text>
                </View>
                <Text style={styles.personaName}>Arjun Kumar (Citizen)</Text>
                <Text style={styles.personaDesc}>Can report dogs, view nearby map, scan QR, apply for adoptions</Text>
              </TouchableOpacity>

              {/* NGO Pending */}
              <TouchableOpacity
                style={styles.personaCard}
                onPress={() => handleSelectDemoProfile('ngo_pending')}
              >
                <View style={[styles.personaBadge, { backgroundColor: 'rgba(245, 158, 11, 0.14)', borderColor: 'rgba(245, 158, 11, 0.4)', borderWidth: 1 }]}>
                  <Text style={[styles.personaBadgeText, { color: '#FBBF24' }]}>NGO (PENDING REVIEW)</Text>
                </View>
                <Text style={styles.personaName}>Paws & Hope Animal Sanctuary</Text>
                <Text style={styles.personaDesc}>Tests the Verification Pending screen & document review timeline</Text>
              </TouchableOpacity>

              {/* NGO Approved */}
              <TouchableOpacity
                style={styles.personaCard}
                onPress={() => handleSelectDemoProfile('ngo_approved')}
              >
                <View style={[styles.personaBadge, { backgroundColor: 'rgba(16, 185, 129, 0.14)', borderColor: 'rgba(16, 185, 129, 0.4)', borderWidth: 1 }]}>
                  <Text style={[styles.personaBadgeText, { color: '#34D399' }]}>NGO (APPROVED)</Text>
                </View>
                <Text style={styles.personaName}>Blue Cross Society</Text>
                <Text style={styles.personaDesc}>Full access to accept rescue requests, manage dogs, and adoptions</Text>
              </TouchableOpacity>

              {/* Vet Pending */}
              <TouchableOpacity
                style={styles.personaCard}
                onPress={() => handleSelectDemoProfile('vet_pending')}
              >
                <View style={[styles.personaBadge, { backgroundColor: 'rgba(245, 158, 11, 0.14)', borderColor: 'rgba(245, 158, 11, 0.4)', borderWidth: 1 }]}>
                  <Text style={[styles.personaBadgeText, { color: '#FBBF24' }]}>VET (PENDING REVIEW)</Text>
                </View>
                <Text style={styles.personaName}>Dr. Anand Ramanathan (CarePaws Clinic)</Text>
                <Text style={styles.personaDesc}>Tests privileged clinical gating before license verification</Text>
              </TouchableOpacity>

              {/* Vet Approved */}
              <TouchableOpacity
                style={styles.personaCard}
                onPress={() => handleSelectDemoProfile('vet_approved')}
              >
                <View style={[styles.personaBadge, { backgroundColor: 'rgba(56, 189, 248, 0.14)', borderColor: 'rgba(56, 189, 248, 0.4)', borderWidth: 1 }]}>
                  <Text style={[styles.personaBadgeText, { color: '#38BDF8' }]}>VET (APPROVED)</Text>
                </View>
                <Text style={styles.personaName}>Dr. Priya Ramesh (M.V.Sc)</Text>
                <Text style={styles.personaDesc}>Can record vaccinations, surgeries, medical cases & issue QR passports</Text>
              </TouchableOpacity>

              {/* Gov Pending */}
              <TouchableOpacity
                style={styles.personaCard}
                onPress={() => handleSelectDemoProfile('gov_pending')}
              >
                <View style={[styles.personaBadge, { backgroundColor: 'rgba(245, 158, 11, 0.14)', borderColor: 'rgba(245, 158, 11, 0.4)', borderWidth: 1 }]}>
                  <Text style={[styles.personaBadgeText, { color: '#FBBF24' }]}>GOV (PENDING REVIEW)</Text>
                </View>
                <Text style={styles.personaName}>K. Meenakshi Sundaram (Health Officer)</Text>
                <Text style={styles.personaDesc}>Tests municipal authorization gate before telemetry access</Text>
              </TouchableOpacity>

              {/* Gov Approved */}
              <TouchableOpacity
                style={styles.personaCard}
                onPress={() => handleSelectDemoProfile('gov_approved')}
              >
                <View style={[styles.personaBadge, { backgroundColor: 'rgba(168, 85, 247, 0.14)', borderColor: 'rgba(168, 85, 247, 0.4)', borderWidth: 1 }]}>
                  <Text style={[styles.personaBadgeText, { color: '#C084FC' }]}>GOV / MUNICIPAL (APPROVED)</Text>
                </View>
                <Text style={styles.personaName}>R. Senthil Nathan (Senior Zonal Officer)</Text>
                <Text style={styles.personaDesc}>Monitors bite hotspots, GIS map, dog population data & verifies NGOs</Text>
              </TouchableOpacity>

              {/* Account Rejected */}
              <TouchableOpacity
                style={styles.personaCard}
                onPress={() => handleSelectDemoProfile('account_rejected')}
              >
                <View style={[styles.personaBadge, { backgroundColor: 'rgba(244, 63, 94, 0.16)', borderColor: 'rgba(244, 63, 94, 0.4)', borderWidth: 1 }]}>
                  <Text style={[styles.personaBadgeText, { color: '#FB7185' }]}>APPLICATION REJECTED</Text>
                </View>
                <Text style={styles.personaName}>Urban Animal Helpers (Rejected NGO)</Text>
                <Text style={styles.personaDesc}>Tests rejection feedback screen and reapplication appeal flow</Text>
              </TouchableOpacity>

              {/* Account Suspended */}
              <TouchableOpacity
                style={styles.personaCard}
                onPress={() => handleSelectDemoProfile('account_suspended')}
              >
                <View style={[styles.personaBadge, { backgroundColor: 'rgba(244, 63, 94, 0.16)', borderColor: 'rgba(244, 63, 94, 0.4)', borderWidth: 1 }]}>
                  <Text style={[styles.personaBadgeText, { color: '#FB7185' }]}>ACCOUNT SUSPENDED</Text>
                </View>
                <Text style={styles.personaName}>Dr. R. K. Varma (Suspended Vet)</Text>
                <Text style={styles.personaDesc}>Tests strict regulatory compliance suspension and blocking</Text>
              </TouchableOpacity>
            </ScrollView>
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
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  header: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    borderWidth: 1.5,
    borderColor: '#00D29E',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
    shadowColor: '#00D29E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#94A8C0',
    marginTop: 4,
    textAlign: 'center',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.4)',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#FF8787',
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0C1B2B',
    borderWidth: 1,
    borderColor: '#1B3858',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 50,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#FFFFFF',
  },
  eyeIcon: {
    padding: 4,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rememberText: {
    fontSize: 13,
    color: '#94A8C0',
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#00D29E',
  },
  loginButton: {
    flexDirection: 'row',
    backgroundColor: '#00D29E',
    height: 52,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
    shadowColor: '#00D29E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  loginButtonText: {
    color: '#08131F',
    fontSize: 16,
    fontWeight: '800',
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
    gap: 6,
  },
  registerPrompt: {
    fontSize: 14,
    color: '#94A8C0',
  },
  registerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00D29E',
  },
  quickAccessSection: {
    marginTop: spacing.xl,
    backgroundColor: '#0F2236',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#1B3858',
  },
  quickAccessTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A8C0',
    letterSpacing: 0.8,
    marginBottom: 10,
    textAlign: 'center',
  },
  quickAccessGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickPill: {
    flex: 1,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0C1B2B',
    borderWidth: 1,
    borderColor: '#1B3858',
    borderRadius: borderRadius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
  },
  quickPillIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickPillRole: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickPillName: {
    fontSize: 11,
    color: '#94A8C0',
  },
  evaluatorSection: {
    marginTop: spacing.xl,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#1B3858',
  },
  dividerText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#627D98',
    marginHorizontal: spacing.sm,
    letterSpacing: 0.8,
  },
  demoSuiteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F2236',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#1B3858',
    padding: spacing.md,
  },
  demoButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  demoButtonTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00D29E',
  },
  demoButtonSub: {
    fontSize: 12,
    color: '#94A8C0',
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#0F2236',
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    maxHeight: '80%',
    borderTopWidth: 2,
    borderTopColor: '#00D29E',
    borderWidth: 1,
    borderColor: '#1B3858',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#1B3858',
    paddingBottom: spacing.sm,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#94A8C0',
    marginTop: 2,
  },
  modalList: {
    paddingBottom: spacing.xl,
  },
  personaCard: {
    backgroundColor: '#0C1B2B',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#1B3858',
  },
  personaBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: 6,
  },
  personaBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  personaName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  personaDesc: {
    fontSize: 12,
    color: '#94A8C0',
    marginTop: 3,
    lineHeight: 16,
  },
});
