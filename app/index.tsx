import React, { useEffect, useRef, useState, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { useAuth } from '../src/context/AuthContext';
import { SplashScreenView } from '../src/components/splash/SplashScreenView';

// Prevent native splash screen from auto-hiding before animated splash is ready
ExpoSplashScreen.preventAutoHideAsync().catch(() => {
  /* Ignored on unsupported platforms / web */
});

const MIN_SPLASH_DISPLAY_MS = 2700; // 2.7s satisfies minimum 2.5s requirement

export default function SplashScreenRoute() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [animationFinished, setAnimationFinished] = useState(false);
  const authReadyRef = useRef(false);
  const targetRouteRef = useRef<string | null>(null);

  // Hide native splash once React component renders the animated view
  useEffect(() => {
    ExpoSplashScreen.hideAsync().catch(() => {});
  }, []);

  // Compute destination based on auth state and onboarding status
  const evaluateTargetRoute = useCallback(async (): Promise<string> => {
    try {
      // 1. Check if user completed onboarding
      const onboardingDone = await AsyncStorage.getItem('@safepaws_onboarding_completed');
      if (!onboardingDone) {
        return '/onboarding';
      }

      // 2. If not logged in, go to login
      if (!user) {
        return '/(auth)/login';
      }

      // 3. Handle account verification status gating
      if (user.verificationStatus === 'suspended') {
        return '/(auth)/account-suspended';
      }
      if (user.verificationStatus === 'rejected') {
        return '/(auth)/account-rejected';
      }
      if (user.verificationStatus === 'pending' && user.role !== 'citizen') {
        return '/(auth)/verification-pending';
      }

      // 4. Role-based home screen routing
      switch (user.role) {
        case 'ngo':
          return '/ngo/dashboard';
        case 'veterinary':
          return '/veterinary/dashboard';
        case 'government':
          return '/government/dashboard';
        case 'admin':
          return '/admin/dashboard';
        case 'citizen':
        default:
          return '/(citizen)/home';
      }
    } catch (e) {
      console.warn('[SafePaws Splash] Route evaluation fallback:', e);
      return '/(auth)/login';
    }
  }, [user]);

  // Track when auth loading finishes and evaluate destination
  useEffect(() => {
    if (!isLoading) {
      authReadyRef.current = true;
      evaluateTargetRoute().then((route) => {
        targetRouteRef.current = route;
        // If the 2.5s+ animation has also completed, navigate now
        if (animationFinished) {
          router.replace(route as any);
        }
      });
    }
  }, [isLoading, evaluateTargetRoute, animationFinished, router]);

  // Handler invoked when the Hotstar-style splash animation reaches its end
  const handleAnimationComplete = () => {
    setAnimationFinished(true);

    if (authReadyRef.current && targetRouteRef.current) {
      router.replace(targetRouteRef.current as any);
    } else {
      // If auth is still loading, wait for it
      evaluateTargetRoute().then((route) => {
        router.replace(route as any);
      });
    }
  };

  return (
    <View style={styles.container}>
      <SplashScreenView
        minDuration={MIN_SPLASH_DISPLAY_MS}
        onAnimationComplete={handleAnimationComplete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1F2A',
  },
});
