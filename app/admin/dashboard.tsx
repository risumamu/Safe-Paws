import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { getVerificationRequests } from '../../src/services/verification/verificationService';
import { getAuditLogs } from '../../src/services/audit/auditService';
import { VerificationRequest, AuditLog } from '../../src/types';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { user, switchDemoProfile, logout } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    loadAdminStats();
  }, []);

  const loadAdminStats = async () => {
    try {
      const [reqs, logs] = await Promise.all([
        getVerificationRequests('pending'),
        getAuditLogs(5),
      ]);
      setPendingCount(reqs.length);
      setRecentLogs(logs);
    } catch (e) {
      console.warn('Admin stats error:', e);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.topTitle}>SafePaws System Administration</Text>
          <Text style={styles.topSubtitle}>Verification Authority & Platform Security</Text>
        </View>

        <TouchableOpacity
          style={styles.switchBtn}
          onPress={() => {
            switchDemoProfile('citizen_approved');
            router.replace('/(citizen)/home');
          }}
        >
          <Ionicons name="repeat" size={14} color={colors.primary} />
          <Text style={styles.switchText}>Citizen View</Text>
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

        {/* Core Administrative Consoles */}
        <Text style={styles.sectionTitle}>Verification & Regulatory Control</Text>

        <TouchableOpacity
          style={styles.actionBanner}
          onPress={() => router.push('/admin/verification')}
          activeOpacity={0.88}
        >
          <View style={styles.actionIconBox}>
            <Ionicons name="shield-half" size={26} color="#B45309" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.actionBannerTitle}>Verification Console</Text>
              {pendingCount > 0 && (
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingBadgeText}>{pendingCount} PENDING</Text>
                </View>
              )}
            </View>
            <Text style={styles.actionBannerSub}>
              Review, approve, reject, or suspend NGO, Veterinary & Government credentials.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBanner, { borderColor: '#E2E8F0', marginTop: spacing.sm }]}
          onPress={() => router.push('/qr-scanner')}
          activeOpacity={0.88}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#FEF3C7' }]}>
            <Ionicons name="qr-code" size={26} color="#D97706" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.actionBannerTitle}>Ear Tag Scanner & Registry</Text>
            <Text style={styles.actionBannerSub}>
              Scan canine QR tags, verify national ID registry, audit tag history & replace tags.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBanner, { borderColor: '#E2E8F0', marginTop: spacing.sm }]}
          onPress={() => router.push('/admin/audit-logs')}
          activeOpacity={0.88}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#F1F5F9' }]}>
            <Ionicons name="receipt-outline" size={26} color="#475569" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.actionBannerTitle}>System Audit Trail</Text>
            <Text style={styles.actionBannerSub}>
              Inspect cryptographic timeline of status approvals, rejections, and suspensions.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Recent Audit Logs */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Recent Administrative Actions</Text>
          <TouchableOpacity onPress={() => router.push('/admin/audit-logs')}>
            <Text style={styles.seeAllText}>View All Logs →</Text>
          </TouchableOpacity>
        </View>

        {recentLogs.map((log) => (
          <View key={log.logId} style={styles.logCard}>
            <View style={styles.logHeader}>
              <Text style={styles.logAction}>{log.action}</Text>
              <Text style={styles.logTime}>{new Date(log.timestamp).toLocaleTimeString()}</Text>
            </View>
            <Text style={styles.logDetails}>{log.details}</Text>
            <Text style={styles.logActor}>By: {log.actorName} ({log.actorRole.toUpperCase()})</Text>
          </View>
        ))}

        {/* Sign Out */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={async () => {
            await logout();
            router.replace('/(auth)/login');
          }}
        >
          <Ionicons name="log-out-outline" size={18} color="#DC2626" style={{ marginRight: 6 }} />
          <Text style={styles.logoutBtnText}>Sign Out Administrator</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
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
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  healthBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: borderRadius.md,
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
    color: '#15803D',
  },
  healthSubtitle: {
    fontSize: 11,
    color: '#166534',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  actionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: spacing.md,
    gap: 12,
  },
  actionIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  pendingBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  pendingBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  actionBannerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  logCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  logAction: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  logTime: {
    fontSize: 10,
    color: colors.textMuted,
  },
  logDetails: {
    fontSize: 12,
    color: colors.text,
    marginVertical: 2,
  },
  logActor: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingVertical: 12,
    marginTop: spacing.xl,
  },
  logoutBtnText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '700',
  },
});
