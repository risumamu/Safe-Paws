import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { colors, spacing } from '../src/theme/colors';

export default function SplashScreen() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
    ]).start();

    const checkNavigation = async () => {
      if (isLoading) return;

      try {
        // 1. Check if user completed onboarding
        const onboardingDone = await AsyncStorage.getItem('@safepaws_onboarding_completed');
        if (!onboardingDone) {
          router.replace('/onboarding');
          return;
        }

        // 2. If no user, go to login
        if (!user) {
          router.replace('/(auth)/login');
          return;
        }

        // 3. Handle account status system
        if (user.verificationStatus === 'suspended') {
          router.replace('/(auth)/account-suspended');
          return;
        }
        if (user.verificationStatus === 'rejected') {
          router.replace('/(auth)/account-rejected');
          return;
        }
        if (user.verificationStatus === 'pending' && user.role !== 'citizen') {
          router.replace('/(auth)/verification-pending');
          return;
        }

        // 4. Approved dashboard routing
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
      } catch (e) {
        console.warn('Splash navigation error:', e);
        router.replace('/(auth)/login');
      }
    };

    const timer = setTimeout(checkNavigation, 1400);
    return () => clearTimeout(timer);
  }, [user, isLoading]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <View style={styles.iconCircle}>
          <Ionicons name="paw" size={64} color={colors.primary} />
          <View style={styles.dogBadge}>
            <Text style={styles.dogEmoji}>🐶</Text>
          </View>
        </View>

        <Text style={styles.title}>SafePaws</Text>
        <Text style={styles.tagline}>Every Bark Deserves a Safe Tomorrow</Text>

        <View style={styles.badge}>
          <Ionicons name="shield-checkmark" size={15} color={colors.primaryDark} style={{ marginRight: 6 }} />
          <Text style={styles.badgeText}>AI-Powered Street Dog Welfare & Safety</Text>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>CSE Final Year Project 2026 • Dog Welfare Edition</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  content: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(18, 24, 38, 0.85)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 8,
    marginBottom: spacing.lg,
    position: 'relative',
  },
  dogBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 18,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  dogEmoji: {
    fontSize: 18,
  },
  title: {
    fontSize: 38,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryMuted,
    borderWidth: 1.2,
    borderColor: 'rgba(99, 102, 241, 0.4)',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryLight,
    letterSpacing: 0.2,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
  },
  footerText: {
    fontSize: 12,
    color: colors.textMuted,
    letterSpacing: 0.3,
    fontWeight: '600',
  },
});
