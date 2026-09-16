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
        </View>

        <Text style={styles.title}>SafePaws</Text>
        <Text style={styles.tagline}>Safer Communities. Healthier Paws.</Text>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>AI-Powered Street Dog Welfare</Text>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Final Year Project CSE 2026</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0FDF4',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  content: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: -0.5,
    marginBottom: spacing.xs,
  },
  tagline: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  badge: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
  },
  footerText: {
    fontSize: 12,
    color: colors.textMuted,
    letterSpacing: 0.3,
  },
});
