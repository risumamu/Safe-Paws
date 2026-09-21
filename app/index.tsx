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
          <Ionicons name="paw" size={68} color={colors.primary} />
          <View style={styles.palmPill}>
            <Text style={styles.palmEmoji}>🌴</Text>
          </View>
        </View>

        <Text style={styles.title}>SafePaws</Text>
        <Text style={styles.viceCitySubtitle}>VICE CITY 1986</Text>
        <Text style={styles.tagline}>Safer Streets • Neon Paws • Smart Rescue</Text>

        <View style={styles.badge}>
          <Ionicons name="flash" size={14} color={colors.secondary} style={{ marginRight: 6 }} />
          <Text style={styles.badgeText}>AI-Powered Animal Welfare Platform</Text>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Final Year CSE Project 2026 • Vice City Edition</Text>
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
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 10,
    marginBottom: spacing.lg,
    position: 'relative',
  },
  palmPill: {
    position: 'absolute',
    bottom: -6,
    right: -6,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1.5,
    borderColor: colors.secondary,
    borderRadius: 14,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  palmEmoji: {
    fontSize: 16,
  },
  title: {
    fontSize: 40,
    fontWeight: '900',
    color: colors.primary,
    letterSpacing: 1,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(255, 42, 133, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  viceCitySubtitle: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.secondary,
    letterSpacing: 4,
    marginTop: 2,
    marginBottom: spacing.xs,
    textShadowColor: 'rgba(0, 240, 255, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  tagline: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 42, 133, 0.15)',
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
  },
  footerText: {
    fontSize: 11,
    color: colors.textMuted,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
