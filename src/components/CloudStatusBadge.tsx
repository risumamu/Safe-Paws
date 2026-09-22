import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../theme/colors';
import { getCloudStatus, testCloudConnection, CloudStatusInfo } from '../config/firebase';
import { seedCloudDatabase, CloudSyncResult } from '../services/cloud/cloudSyncService';

interface CloudStatusBadgeProps {
  showSyncButton?: boolean;
}

export const CloudStatusBadge: React.FC<CloudStatusBadgeProps> = ({ showSyncButton = true }) => {
  const [status, setStatus] = useState<CloudStatusInfo>(getCloudStatus());
  const [syncing, setSyncing] = useState(false);
  const [connectionDetails, setConnectionDetails] = useState<string>('');

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    const res = await testCloudConnection();
    setConnectionDetails(res.message);
  };

  const handleSyncCloud = async () => {
    setSyncing(true);
    try {
      const res: CloudSyncResult = await seedCloudDatabase(false);
      Alert.alert(
        res.success ? 'Cloud Database Synced' : 'Cloud Sync Notice',
        res.message,
        [{ text: 'OK' }]
      );
      setStatus(getCloudStatus());
      await checkConnection();
    } catch (err: any) {
      Alert.alert('Sync Error', err?.message || 'Failed to sync with cloud.');
    } finally {
      setSyncing(false);
    }
  };

  const isCloud = status.isConfigured;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isCloud ? colors.secondary : colors.status.orange },
            ]}
          />
          <View>
            <Text style={styles.title}>
              {isCloud ? 'Firebase Cloud Storage & Firestore' : 'Cloud Storage: Local Fallback'}
            </Text>
            <Text style={styles.subTitle}>
              {isCloud
                ? `Project: ${status.projectId}`
                : 'Offline demo mode • Add keys to .env to connect live'}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.modePill,
            {
              backgroundColor: isCloud
                ? 'rgba(16, 185, 129, 0.16)'
                : 'rgba(245, 158, 11, 0.14)',
              borderColor: isCloud
                ? 'rgba(16, 185, 129, 0.4)'
                : 'rgba(245, 158, 11, 0.4)',
            },
          ]}
        >
          <Text
            style={[
              styles.modePillText,
              { color: isCloud ? '#34D399' : '#FBBF24' },
            ]}
          >
            {isCloud ? 'CLOUD ACTIVE' : 'OFFLINE MODE'}
          </Text>
        </View>
      </View>

      {/* Cloud Features Breakdown */}
      <View style={styles.featureGrid}>
        <View style={styles.featureItem}>
          <Ionicons
            name="cloud-upload"
            size={14}
            color={isCloud ? colors.primaryLight : colors.textMuted}
          />
          <Text style={styles.featureText}>Photo Storage</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons
            name="server"
            size={14}
            color={isCloud ? colors.secondary : colors.textMuted}
          />
          <Text style={styles.featureText}>Live Reports Sync</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons
            name="people"
            size={14}
            color={isCloud ? colors.accentSapphire : colors.textMuted}
          />
          <Text style={styles.featureText}>Shared Auth</Text>
        </View>
      </View>

      {/* Cloud Seeder / Sync Action */}
      {showSyncButton && (
        <TouchableOpacity
          style={styles.syncButton}
          onPress={handleSyncCloud}
          disabled={syncing}
          activeOpacity={0.85}
        >
          {syncing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="sync" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.syncButtonText}>
                {isCloud ? 'Sync Cloud Database & Dogs' : 'Check Cloud Connection'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    marginBottom: spacing.base,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subTitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  modePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  modePillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  featureGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 4,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featureText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: borderRadius.md,
    paddingVertical: 8,
    marginTop: spacing.sm,
  },
  syncButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
