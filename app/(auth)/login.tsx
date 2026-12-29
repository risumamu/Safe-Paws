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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { UserProfile } from '../../src/types';

export type RoleProfileKey = 'citizen' | 'ngo' | 'veterinary' | 'government';

interface RoleProfileMeta {
  key: RoleProfileKey;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bgLight: string;
}

const ROLE_PROFILES: RoleProfileMeta[] = [
  {
    key: 'citizen',
    title: 'Citizen',
    subtitle: 'Stray reporting & neighborhood radar',
    icon: 'paw',
    color: '#00D29E',
    bgLight: 'rgba(0, 210, 158, 0.12)',
  },
  {
    key: 'ngo',
    title: 'NGO (Rescue & Shelter)',
    subtitle: 'Rescue squad dispatch & shelter management',
    icon: 'business',
    color: '#34D399',
    bgLight: 'rgba(52, 211, 153, 0.12)',
  },
  {
    key: 'veterinary',
    title: 'Veterinary (Clinic & Surgery)',
    subtitle: 'Clinical care, vaccines & digital passports',
    icon: 'medkit',
    color: '#38BDF8',
    bgLight: 'rgba(56, 189, 248, 0.12)',
  },
  {
    key: 'government',
    title: 'Government (Municipal Safety)',
    subtitle: 'Bite telemetry & citywide dog control',
    icon: 'shield-checkmark',
    color: '#A78BFA',
    bgLight: 'rgba(167, 139, 250, 0.12)',
  },
];

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [selectedRole, setSelectedRole] = useState<RoleProfileKey | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const activeProfile = selectedRole ? ROLE_PROFILES.find((p) => p.key === selectedRole) : null;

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

  const handleSelectRole = (roleKey: RoleProfileKey) => {
    setSelectedRole(roleKey);
    // Do NOT automatically fill credentials — start completely empty
    setEmail('');
    setPassword('');
    setErrorMessage('');
  };

  const handleLogin = async () => {
    const trimmedId = email.trim();
    if (!trimmedId) {
      setErrorMessage('Please enter your username, email, or mobile number.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setErrorMessage('');
    setLoading(true);
    try {
      const loggedInProfile = await login(trimmedId, password);
      routeByProfile(loggedInProfile);
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoToRegister = () => {
    if (selectedRole === 'government') return;
    router.push({
      pathname: '/(auth)/register',
      params: selectedRole ? { role: selectedRole } : {},
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Compact Clean Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="paw" size={30} color="#00D29E" />
          </View>
          <Text style={styles.brandTitle}>SafePaws AI</Text>
          <Text style={styles.welcomeTitle}>
            {selectedRole ? activeProfile?.title : 'Select Profile'}
          </Text>
        </View>

        {/* ========================================================================= */}
        {/* STEP 1: CLEAN 4 PROFILES LIST                                             */}
        {/* ========================================================================= */}
        {!selectedRole ? (
          <View style={styles.profileCardsList}>
            {ROLE_PROFILES.map((profile) => (
              <TouchableOpacity
                key={profile.key}
                style={styles.profileCard}
                onPress={() => handleSelectRole(profile.key)}
                activeOpacity={0.8}
              >
                <View style={[styles.profileIconBox, { backgroundColor: profile.bgLight }]}>
                  <Ionicons name={profile.icon} size={24} color={profile.color} />
                </View>
                <View style={styles.profileCardContent}>
                  <Text style={styles.profileCardTitle}>{profile.title}</Text>
                  <Text style={styles.profileCardSub}>{profile.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#627D98" />
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          /* ========================================================================= */
          /* STEP 2: MANUAL SIGN-IN FORM (NO AUTO-FILL, NO ONE-TAP BUTTON)             */
          /* ========================================================================= */
          <View style={styles.authContainer}>
            {/* Top Back Action */}
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                setSelectedRole(null);
                setEmail('');
                setPassword('');
                setErrorMessage('');
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={16} color="#00D29E" />
              <Text style={styles.backButtonText}>Change Profile</Text>
            </TouchableOpacity>

            {/* Error Banner */}
            {errorMessage ? (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={18} color={colors.status.red} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* Input: Username / Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Username, Email, or Mobile Number</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your username or email"
                  placeholderTextColor={colors.textMuted}
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (errorMessage) setErrorMessage('');
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            {/* Input: Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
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
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Options */}
            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.rememberRow}
                onPress={() => setRememberSession(!rememberSession)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={rememberSession ? 'checkbox' : 'square-outline'}
                  size={16}
                  color={rememberSession ? colors.primary : colors.textMuted}
                />
                <Text style={styles.rememberText}>Remember session</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            {/* Sign In Button */}
            <TouchableOpacity
              style={[styles.loginButton, { backgroundColor: activeProfile?.color || colors.primary }]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.88}
            >
              {loading ? (
                <ActivityIndicator color="#08131F" size="small" />
              ) : (
                <Text style={styles.loginButtonText}>Sign In</Text>
              )}
            </TouchableOpacity>

            {/* Sign Up Link */}
            {selectedRole !== 'government' ? (
              <View style={styles.registerRow}>
                <Text style={styles.registerPrompt}>Don't have an account?</Text>
                <TouchableOpacity onPress={handleGoToRegister}>
                  <Text style={[styles.registerLink, { color: activeProfile?.color || colors.primary }]}>
                    Sign Up
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.govNoticeText}>
                Official municipal officer access only.
              </Text>
            )}
          </View>
        )}
      </ScrollView>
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
    borderWidth: 1.5,
    borderColor: '#00D29E',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  welcomeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#00D29E',
    marginTop: 2,
  },

  // Step 1: Clean Profile Cards
  profileCardsList: {
    gap: 10,
    marginTop: spacing.sm,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  profileCardContent: {
    flex: 1,
  },
  profileCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  profileCardSub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
  },

  // Step 2: Form Styles
  authContainer: {
    marginTop: spacing.xs,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginBottom: spacing.md,
    paddingVertical: 4,
  },
  backButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#00D29E',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.status.red,
    marginBottom: spacing.md,
    gap: 8,
  },
  errorText: {
    flex: 1,
    color: '#FF8787',
    fontSize: 12,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
    height: '100%',
  },
  eyeIcon: {
    padding: spacing.xs,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.base,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rememberText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  forgotText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  loginButton: {
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.base,
  },
  loginButtonText: {
    color: '#08131F',
    fontSize: 14,
    fontWeight: '800',
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
  },
  registerPrompt: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  registerLink: {
    fontSize: 13,
    fontWeight: '700',
  },
  govNoticeText: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
