import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { Button } from '../../src/components/Button';

export default function ReportSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ reportId?: string; address?: string }>();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="checkmark-sharp" size={48} color="#FFFFFF" />
        </View>

        <Text style={styles.title}>Report Submitted!</Text>
        <Text style={styles.subtitle}>
          Your report has been securely registered in the SafePaws network. Responders in your area have been alerted.
        </Text>

        <View style={styles.idContainer}>
          <Text style={styles.idLabel}>OFFICIAL REPORT ID</Text>
          <Text style={styles.idValue}>{params.reportId || 'SP-2026-0001'}</Text>
        </View>

        <View style={styles.timelineHint}>
          <Ionicons name="time-outline" size={18} color={colors.primary} />
          <Text style={styles.timelineHintText}>
            You can track real-time rescue progress and status transitions in My Reports.
          </Text>
        </View>

        <Button
          title="View My Reports"
          onPress={() => router.replace('/(citizen)/reports')}
          size="large"
          style={styles.actionBtn}
        />

        <Button
          title="Return to Home"
          onPress={() => router.replace('/(citizen)/home')}
          variant="outline"
          size="medium"
          style={styles.homeBtn}
        />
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
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 380,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.base,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  idContainer: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.lg,
    width: '100%',
  },
  idLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
    letterSpacing: 1,
  },
  idValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 4,
  },
  timelineHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primaryMuted,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xl,
  },
  timelineHintText: {
    flex: 1,
    fontSize: 12,
    color: colors.primaryDark,
    lineHeight: 16,
  },
  actionBtn: {
    width: '100%',
    marginBottom: spacing.sm,
  },
  homeBtn: {
    width: '100%',
  },
});
