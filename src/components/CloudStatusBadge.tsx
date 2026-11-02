import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../theme/colors';
import { getCloudStatus, CloudStatusInfo } from '../config/firebase';
import { seedCloudDatabase, CloudSyncResult } from '../services/cloud/cloudSyncService';
import { isCloudAIConfigured, isCloudStorageConfigured } from '../services/cloud/cloudConfig';
import { CloudSettingsModal } from './CloudSettingsModal';

interface CloudStatusBadgeProps {
  showSyncButton?: boolean;
}

export const CloudStatusBadge: React.FC<CloudStatusBadgeProps> = ({ showSyncButton = true }) => {
  const [status, setStatus] = useState<CloudStatusInfo>(getCloudStatus());
  const [syncing, setSyncing] = useState(false);
  const [hasCloudAI, setHasCloudAI] = useState(false);
  const [hasFreeStorage, setHasFreeStorage] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    refreshCloudState();
  }, []);

  const refreshCloudState = async () => {
    setStatus(getCloudStatus());
    const aiReady = await isCloudAIConfigured();
    const storageReady = await isCloudStorageConfigured();
    setHasCloudAI(aiReady);
    setHasFreeStorage(storageReady);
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
      await refreshCloudState();
    } catch (err: any) {
      Alert.alert('Sync Error', err?.message || 'Failed to sync with cloud.');
    } finally {
      setSyncing(false);
    }
  };

  const isConnected = status.isConfigured || hasCloudAI || hasFreeStorage;

  return (
    <>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isConnected ? colors.secondary : colors.status.orange },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {isConnected ? 'Cloud Services Connected' : 'Free Cloud Setup Available'}
              </Text>
              <Text style={styles.subTitle} numberOfLines={1}>
                {hasCloudAI
                  ? 'Gemini Cloud Vision AI Active • 100% Breed Accuracy'
                  : 'Connect free Gemini AI & Cloud Storage in 1 click'}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.modePill,
              {
                backgroundColor: isConnected
                  ? 'rgba(16, 185, 129, 0.16)'
                  : 'rgba(245, 158, 11, 0.14)',
                borderColor: isConnected
                  ? 'rgba(16, 185, 129, 0.4)'
                  : 'rgba(245, 158, 11, 0.4)',
              },
            ]}
          >
            <Text
              style={[
                styles.modePillText,
                { color: isConnected ? '#34D399' : '#FBBF24' },
              ]}
            >
              {isConnected ? 'CLOUD READY' : 'LOCAL MODE'}
            </Text>
          </View>
        </View>

        {/* Cloud Features Breakdown */}
        <View style={styles.featureGrid}>
          <View style={styles.featureItem}>
            <Ionicons
              name="sparkles"
              size={13}
              color={hasCloudAI ? '#34D399' : colors.textMuted}
            />
            <Text style={[styles.featureText, hasCloudAI && styles.featureTextActive]}>
              {hasCloudAI ? 'Gemini AI Vision' : 'Local AI Model'}
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons
              name="cloud-upload"
              size={13}
              color={hasFreeStorage || status.isConfigured ? colors.primaryLight : colors.textMuted}
            />
            <Text style={[styles.featureText, (hasFreeStorage || status.isConfigured) && styles.featureTextActive]}>
              {hasFreeStorage ? 'Free Storage' : 'Device Storage'}
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons
              name="server"
              size={13}
              color={status.isConfigured ? colors.secondary : colors.textMuted}
            />
            <Text style={[styles.featureText, status.isConfigured && styles.featureTextActive]}>
              {status.isConfigured ? 'Firestore' : 'AsyncStore'}
            </Text>
          </View>
        </View>

        {/* Buttons Row */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.configureBtn}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="settings-outline" size={14} color="#93C5FD" style={{ marginRight: 5 }} />
            <Text style={styles.configureBtnText}>Configure Cloud & AI Keys</Text>
          </TouchableOpacity>

          {showSyncButton && status.isConfigured && (
            <TouchableOpacity
              style={styles.syncButton}
              onPress={handleSyncCloud}
              disabled={syncing}
              activeOpacity={0.85}
            >
              {syncing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="sync" size={14} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      <CloudSettingsModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSaved={refreshCloudState}
      />
    </>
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
    color: colors.textMuted,
    fontWeight: '600',
  },
  featureTextActive: {
    color: '#E2E8F0',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.xs,
  },
  configureBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30, 58, 138, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.35)',
    borderRadius: borderRadius.md,
    paddingVertical: 8,
  },
  configureBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#93C5FD',
  },
  syncButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(99, 102, 241, 0.85)',
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
