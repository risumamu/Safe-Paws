import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing, borderRadius } from '../../src/theme/colors';
import { VerificationRequest, VerificationStatus, UserRole } from '../../src/types';
import {
  getVerificationRequests,
  approveVerification,
  rejectVerification,
} from '../../src/services/verification/verificationService';

type TabType = 'pending' | 'approved' | 'rejected';

export default function GovernmentApprovalsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [roleFilter, setRoleFilter] = useState<'all' | 'ngo' | 'veterinary'>('all');
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected item for modal
  const [selectedReq, setSelectedReq] = useState<VerificationRequest | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);
  const [previewDocUrl, setPreviewDocUrl] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Fetch for current tab status
      const data = await getVerificationRequests(activeTab);
      // Government module specifically oversees NGO and Veterinary applications
      const ngoAndVetOnly = data.filter((r) => r.role === 'ngo' || r.role === 'veterinary');
      setRequests(ngoAndVetOnly);
    } finally {
      setLoading(false);
    }
  };

  const filteredRequests = requests.filter((r) => {
    if (roleFilter !== 'all' && r.role !== roleFilter) return false;
    return true;
  });

  const handleApprove = (req: VerificationRequest) => {
    Alert.alert(
      'Municipal Authority Approval',
      `Are you sure you want to approve and issue animal welfare credentials to ${
        req.organizationName || req.name
      }?\n\nThis will grant them full operational access to the SafePaws ${req.role.toUpperCase()} module.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: '✓ Approve Application',
          style: 'default',
          onPress: async () => {
            if (!user) return;
            setActionInProgress(true);
            try {
              await approveVerification(req.requestId, user);
              Alert.alert(
                'Application Approved',
                `Official permit granted to ${
                  req.organizationName || req.name
                }. Their account is now verified and active.`
              );
              setSelectedReq(null);
              await loadData();
            } catch (err: any) {
              Alert.alert('Approval Error', err.message || 'Could not approve application.');
            } finally {
              setActionInProgress(false);
            }
          },
        },
      ]
    );
  };

  const handleConfirmReject = async () => {
    if (!selectedReq || !user) return;
    if (!rejectReason.trim()) {
      Alert.alert('Required', 'Please enter an official regulatory explanation for rejection.');
      return;
    }

    setActionInProgress(true);
    try {
      await rejectVerification(selectedReq.requestId, rejectReason.trim(), user);
      Alert.alert(
        'Application Rejected',
        `Official notice issued to ${selectedReq.organizationName || selectedReq.name}.`
      );
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedReq(null);
      await loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not reject application.');
    } finally {
      setActionInProgress(false);
    }
  };

  const renderStatusBadge = (status: VerificationStatus) => {
    switch (status) {
      case 'approved':
        return (
          <View style={[styles.badgePill, { backgroundColor: '#DCFCE7' }]}>
            <Ionicons name="checkmark-circle" size={12} color="#15803D" style={{ marginRight: 4 }} />
            <Text style={[styles.badgeText, { color: '#15803D' }]}>GOVERNMENT APPROVED</Text>
          </View>
        );
      case 'rejected':
        return (
          <View style={[styles.badgePill, { backgroundColor: '#FEE2E2' }]}>
            <Ionicons name="close-circle" size={12} color="#B91C1C" style={{ marginRight: 4 }} />
            <Text style={[styles.badgeText, { color: '#B91C1C' }]}>REJECTED</Text>
          </View>
        );
      case 'pending':
      default:
        return (
          <View style={[styles.badgePill, { backgroundColor: '#FEF3C7' }]}>
            <Ionicons name="time" size={12} color="#B45309" style={{ marginRight: 4 }} />
            <Text style={[styles.badgeText, { color: '#B45309' }]}>AWAITING GOVT REVIEW</Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top App Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>Municipal Application Approvals</Text>
          <Text style={styles.headerSubtitle}>Animal Welfare Board & Health Directorate</Text>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={loadData}>
          <Ionicons name="refresh" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Official Government Seal Banner */}
      <View style={styles.authorityBanner}>
        <View style={styles.bannerIconCircle}>
          <Ionicons name="shield-checkmark" size={22} color="#00E5FF" />
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.authorityTitle}>Statutory Approvals Authority</Text>
          <Text style={styles.authoritySub}>
            Only Government Directorate officers may review, authorize, and license NGO rescue organizations and veterinary clinics.
          </Text>
        </View>
      </View>

      {/* Status Segment Tabs */}
      <View style={styles.tabContainer}>
        {(['pending', 'approved', 'rejected'] as TabType[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Role Filters */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.chip, roleFilter === 'all' && styles.chipActive]}
          onPress={() => setRoleFilter('all')}
        >
          <Text style={[styles.chipText, roleFilter === 'all' && styles.chipTextActive]}>All Roles</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chip, roleFilter === 'ngo' && styles.chipActive]}
          onPress={() => setRoleFilter('ngo')}
        >
          <Text style={[styles.chipText, roleFilter === 'ngo' && styles.chipTextActive]}>🏢 NGO Applicants</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chip, roleFilter === 'veterinary' && styles.chipActive]}
          onPress={() => setRoleFilter('veterinary')}
        >
          <Text style={[styles.chipText, roleFilter === 'veterinary' && styles.chipTextActive]}>🩺 Veterinarians</Text>
        </TouchableOpacity>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Fetching submitted applications...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {filteredRequests.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="checkmark-done-circle-outline" size={48} color={colors.status.green} />
              <Text style={styles.emptyTitle}>All Caught Up!</Text>
              <Text style={styles.emptySub}>No {activeTab} applications found for this filter.</Text>
            </View>
          ) : (
            filteredRequests.map((req) => (
              <TouchableOpacity
                key={req.requestId}
                style={styles.reqCard}
                onPress={() => setSelectedReq(req)}
                activeOpacity={0.88}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <View style={styles.roleTagRow}>
                      <View
                        style={[
                          styles.roleTag,
                          {
                            backgroundColor:
                              req.role === 'ngo' ? 'rgba(99, 102, 241, 0.16)' : 'rgba(16, 185, 129, 0.16)',
                            borderColor:
                              req.role === 'ngo' ? 'rgba(99, 102, 241, 0.4)' : 'rgba(16, 185, 129, 0.4)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.roleTagText,
                            { color: req.role === 'ngo' ? '#818CF8' : '#34D399' },
                          ]}
                        >
                          {req.role === 'ngo' ? '🏢 NGO RESCUE UNIT' : '🩺 LICENSED VETERINARIAN'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.cardOrgName}>{req.organizationName || req.name}</Text>
                    <Text style={styles.cardPerson}>Contact: {req.name}</Text>
                  </View>
                  {renderStatusBadge(req.status)}
                </View>

                <View style={styles.metaRow}>
                  <Ionicons name="document-text-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>
                    {req.role === 'ngo' ? 'Reg No: ' : 'VCI License: '}
                    <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                      {req.registrationNumber || 'Pending Verification'}
                    </Text>
                  </Text>
                </View>

                <View style={styles.metaRow}>
                  <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>
                    Jurisdiction: {req.district || 'Chennai'}, {req.state || 'Tamil Nadu'}
                  </Text>
                </View>

                <View style={styles.metaRow}>
                  <Ionicons name="mail-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{req.email} • {req.phone || 'Phone verified'}</Text>
                </View>

                {req.rejectionReason ? (
                  <View style={styles.rejectionNotice}>
                    <Text style={styles.rejectionNoticeText}>Govt Notice: {req.rejectionReason}</Text>
                  </View>
                ) : null}

                <View style={styles.cardFooter}>
                  <Text style={styles.docsCount}>
                    📄 {req.documents?.length || 1} Document(s) Submitted
                  </Text>
                  <Text style={styles.viewDetailsText}>Review & Authorize →</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      {/* Application Detail & Approval Modal */}
      <Modal
        visible={!!selectedReq && !showRejectModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedReq(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {selectedReq && (
              <>
                <View style={styles.modalTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalOrgTitle}>{selectedReq.organizationName || selectedReq.name}</Text>
                    <Text style={styles.modalRoleSub}>
                      {selectedReq.role === 'ngo' ? 'Non-Governmental Organization' : 'Veterinary Clinic & Practitioner'}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedReq(null)} style={styles.closeBtn}>
                    <Ionicons name="close" size={22} color={colors.textPrimary} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                  {/* Status Indicator */}
                  <View style={styles.modalStatusRow}>
                    <Text style={styles.fieldLabel}>Current Application Status:</Text>
                    {renderStatusBadge(selectedReq.status)}
                  </View>

                  {/* Identification Details */}
                  <View style={styles.detailBlock}>
                    <Text style={styles.blockTitle}>Applicant Details</Text>
                    <Text style={styles.infoLine}>
                      <Text style={styles.infoBold}>Authorized Representative: </Text>
                      {selectedReq.name}
                    </Text>
                    <Text style={styles.infoLine}>
                      <Text style={styles.infoBold}>Official Email: </Text>
                      {selectedReq.email}
                    </Text>
                    <Text style={styles.infoLine}>
                      <Text style={styles.infoBold}>Emergency Contact: </Text>
                      {selectedReq.phone || 'N/A'}
                    </Text>
                    <Text style={styles.infoLine}>
                      <Text style={styles.infoBold}>
                        {selectedReq.role === 'ngo' ? 'NGO Trust / Society Reg #' : 'Veterinary Council License #'}:{' '}
                      </Text>
                      {selectedReq.registrationNumber || 'N/A'}
                    </Text>
                    <Text style={styles.infoLine}>
                      <Text style={styles.infoBold}>Zone / District: </Text>
                      {selectedReq.district || 'Chennai'}, {selectedReq.state || 'Tamil Nadu'}
                    </Text>
                    <Text style={styles.infoLine}>
                      <Text style={styles.infoBold}>Application Submitted: </Text>
                      {new Date(selectedReq.submittedAt).toLocaleDateString()}
                    </Text>
                  </View>

                  {/* Uploaded Documents */}
                  <View style={styles.detailBlock}>
                    <Text style={styles.blockTitle}>Submitted Statutory Documents</Text>
                    {selectedReq.documents && selectedReq.documents.length > 0 ? (
                      selectedReq.documents.map((docItem, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.docRow}
                          onPress={() => setPreviewDocUrl(docItem.url)}
                        >
                          <Ionicons name="document-attach" size={20} color={colors.primary} />
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={styles.docTitle}>{docItem.title}</Text>
                            <Text style={styles.docSub}>Tap to preview verified document copy</Text>
                          </View>
                          <Ionicons name="eye-outline" size={18} color={colors.primary} />
                        </TouchableOpacity>
                      ))
                    ) : (
                      <Text style={styles.emptySub}>No digital documents attached.</Text>
                    )}
                  </View>

                  {/* Rejection / Historical notes if any */}
                  {selectedReq.rejectionReason ? (
                    <View style={styles.rejectionNotice}>
                      <Text style={styles.rejectionNoticeText}>
                        Previous Review Notes: {selectedReq.rejectionReason}
                      </Text>
                    </View>
                  ) : null}
                </ScrollView>

                {/* Government Decision Actions */}
                <View style={styles.modalActionButtons}>
                  {selectedReq.status !== 'approved' && (
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleApprove(selectedReq)}
                      disabled={actionInProgress}
                    >
                      {actionInProgress ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                      ) : (
                        <>
                          <Ionicons name="checkmark-done" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                          <Text style={styles.actionBtnText}>Approve & Issue Permit</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}

                  {selectedReq.status !== 'rejected' && (
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => setShowRejectModal(true)}
                      disabled={actionInProgress}
                    >
                      <Ionicons name="close-circle-outline" size={18} color="#EF4444" style={{ marginRight: 6 }} />
                      <Text style={styles.rejectBtnText}>Reject Application</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        visible={showRejectModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: 380 }]}>
            <View style={styles.modalTop}>
              <Text style={styles.modalOrgTitle}>Application Rejection Notice</Text>
              <TouchableOpacity onPress={() => setShowRejectModal(false)}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.promptSub}>
              Please state the regulatory grounds for rejecting this application. This official reason will be displayed to the applicant.
            </Text>

            <TextInput
              style={styles.rejectInput}
              placeholder="e.g. Expired Animal Welfare Board certification, unverified VCI registration..."
              placeholderTextColor={colors.textMuted}
              value={rejectReason}
              onChangeText={setRejectReason}
              multiline
              numberOfLines={4}
            />

            <View style={styles.modalActionButtons}>
              <TouchableOpacity
                style={styles.rejectSubmitBtn}
                onPress={handleConfirmReject}
                disabled={actionInProgress}
              >
                {actionInProgress ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.actionBtnText}>Issue Official Rejection</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowRejectModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Document Image Preview Modal */}
      <Modal
        visible={!!previewDocUrl}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setPreviewDocUrl(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { height: '80%', padding: 14 }]}>
            <View style={styles.modalTop}>
              <Text style={styles.modalOrgTitle}>Document Preview</Text>
              <TouchableOpacity onPress={() => setPreviewDocUrl(null)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            {previewDocUrl ? (
              <Image source={{ uri: previewDocUrl }} style={styles.previewImage} resizeMode="contain" />
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  headerTitleBox: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  refreshButton: {
    padding: 8,
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  authorityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
    marginHorizontal: spacing.base,
    marginTop: spacing.md,
    padding: 12,
    borderRadius: borderRadius.md,
  },
  bannerIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorityTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#00E5FF',
  },
  authoritySub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.base,
    marginTop: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: borderRadius.md,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  tabButtonActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    marginTop: spacing.sm,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(99, 102, 241, 0.18)',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primaryLight,
    fontWeight: '700',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: colors.textSecondary,
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    padding: 32,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  reqCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.2,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  roleTagRow: {
    marginBottom: 4,
  },
  roleTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: '800',
  },
  cardOrgName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardPerson: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  rejectionNotice: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    padding: 8,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginTop: 8,
  },
  rejectionNoticeText: {
    fontSize: 11,
    color: '#F87171',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  docsCount: {
    fontSize: 11,
    color: colors.textMuted,
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.base,
    maxHeight: '90%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalOrgTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modalRoleSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  modalBody: {
    paddingVertical: spacing.md,
  },
  modalStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: 10,
    borderRadius: borderRadius.md,
  },
  fieldLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  detailBlock: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    padding: 12,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  blockTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  infoLine: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  infoBold: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  docTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  docSub: {
    fontSize: 10,
    color: colors.textMuted,
  },
  modalActionButtons: {
    gap: 8,
    paddingTop: 8,
  },
  approveBtn: {
    flexDirection: 'row',
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtn: {
    flexDirection: 'row',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: '#EF4444',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  rejectBtnText: {
    color: '#EF4444',
    fontWeight: '700',
    fontSize: 13,
  },
  promptSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginVertical: 10,
  },
  rejectInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: 10,
    color: colors.textPrimary,
    fontSize: 13,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  rejectSubmitBtn: {
    backgroundColor: '#EF4444',
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  cancelBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  previewImage: {
    flex: 1,
    width: '100%',
    borderRadius: borderRadius.md,
  },
});
