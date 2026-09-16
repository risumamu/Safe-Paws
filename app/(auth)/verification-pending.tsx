import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing, borderRadius } from '../../src/theme/colors';

export default function VerificationPendingScreen() {
  const router = useRouter();
  const { user, refreshUserProfile, logout } = useAuth();
  const [checking, setChecking] = useState(false);

  const handleRefresh = async () => {
    setChecking(true);
    try {
      const fresh = await refreshUserProfile();
      if (fresh && fresh.verificationStatus === 'approved') {
        Alert.alert('Congratulations! 🎉', 'Your application has been approved. You now have full privileged access.');
        switch (fresh.role) {
          case 'ngo':
            router.replace('/ngo/dashboard');
            break;
          case 'veterinary':
            router.replace('/veterinary/dashboard');
            break;
          case 'government':
            router.replace('/government/dashboard');
            break;
          default:
            router.replace('/(citizen)/home');
            break;
        }
      } else if (fresh && fresh.verificationStatus === 'rejected') {
        router.replace('/(auth)/account-rejected');
      } else if (fresh && fresh.verificationStatus === 'suspended') {
        router.replace('/(auth)/account-suspended');
      } else {
        Alert.alert('Status Update', 'Your documents are currently queued for verification by municipal and state authorities. Please check back shortly.');
      }
    } finally {
      setChecking(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const roleLabels: Record<string, string> = {
    ngo: 'NGO / Animal Welfare Organization',
    veterinary: 'Registered Veterinary Clinic',
    government: 'Government / Municipal Officer',
    citizen: 'Citizen',
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="hourglass-outline" size={44} color="#D97706" />
          </View>
          <Text style={styles.title}>Verification Pending</Text>
          <Text style={styles.subtitle}>
            Your {roleLabels[user?.role || 'ngo']} account is awaiting document verification.
          </Text>
        </View>

        {/* Status Callout Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeaderRow}>
            <View style={styles.pulseDot} />
            <Text style={styles.statusBadgeText}>STATUS: PENDING ADMINISTRATIVE REVIEW</Text>
          </View>
          <Text style={styles.statusDescription}>
            In accordance with Animal Welfare Board guidelines and municipal protocols, privileged access to rescue dispatch, dog medical registries, and municipal telemetry requires verified credentials.
          </Text>
        </View>

        {/* Submitted Information Summary */}
        <View style={styles.infoCard}>
          <Text style={styles.sectionHeading}>Submitted Application Details</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Applicant Name:</Text>
            <Text style={styles.detailValue}>{user?.name || 'N/A'}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Official Email:</Text>
            <Text style={styles.detailValue}>{user?.email || 'N/A'}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Role Requested:</Text>
            <Text style={[styles.detailValue, { textTransform: 'uppercase', color: colors.primaryDark }]}>
              {user?.role || 'N/A'}
            </Text>
          </View>

          {user?.organizationName ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Organization:</Text>
              <Text style={styles.detailValue}>{user.organizationName}</Text>
            </View>
          ) : null}

          {user?.ngoRegistrationNumber ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>NGO Reg. No:</Text>
              <Text style={styles.detailValue}>{user.ngoRegistrationNumber}</Text>
            </View>
          ) : null}

          {user?.licenseNumber ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>License Number:</Text>
              <Text style={styles.detailValue}>{user.licenseNumber}</Text>
            </View>
          ) : null}

          {user?.employeeId ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Government ID:</Text>
              <Text style={styles.detailValue}>{user.employeeId}</Text>
            </View>
          ) : null}

          {user?.district ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>District & State:</Text>
              <Text style={styles.detailValue}>{user.district}, {user.state || 'Tamil Nadu'}</Text>
            </View>
          ) : null}
        </View>

        {/* Verification Steps Timeline */}
        <View style={styles.timelineCard}>
          <Text style={styles.sectionHeading}>Verification Milestones</Text>

          <View style={styles.timelineStep}>
            <View style={[styles.stepIconCircle, styles.stepDone]}>
              <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Application Submitted</Text>
              <Text style={styles.stepSubtitle}>Your credentials & documents have been uploaded.</Text>
            </View>
          </View>

          <View style={styles.timelineStep}>
            <View style={[styles.stepIconCircle, styles.stepActive]}>
              <Ionicons name="sync" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Document & Registry Verification</Text>
              <Text style={styles.stepSubtitle}>Under review by municipal authorized officers.</Text>
            </View>
          </View>

          <View style={styles.timelineStep}>
            <View style={[styles.stepIconCircle, styles.stepPending]}>
              <Ionicons name="lock-closed" size={14} color={colors.textMuted} />
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Privileged Dashboard Activation</Text>
              <Text style={styles.stepSubtitle}>Direct access to management tools and rescue feeds.</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonGroup}>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={handleRefresh}
            disabled={checking}
          >
            {checking ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons name="refresh" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.refreshButtonText}>Check Approval Status</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
            <Text style={styles.logoutButtonText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: spacing.md,
  },
  statusCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: borderRadius.md,
    borderColor: '#FDE68A',
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  statusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D97706',
    marginRight: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
    letterSpacing: 0.5,
  },
  statusDescription: {
    fontSize: 13,
    color: '#92400E',
    lineHeight: 18,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
  },
  timelineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timelineStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 8,
  },
  stepIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepDone: {
    backgroundColor: colors.status.green,
  },
  stepActive: {
    backgroundColor: '#D97706',
  },
  stepPending: {
    backgroundColor: colors.surfaceAlt,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  stepSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  buttonGroup: {
    gap: spacing.sm,
  },
  refreshButton: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoutButtonText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
});
