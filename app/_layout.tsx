import React, { useEffect } from 'react';
import { Stack, useSegments, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { ReportDraftProvider } from '../src/context/ReportDraftContext';
import { colors } from '../src/theme/colors';

function RouteGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const firstSegment = segments[0] as string | undefined;

    // Public / Entry routes
    const isPublicRoute =
      !firstSegment ||
      firstSegment === 'index' ||
      firstSegment === 'onboarding' ||
      firstSegment === '(auth)';

    if (!user) {
      if (!isPublicRoute) {
        router.replace('/(auth)/login');
      }
      return;
    }

    // Account Status Gating
    if (user.verificationStatus === 'suspended') {
      const fullPath = segments.join('/');
      if (fullPath !== '(auth)/account-suspended') {
        router.replace('/(auth)/account-suspended');
      }
      return;
    }

    if (user.verificationStatus === 'rejected') {
      const fullPath = segments.join('/');
      if (fullPath !== '(auth)/account-rejected') {
        router.replace('/(auth)/account-rejected');
      }
      return;
    }

    if (user.verificationStatus === 'pending' && user.role !== 'citizen') {
      const fullPath = segments.join('/');
      if (fullPath !== '(auth)/verification-pending') {
        router.replace('/(auth)/verification-pending');
      }
      return;
    }

    // Role-Based Access Control (RBAC)
    if (firstSegment === 'ngo' && user.role !== 'ngo' && user.role !== 'admin') {
      router.replace('/(citizen)/home');
      return;
    }

    if (firstSegment === 'veterinary' && user.role !== 'veterinary' && user.role !== 'admin') {
      router.replace('/(citizen)/home');
      return;
    }

    if (firstSegment === 'government' && user.role !== 'government' && user.role !== 'admin') {
      router.replace('/(citizen)/home');
      return;
    }

    if (firstSegment === 'admin' && user.role !== 'admin' && user.role !== 'government') {
      router.replace('/(citizen)/home');
      return;
    }
  }, [user, isLoading, segments]);

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ReportDraftProvider>
          <StatusBar style="light" />
          <RouteGuard>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="onboarding" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)/register" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)/forgot-password" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)/verify-email" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)/verification-pending" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)/account-rejected" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)/account-suspended" options={{ headerShown: false }} />
              <Stack.Screen name="(citizen)" options={{ headerShown: false }} />
              <Stack.Screen name="qr-scanner" options={{ headerShown: false, presentation: 'modal' }} />
              <Stack.Screen name="dog/[id]" options={{ headerShown: false }} />
              <Stack.Screen name="adoption" options={{ headerShown: false }} />
              <Stack.Screen name="vaccination" options={{ headerShown: false }} />
              <Stack.Screen name="report" options={{ headerShown: false }} />
              <Stack.Screen name="ai-dog-analysis" options={{ headerShown: false }} />
              <Stack.Screen name="emergency/bite-report" options={{ headerShown: false }} />
              <Stack.Screen name="safety/index" options={{ headerShown: false }} />
              <Stack.Screen name="search/index" options={{ headerShown: false }} />
              <Stack.Screen name="ngo" options={{ headerShown: false }} />
              <Stack.Screen name="veterinary" options={{ headerShown: false }} />
              <Stack.Screen name="government" options={{ headerShown: false }} />
              <Stack.Screen name="admin" options={{ headerShown: false }} />
            </Stack>
          </RouteGuard>
        </ReportDraftProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
