import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius } from '../../src/theme/colors';
import { AuditLog } from '../../src/types';
import { getAuditLogs } from '../../src/services/audit/auditService';

export default function AuditLogsScreen() {
  const router = useRouter();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await getAuditLogs(100);
      setLogs(data);
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action: string) => {
    if (action.includes('APPROVED')) return colors.status.green;
    if (action.includes('REJECTED') || action.includes('SUSPENDED')) return '#DC2626';
    if (action.includes('REQUESTED')) return '#D97706';
    return colors.primary;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>System Audit Trail</Text>
          <Text style={styles.sub}>Immutable log of regulatory & administrative actions</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading audit trail records...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {logs.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="shield-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>No audit records logged yet.</Text>
            </View>
          ) : (
            logs.map((item) => (
              <View key={item.logId} style={styles.logCard}>
                <View style={styles.logTop}>
                  <View style={[styles.actionBadge, { backgroundColor: `${getActionColor(item.action)}18` }]}>
                    <Text style={[styles.actionText, { color: getActionColor(item.action) }]}>
                      {item.action}
                    </Text>
                  </View>
                  <Text style={styles.timeText}>{new Date(item.timestamp).toLocaleString()}</Text>
                </View>

                <Text style={styles.detailsText}>{item.details}</Text>

                <View style={styles.footerRow}>
                  <View style={styles.actorBadge}>
                    <Ionicons name="person-circle-outline" size={14} color={colors.textSecondary} />
                    <Text style={styles.actorText}>{item.actorName} ({item.actorRole.toUpperCase()})</Text>
                  </View>
                  <Text style={styles.targetText}>Target: {item.targetId}</Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  sub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 13,
    color: colors.textSecondary,
  },
  list: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  empty: {
    alignItems: 'center',
    padding: spacing.xl,
    marginTop: spacing.xl,
  },
  emptyText: {
    marginTop: 8,
    fontSize: 14,
    color: colors.textSecondary,
  },
  logCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  actionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  actionText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  timeText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  detailsText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
    marginBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  actorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actorText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  targetText: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
