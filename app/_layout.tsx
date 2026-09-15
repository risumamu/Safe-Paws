import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/context/AuthContext';
import { ReportDraftProvider } from '../src/context/ReportDraftContext';
import { colors } from '../src/theme/colors';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ReportDraftProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)/register" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)/forgot-password" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)/verify-email" options={{ headerShown: false }} />
            <Stack.Screen name="(citizen)" options={{ headerShown: false }} />
            <Stack.Screen name="qr-scanner" options={{ headerShown: false, presentation: 'modal' }} />
            <Stack.Screen name="dog/[id]" options={{ headerShown: false }} />
            <Stack.Screen name="adoption" options={{ headerShown: false }} />
            <Stack.Screen name="vaccination" options={{ headerShown: false }} />
            <Stack.Screen name="report" options={{ headerShown: false }} />
            <Stack.Screen name="emergency/bite-report" options={{ headerShown: false }} />
            <Stack.Screen name="ngo" options={{ headerShown: false }} />
            <Stack.Screen name="veterinary" options={{ headerShown: false }} />
            <Stack.Screen name="government" options={{ headerShown: false }} />
            <Stack.Screen name="admin" options={{ headerShown: false }} />
          </Stack>
        </ReportDraftProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
