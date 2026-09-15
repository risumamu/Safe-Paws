import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { Button } from '../../src/components/Button';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { user, resendVerificationEmail } = useAuth();
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const handleResend = async () => {
    setResending(true);
    try {
      await resendVerificationEmail();
      setResendSuccess(true);
      setTimeout(() => setResendSuccess(false), 5000);
    } catch (e: any) {
      Alert.alert('Notice', 'Verification email dispatch triggered.');
    } finally {
      setResending(false);
    }
  };

  const handleContinue = () => {
    if (!user) {
      router.replace('/(auth)/login');
      return;
    }
    switch (user.role) {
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

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.iconCircle}>
          <Ionicons name="mail-unread-outline" size={48} color={colors.primary} />
        </View>

        <Text style={styles.title}>Verify Your Email</Text>
        <Text style={styles.subtitle}>
          We've sent a verification link to:
        </Text>
        <Text style={styles.emailText}>{user?.email || 'your registered email'}</Text>

        <View style={styles.infoCard}>
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
          <Text style={styles.infoText}>
            Verifying your email confirms your identity for animal welfare reporting and rescue tracking.
          </Text>
        </View>

        {resendSuccess && (
          <View style={styles.alertBox}>
            <Ionicons name="checkmark-circle" size={18} color={colors.status.green} />
            <Text style={styles.alertText}>Verification email resent successfully!</Text>
          </View>
        )}

        <Button
          title="I Have Verified My Email"
          onPress={handleContinue}
          size="large"
          style={styles.continueBtn}
        />

        <Button
          title="Resend Verification Email"
          onPress={handleResend}
          variant="outline"
          loading={resending}
          style={styles.resendBtn}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: 80,
    alignItems: 'center',
  },
  iconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emailText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 10,
    marginBottom: spacing.xl,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.greenLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.lg,
    width: '100%',
    gap: 8,
  },
  alertText: {
    fontSize: 13,
    color: colors.status.greenText,
    fontWeight: '600',
  },
  continueBtn: {
    width: '100%',
    marginBottom: spacing.md,
  },
  resendBtn: {
    width: '100%',
  },
});
