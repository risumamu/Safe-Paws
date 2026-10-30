import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { AdoptionApplication } from '../../src/types';
import { getUserAdoptionApplications } from '../../src/services/adoption/adoptionService';
import { formatDate } from '../../src/utils/formatters';

export default function MyAdoptionApplicationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [applications, setApplications] = useState<AdoptionApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadApps = async () => {
    try {
      const data = await getUserAdoptionApplications(user?.uid || 'demo-citizen-1');
      setApplications(data);
    } catch (e) {
      console.warn('Error loading user applications:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApps();
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadApps();
    setRefreshing(false);
  };

  const getStatusBadge = (status: AdoptionApplication['status']) => {
    switch (status) {
      case 'approved':
      case 'completed':
        return { label: 'ADOPTION APPROVED ✓', bg: colors.primaryMuted, text: colors.primary, icon: 'checkmark-circle' };
      case 'home_visit_scheduled':
        return { label: 'HOME VISIT SCHEDULED', bg: 'rgba(56, 189, 248, 0.16)', text: colors.secondary, icon: 'home' };
      case 'under_review':
        return { label: 'SHELTER REVIEW IN PROGRESS', bg: 'rgba(167, 139, 250, 0.16)', text: colors.accentAmethyst, icon: 'time-outline' };
      case 'rejected':
        return { label: 'APPLICATION DECLINED', bg: 'rgba(255, 107, 107, 0.16)', text: colors.status.red, icon: 'close-circle' };
      case 'pending':
      default:
        return { label: 'SUBMITTED (WAITING TRIAGE)', bg: 'rgba(245, 158, 11, 0.16)', text: colors.status.orange, icon: 'hourglass-outline' };
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>My Adoption Applications</Text>
        <TouchableOpacity onPress={() => router.push('/adoption')} style={styles.newAppBtn}>
          <Ionicons name="add" size={18} color="#08131F" />
          <Text style={styles.newAppText}>Apply</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={applications}
        keyExtractor={(item) => item.applicationId}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="heart-dislike-outline" size={42} color={colors.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No Applications Yet</Text>
            <Text style={styles.emptySub}>
              You have not submitted any companion dog adoption requests yet. Browse verified rescued dogs and apply today!
            </Text>
            <TouchableOpacity style={styles.browseBtn} onPress={() => router.push('/adoption')}>
              <Text style={styles.browseBtnText}>Explore Adoptable Dogs</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => {
          const badge = getStatusBadge(item.status);
          return (
            <View style={styles.appCard}>
              {/* Header Row */}
              <View style={styles.appCardHeader}>
                <View style={styles.appIdGroup}>
                  <Text style={styles.appId}>{item.applicationId}</Text>
                  <Text style={styles.appDate}>{formatDate(item.createdAt)}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: badge.bg, borderColor: `${badge.text}44` }]}>
                  <Ionicons name={badge.icon as any} size={13} color={badge.text} />
                  <Text style={[styles.statusBadgeText, { color: badge.text }]}>{badge.label}</Text>
                </View>
              </View>

              {/* Dog Row */}
              <View style={styles.dogRow}>
                {item.dogPhotoUrl ? (
                  <Image source={{ uri: item.dogPhotoUrl }} style={styles.dogThumbnail} />
                ) : (
                  <View style={styles.dogThumbnailFallback}>
                    <Ionicons name="paw" size={24} color={colors.primary} />
                  </View>
                )}
                <View style={styles.dogInfo}>
                  <Text style={styles.dogName}>🐕 {item.dogName}</Text>
                  <Text style={styles.dogTag}>Dog Tag ID: {item.dogId}</Text>
                  <Text style={styles.residenceType}>
                    📍 {item.homeType.replace('_', ' ').toUpperCase()} • {item.city || 'Chennai'}
                  </Text>
                </View>
              </View>

              {/* Verified Citizen Details Bar */}
              <View style={styles.verificationBar}>
                <View style={styles.verifyChip}>
                  <Ionicons name="shield-checkmark" size={13} color={colors.primary} />
                  <Text style={styles.verifyChipText}>
                    {item.citizenGovtIdType ? item.citizenGovtIdType.toUpperCase() : 'GOVT ID'} VERIFIED
                  </Text>
                </View>
                <View style={styles.verifyChip}>
                  <Ionicons name="call" size={13} color={colors.primary} />
                  <Text style={styles.verifyChipText}>
                    {item.isPhoneVerified ? 'PHONE OTP VERIFIED' : 'PHONE PROVIDED'}
                  </Text>
                </View>
              </View>

              {/* Home Visit Notification Box */}
              {item.status === 'home_visit_scheduled' && (
                <View style={styles.visitNoticeBox}>
                  <Ionicons name="calendar-outline" size={20} color={colors.secondary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.visitNoticeTitle}>Home Verification Visit Scheduled</Text>
                    <Text style={styles.visitNoticeSub}>
                      Date: {item.homeVisitDate ? formatDate(item.homeVisitDate) : item.preferredVisitDate}
                      {item.preferredVisitTimeSlot ? ` (${item.preferredVisitTimeSlot})` : ''}
                    </Text>
                  </View>
                </View>
              )}

              {/* Reviewer / NGO Notes */}
              {item.reviewerNotes && (
                <View style={styles.notesBox}>
                  <Text style={styles.notesTitle}>Shelter Coordinator Notes:</Text>
                  <Text style={styles.notesText}>{item.reviewerNotes}</Text>
                </View>
              )}

              {/* Motivation quote */}
              <Text style={styles.reasonText} numberOfLines={2}>
                "{item.reason}"
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08131F',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingTop: 48,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: spacing.xs,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  newAppBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
  },
  newAppText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08131F',
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  appCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  appCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  appIdGroup: {
    flex: 1,
  },
  appId: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  appDate: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  dogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: spacing.xs,
  },
  dogThumbnail: {
    width: 58,
    height: 58,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceSubtle,
  },
  dogThumbnailFallback: {
    width: 58,
    height: 58,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dogInfo: {
    flex: 1,
  },
  dogName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dogTag: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  residenceType: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  verificationBar: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
  },
  verifyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  verifyChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  visitNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  visitNoticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
  },
  visitNoticeSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  notesBox: {
    backgroundColor: colors.surfaceSubtle,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    padding: spacing.sm,
    borderRadius: 4,
    marginTop: spacing.sm,
  },
  notesTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
  },
  notesText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  reasonText: {
    fontSize: 11,
    color: colors.textMuted,
    fontStyle: 'italic',
    marginTop: spacing.sm,
    lineHeight: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: spacing.lg,
  },
  emptyIconBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: spacing.lg,
  },
  browseBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
  },
  browseBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#08131F',
  },
});
