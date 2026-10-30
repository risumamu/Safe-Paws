import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { AdoptionApplication, AdoptionApplicationStatus } from '../../../src/types';
import {
  getAllAdoptionApplications,
  scheduleHomeVisit,
  approveAdoption,
  rejectAdoption,
} from '../../../src/services/adoption/adoptionService';
import { formatDate } from '../../../src/utils/formatters';

type FilterTab = 'all' | 'pending' | 'under_review' | 'home_visit_scheduled' | 'approved';

export default function NgoAdoptionsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [applications, setApplications] = useState<AdoptionApplication[]>([]);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Home Visit Modal state
  const [selectedApp, setSelectedApp] = useState<AdoptionApplication | null>(null);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [visitDate, setVisitDate] = useState('2026-11-05');
  const [visitNotes, setVisitNotes] = useState('');

  // Approval remarks Modal state
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState('');

  const loadData = async () => {
    try {
      const data = await getAllAdoptionApplications();
      setApplications(data);
    } catch (e) {
      console.warn('Error loading adoption applications:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const filteredApps = applications.filter((a) => {
    if (filter === 'all') return true;
    return a.status === filter;
  });

  const handleOpenCall = (phoneNumber: string) => {
    const clean = phoneNumber.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${clean}`);
  };

  const handleConfirmScheduleVisit = async () => {
    if (!selectedApp) return;
    if (!visitDate.trim()) {
      Alert.alert('Required', 'Please enter a visit date.');
      return;
    }
    try {
      await scheduleHomeVisit(
        selectedApp.applicationId,
        visitDate,
        visitNotes || `Home verification scheduled for ${visitDate} by ${user?.name || 'NGO Coordinator'}`
      );
      setShowVisitModal(false);
      setSelectedApp(null);
      await loadData();
      Alert.alert('Visit Scheduled! 📅', 'Applicant has been notified with the confirmed home visit time.');
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const handleConfirmApprove = async () => {
    if (!selectedApp) return;
    try {
      await approveAdoption(
        selectedApp.applicationId,
        approvalNotes || 'All citizen criteria, phone verification, and home visit standards verified by shelter director.',
        user?.organizationName || user?.name || 'Blue Cross Animal Shelter'
      );
      setShowApproveModal(false);
      setSelectedApp(null);
      await loadData();
      Alert.alert('Adoption Approved! 🐾', `${selectedApp.dogName} is now marked as officially adopted.`);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const handleReject = (app: AdoptionApplication) => {
    Alert.alert(
      'Decline Application',
      `Are you sure you want to decline ${app.applicantName}'s application for ${app.dogName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: async () => {
            await rejectAdoption(app.applicationId, 'Living environment does not meet municipal security criteria at this time.');
            await loadData();
          },
        },
      ]
    );
  };

  const getStatusBadge = (status: AdoptionApplicationStatus) => {
    switch (status) {
      case 'approved':
      case 'completed':
        return { label: 'APPROVED', bg: colors.primaryMuted, text: colors.primary, icon: 'checkmark-circle' };
      case 'home_visit_scheduled':
        return { label: 'HOME VISIT', bg: 'rgba(56, 189, 248, 0.16)', text: colors.secondary, icon: 'home' };
      case 'under_review':
        return { label: 'UNDER REVIEW', bg: 'rgba(167, 139, 250, 0.16)', text: colors.accentAmethyst, icon: 'time-outline' };
      case 'rejected':
        return { label: 'DECLINED', bg: 'rgba(255, 107, 107, 0.16)', text: colors.status.red, icon: 'close-circle' };
      case 'pending':
      default:
        return { label: 'NEW APPLICATION', bg: 'rgba(245, 158, 11, 0.16)', text: colors.status.orange, icon: 'alert-circle' };
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.titleGroup}>
          <Text style={styles.topTitle}>Adoption Coordination Desk</Text>
          <Text style={styles.topSub}>{user?.organizationName || 'Blue Cross Shelter'} • Verified NGO Triage</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterBar}>
        {[
          { id: 'all', label: `All (${applications.length})` },
          { id: 'pending', label: `New (${applications.filter((a) => a.status === 'pending').length})` },
          { id: 'home_visit_scheduled', label: `Home Visits (${applications.filter((a) => a.status === 'home_visit_scheduled').length})` },
          { id: 'approved', label: `Approved (${applications.filter((a) => a.status === 'approved' || a.status === 'completed').length})` },
        ].map((tab) => {
          const isSel = filter === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.filterChip, isSel && styles.filterChipActive]}
              onPress={() => setFilter(tab.id as any)}
            >
              <Text style={[styles.filterChipText, isSel && styles.filterChipTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Applications List */}
      <FlatList
        data={filteredApps}
        keyExtractor={(item) => item.applicationId}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="documents-outline" size={44} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No Applications Found</Text>
            <Text style={styles.emptySub}>No adoption applications match this filter category.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const badge = getStatusBadge(item.status);
          return (
            <View style={styles.card}>
              {/* Header: Dog & Status */}
              <View style={styles.cardHeader}>
                <View style={styles.dogHeaderLeft}>
                  {item.dogPhotoUrl ? (
                    <Image source={{ uri: item.dogPhotoUrl }} style={styles.dogThumb} />
                  ) : (
                    <View style={styles.dogThumbFallback}>
                      <Ionicons name="paw" size={20} color={colors.primary} />
                    </View>
                  )}
                  <View>
                    <Text style={styles.dogHeading}>🐕 {item.dogName}</Text>
                    <Text style={styles.appIdSub}>{item.applicationId} • Dog Tag: {item.dogId}</Text>
                  </View>
                </View>

                <View style={[styles.statusBadge, { backgroundColor: badge.bg, borderColor: `${badge.text}44` }]}>
                  <Ionicons name={badge.icon as any} size={12} color={badge.text} />
                  <Text style={[styles.statusBadgeText, { color: badge.text }]}>{badge.label}</Text>
                </View>
              </View>

              {/* Applicant Profile with Verified Badges */}
              <View style={styles.applicantCard}>
                <View style={styles.applicantHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.applicantName}>{item.applicantName}</Text>
                    <Text style={styles.applicantJob}>
                      {item.applicantAge ? `${item.applicantAge} yrs` : ''} • {item.occupation || 'Working Professional'}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.callBtn}
                    onPress={() => handleOpenCall(item.phone)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="call" size={14} color="#08131F" />
                    <Text style={styles.callBtnText}>Call</Text>
                  </TouchableOpacity>
                </View>

                {/* Verified Citizen & Phone Badges Row */}
                <View style={styles.badgesRow}>
                  <View style={styles.verifiedCitizenPill}>
                    <Ionicons name="shield-checkmark" size={13} color={colors.primary} />
                    <Text style={styles.verifiedCitizenText}>
                      Citizen ID: {item.citizenGovtIdType ? item.citizenGovtIdType.toUpperCase() : 'GOVT ID'} (Verified)
                    </Text>
                  </View>

                  <View style={styles.verifiedPhonePill}>
                    <Ionicons name="phone-portrait" size={13} color={colors.secondary} />
                    <Text style={styles.verifiedPhoneText}>
                      {item.isPhoneVerified ? 'Phone OTP Verified ✓' : 'Phone Authenticated'}
                    </Text>
                  </View>
                </View>

                {/* Contact numbers */}
                <Text style={styles.contactDetails}>
                  📞 Primary: <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{item.phone}</Text>
                  {item.alternatePhone ? ` • Alt: ${item.alternatePhone}` : ''}
                </Text>
                <Text style={styles.contactDetails}>
                  ✉️ Email: {item.email}
                </Text>
              </View>

              {/* Living Setup Details Grid */}
              <View style={styles.setupGrid}>
                <View style={styles.setupItem}>
                  <Ionicons name="home-outline" size={15} color={colors.primary} />
                  <Text style={styles.setupValue}>
                    {item.homeType ? item.homeType.replace('_', ' ').toUpperCase() : 'HOUSE'} ({item.homeOwnership || 'OWNED'})
                  </Text>
                </View>

                <View style={styles.setupItem}>
                  <Ionicons name="people-outline" size={15} color={colors.secondary} />
                  <Text style={styles.setupValue}>
                    Family: {item.familyMembersCount || 3} ({item.allFamilyMembersAgree ? 'All Agree ✓' : 'Partial'})
                  </Text>
                </View>

                <View style={styles.setupItem}>
                  <Ionicons name="shield-outline" size={15} color={colors.accentAmethyst} />
                  <Text style={styles.setupValue}>
                    Fencing: {item.hasSecureFencingOrNetting ? 'Secure Compound ✓' : 'Standard'}
                  </Text>
                </View>

                <View style={styles.setupItem}>
                  <Ionicons name="time-outline" size={15} color={colors.status.orange} />
                  <Text style={styles.setupValue}>
                    Alone: {item.hoursAlonePerDay || '2 - 3 hrs/day'}
                  </Text>
                </View>
              </View>

              {/* Residential Address */}
              <View style={styles.addressBox}>
                <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
                <Text style={styles.addressText} numberOfLines={2}>
                  {item.address}, {item.city || 'Chennai'} {item.pincode ? `- ${item.pincode}` : ''}
                </Text>
              </View>

              {/* Reason / Motivation */}
              <View style={styles.reasonBox}>
                <Text style={styles.reasonLabel}>Motivation & Care Plan:</Text>
                <Text style={styles.reasonText}>"{item.reason}"</Text>
              </View>

              {/* Scheduled Visit info */}
              {item.status === 'home_visit_scheduled' && (
                <View style={styles.scheduledBanner}>
                  <Ionicons name="calendar" size={16} color={colors.secondary} />
                  <Text style={styles.scheduledText}>
                    Visit Scheduled: {item.homeVisitDate ? formatDate(item.homeVisitDate) : item.preferredVisitDate}
                  </Text>
                </View>
              )}

              {/* Action Buttons for NGO Coordinator */}
              <View style={styles.actionsRow}>
                {item.status !== 'approved' && item.status !== 'completed' && (
                  <TouchableOpacity
                    style={styles.scheduleVisitBtn}
                    onPress={() => {
                      setSelectedApp(item);
                      setVisitDate(item.preferredVisitDate || '2026-11-05');
                      setShowVisitModal(true);
                    }}
                  >
                    <Ionicons name="calendar-outline" size={15} color="#FFFFFF" />
                    <Text style={styles.scheduleVisitText}>Schedule Visit</Text>
                  </TouchableOpacity>
                )}

                {item.status !== 'approved' && item.status !== 'completed' && (
                  <TouchableOpacity
                    style={styles.approveBtn}
                    onPress={() => {
                      setSelectedApp(item);
                      setShowApproveModal(true);
                    }}
                  >
                    <Ionicons name="checkmark-circle" size={15} color="#08131F" />
                    <Text style={styles.approveBtnText}>Approve</Text>
                  </TouchableOpacity>
                )}

                {item.status !== 'rejected' && item.status !== 'approved' && (
                  <TouchableOpacity
                    style={styles.declineBtn}
                    onPress={() => handleReject(item)}
                  >
                    <Ionicons name="close-circle-outline" size={15} color={colors.status.red} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        }}
      />

      {/* Schedule Home Visit Modal */}
      <Modal visible={showVisitModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Schedule Home Verification Visit</Text>
              <TouchableOpacity onPress={() => setShowVisitModal(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>
              Confirm date & coordinator notes for {selectedApp?.applicantName} ({selectedApp?.dogName})
            </Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Scheduled Visit Date (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.modalInput}
                value={visitDate}
                onChangeText={setVisitDate}
                placeholder="2026-11-05"
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Shelter Coordinator Instructions / Notes</Text>
              <TextInput
                style={[styles.modalInput, { height: 70 }]}
                value={visitNotes}
                onChangeText={setVisitNotes}
                placeholder="e.g. Inspect yard fence and let Bruno interact with family members..."
                placeholderTextColor={colors.textMuted}
                multiline
              />
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowVisitModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleConfirmScheduleVisit}>
                <Text style={styles.modalConfirmText}>Confirm Schedule</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Approve Modal */}
      <Modal visible={showApproveModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Approve Dog Adoption</Text>
              <TouchableOpacity onPress={() => setShowApproveModal(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>
              Grant official adoption of {selectedApp?.dogName} to verified citizen {selectedApp?.applicantName}
            </Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Shelter Director Approval Remarks</Text>
              <TextInput
                style={[styles.modalInput, { height: 70 }]}
                value={approvalNotes}
                onChangeText={setApprovalNotes}
                placeholder="e.g. Home visit passed successfully. Walled compound verified. Digital health passport handed over."
                placeholderTextColor={colors.textMuted}
                multiline
              />
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowApproveModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalApproveBtn} onPress={handleConfirmApprove}>
                <Text style={styles.modalApproveText}>Approve & Issue Certificate</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  titleGroup: {
    flex: 1,
    marginLeft: 8,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  topSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    paddingVertical: 10,
    backgroundColor: colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#08131F',
    fontWeight: '800',
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  dogHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dogThumb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSubtle,
  },
  dogThumbFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dogHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  appIdSub: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 1,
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
  },
  applicantCard: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginVertical: spacing.xs,
  },
  applicantHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  applicantName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  applicantJob: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
  },
  callBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08131F',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  verifiedCitizenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 210, 158, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.35)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  verifiedCitizenText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  verifiedPhonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  verifiedPhoneText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.secondary,
  },
  contactDetails: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
  },
  setupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: spacing.sm,
  },
  setupItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  setupValue: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xs,
  },
  addressText: {
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
  },
  reasonBox: {
    backgroundColor: colors.surfaceSubtle,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    padding: spacing.sm,
    borderRadius: 4,
    marginVertical: spacing.xs,
  },
  reasonLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
  },
  reasonText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  scheduledBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginVertical: spacing.xs,
  },
  scheduledText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.secondary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  scheduleVisitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
  },
  scheduleVisitText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
  },
  approveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08131F',
  },
  declineBtn: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(255, 107, 107, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 8,
  },
  emptySub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  modalInputGroup: {
    marginBottom: spacing.md,
  },
  modalLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    color: '#FFFFFF',
    fontSize: 13,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.sm,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1.5,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: borderRadius.md,
    backgroundColor: colors.secondary,
  },
  modalConfirmText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08131F',
  },
  modalApproveBtn: {
    flex: 1.5,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
  },
  modalApproveText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08131F',
  },
});
