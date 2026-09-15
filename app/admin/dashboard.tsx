import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';

interface PendingOrg {
  id: string;
  name: string;
  type: 'NGO' | 'Veterinary';
  regNumber: string;
  email: string;
  appliedDate: string;
}

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { user, switchRole } = useAuth();

  const [pendingApprovals, setPendingApprovals] = useState<PendingOrg[]>([
    {
      id: 'p-1',
      name: 'Animal Welfare Trust Chennai',
      type: 'NGO',
      regNumber: 'NGO-TN-2024-1092',
      email: 'contact@awtc.org',
      appliedDate: '2026-09-12',
    },
    {
      id: 'p-2',
      name: 'Dr. Rajesh Kannan, MVSc',
      type: 'Veterinary',
      regNumber: 'VET-TN-9921',
      email: 'dr.rajesh@clinic.vet',
      appliedDate: '2026-09-14',
    },
  ]);

  const handleApprove = (id: string, name: string) => {
    setPendingApprovals((prev) => prev.filter((p) => p.id !== id));
    Alert.alert('Account Approved', `${name} has been granted privileged access.`);
  };

  const handleReject = (id: string, name: string) => {
    setPendingApprovals((prev) => prev.filter((p) => p.id !== id));
    Alert.alert('Application Rejected', `Registration for ${name} has been rejected.`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.topTitle}>SafePaws System Administration</Text>
          <Text style={styles.topSubtitle}>Role Approvals & System Security Control</Text>
        </View>

        <TouchableOpacity
          style={styles.switchBtn}
          onPress={() => {
            switchRole('citizen');
            router.replace('/(citizen)/home');
          }}
        >
          <Ionicons name="repeat" size={14} color={colors.primary} />
          <Text style={styles.switchText}>Citizen</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* System Health */}
        <View style={styles.healthBanner}>
          <Ionicons name="shield-checkmark" size={24} color={colors.status.green} />
          <View style={styles.healthText}>
            <Text style={styles.healthTitle}>All SafePaws Services Operational</Text>
            <Text style={styles.healthSubtitle}>
              Firebase Auth • Firestore • Storage • AI Pre-Triage Active
            </Text>
          </View>
        </View>

        {/* Pending Approvals */}
        <Text style={styles.sectionTitle}>
          Pending Privileged User Approvals ({pendingApprovals.length})
        </Text>

        {pendingApprovals.map((org) => (
          <View key={org.id} style={styles.approvalCard}>
            <View style={styles.approvalTop}>
              <View>
                <Text style={styles.orgName}>{org.name}</Text>
                <Text style={styles.orgReg}>Reg / License: {org.regNumber}</Text>
                <Text style={styles.orgEmail}>{org.email}</Text>
              </View>
              <View style={styles.typeBadge}>
                <Text style={styles.typeBadgeText}>{org.type}</Text>
              </View>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.rejectBtn}
                onPress={() => handleReject(org.id, org.name)}
              >
                <Text style={styles.rejectBtnText}>Reject</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.approveBtn}
                onPress={() => handleApprove(org.id, org.name)}
              >
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                <Text style={styles.approveBtnText}>Approve Account</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {pendingApprovals.length === 0 && (
          <View style={styles.allClearCard}>
            <Ionicons name="checkmark-done-circle" size={36} color={colors.status.green} />
            <Text style={styles.allClearText}>All pending practitioner requests verified.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: 48,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  topSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  switchText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  content: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  healthBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.greenLight,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 12,
    marginBottom: spacing.lg,
  },
  healthText: {
    flex: 1,
  },
  healthTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.status.greenText,
  },
  healthSubtitle: {
    fontSize: 11,
    color: colors.status.greenText,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  approvalCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  approvalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  orgName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  orgReg: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  orgEmail: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  typeBadge: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  rejectBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rejectBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
  },
  approveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  allClearCard: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  allClearText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
});
