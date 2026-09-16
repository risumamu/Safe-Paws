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
  requestAdditionalDocuments,
  suspendAccount,
} from '../../src/services/verification/verificationService';

type TabType = 'pending' | 'approved' | 'rejected' | 'suspended';

export default function VerificationDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected item for modal
  const [selectedReq, setSelectedReq] = useState<VerificationRequest | null>(null);
  const [actionPrompt, setActionPrompt] = useState<'reject' | 'request_doc' | 'suspend' | null>(null);
  const [promptReason, setPromptReason] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getVerificationRequests(activeTab);
      setRequests(data);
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
      'Approve Credentials',
      `Are you sure you want to verify and approve ${req.organizationName || req.name}? This will activate their privileged dashboard.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          style: 'default',
          onPress: async () => {
            if (!user) return;
            setActionInProgress(true);
            try {
              await approveVerification(req.requestId, user);
              Alert.alert('Success', `${req.organizationName || req.name} has been verified.`);
              setSelectedReq(null);
              loadData();
            } finally {
              setActionInProgress(false);
            }
          },
        },
      ]
    );
  };

  const handleConfirmPromptAction = async () => {
    if (!selectedReq || !user) return;
    if (!promptReason.trim()) {
      Alert.alert('Input Required', 'Please provide an explanation/note.');
      return;
    }

    setActionInProgress(true);
    try {
      if (actionPrompt === 'reject') {
        await rejectVerification(selectedReq.requestId, promptReason.trim(), user);
        Alert.alert('Application Rejected', 'The applicant has been notified with the provided reason.');
      } else if (actionPrompt === 'request_doc') {
        await requestAdditionalDocuments(selectedReq.requestId, promptReason.trim(), user);
        Alert.alert('Documents Requested', 'A document update request has been sent to the applicant.');
      } else if (actionPrompt === 'suspend') {
        await suspendAccount(selectedReq.requestId, promptReason.trim(), user);
        Alert.alert('Account Suspended', 'The account access has been revoked and marked suspended.');
      }
      setActionPrompt(null);
      setPromptReason('');
      setSelectedReq(null);
      loadData();
    } finally {
      setActionInProgress(false);
    }
  };

  const renderStatusBadge = (status: VerificationStatus) => {
    switch (status) {
      case 'approved':
        return (
          <View style={[styles.badgePill, { backgroundColor: '#DCFCE7' }]}>
            <Text style={[styles.badgeText, { color: '#15803D' }]}>APPROVED</Text>
          </View>
        );
      case 'rejected':
        return (
          <View style={[styles.badgePill, { backgroundColor: '#FEE2E2' }]}>
            <Text style={[styles.badgeText, { color: '#B91C1C' }]}>REJECTED</Text>
          </View>
        );
      case 'suspended':
        return (
          <View style={[styles.badgePill, { backgroundColor: '#FEF2F2' }]}>
            <Text style={[styles.badgeText, { color: '#DC2626' }]}>SUSPENDED</Text>
          </View>
        );
      case 'pending':
      default:
        return (
          <View style={[styles.badgePill, { backgroundColor: '#FEF3C7' }]}>
            <Text style={[styles.badgeText, { color: '#B45309' }]}>PENDING REVIEW</Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Verification Authority</Text>
          <Text style={styles.headerSub}>Manage NGO, Veterinary & Municipal Credentials</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsRow}>
        {(['pending', 'approved', 'rejected', 'suspended'] as TabType[]).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabButton, isActive && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.toUpperCase()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Sub-filter by Role */}
      <View style={styles.subFilterRow}>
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
          <Text style={[styles.chipText, roleFilter === 'ngo' && styles.chipTextActive]}>NGOs</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chip, roleFilter === 'veterinary' && styles.chipActive]}
          onPress={() => setRoleFilter('veterinary')}
        >
          <Text style={[styles.chipText, roleFilter === 'veterinary' && styles.chipTextActive]}>Veterinarians</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chip, roleFilter === 'government' && styles.chipActive]}
          onPress={() => setRoleFilter('government')}
        >
          <Text style={[styles.chipText, roleFilter === 'government' && styles.chipTextActive]}>Government</Text>
        </TouchableOpacity>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Fetching registry records...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {filteredRequests.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="checkmark-done-circle-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>Queue Cleared</Text>
              <Text style={styles.emptySub}>No applications found in the {activeTab} section.</Text>
            </View>
          ) : (
            filteredRequests.map((req) => (
              <TouchableOpacity
                key={req.requestId}
                style={styles.reqCard}
                onPress={() => setSelectedReq(req)}
                activeOpacity={0.85}
              >
                <View style={styles.cardTop}>
                  <View>
                    <Text style={styles.cardOrgName}>{req.organizationName || req.name}</Text>
                    <Text style={styles.cardPerson}>Contact: {req.name} ({req.role.toUpperCase()})</Text>
                  </View>
                  {renderStatusBadge(req.status)}
                </View>

                <View style={styles.metaRow}>
                  <Ionicons name="card-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>Reg / License: {req.registrationNumber || 'N/A'}</Text>
                </View>

                <View style={styles.metaRow}>
                  <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{req.district || 'Chennai'}, {req.state || 'Tamil Nadu'}</Text>
                </View>

                {req.rejectionReason ? (
                  <View style={styles.rejectionNotice}>
                    <Text style={styles.rejectionNoticeText}>Notes: {req.rejectionReason}</Text>
                  </View>
                ) : null}

                <View style={styles.cardFooter}>
                  <Text style={styles.docsCount}>
                    📄 {req.documents?.length || 1} Document(s) Attached
                  </Text>
                  <Text style={styles.viewDetailsText}>Review Application →</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      {/* Application Detail & Actions Modal */}
      <Modal
        visible={!!selectedReq && !actionPrompt}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedReq(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {selectedReq && (
              <>
                <View style={styles.modalTop}>
                  <View>
                    <Text style={styles.modalOrgTitle}>{selectedReq.organizationName || selectedReq.name}</Text>
                    <Text style={styles.modalRoleSub}>Role: {selectedReq.role.toUpperCase()}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedReq(null)}>
                    <Ionicons name="close" size={24} color={colors.text} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Registry Details</Text>
                    <Text style={styles.modalRow}>• Applicant: {selectedReq.name}</Text>
                    <Text style={styles.modalRow}>• Official Email: {selectedReq.email}</Text>
                    <Text style={styles.modalRow}>• Mobile Phone: {selectedReq.phone}</Text>
                    <Text style={styles.modalRow}>• Registration/ID: {selectedReq.registrationNumber || 'N/A'}</Text>
                    <Text style={styles.modalRow}>• Jurisdiction: {selectedReq.district}, {selectedReq.state}</Text>
                    <Text style={styles.modalRow}>• Submission Date: {new Date(selectedReq.submittedAt).toLocaleDateString()}</Text>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Uploaded Legal Documents</Text>
                    {(selectedReq.documents || []).map((doc, idx) => (
                      <View key={idx} style={styles.docItemRow}>
                        <Ionicons name="document-text" size={18} color={colors.primary} />
                        <Text style={styles.docItemTitle}>{doc.title}</Text>
                        <Text style={styles.verifiedTag}>Verified File</Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>

                {/* Verification Action Bar */}
                <View style={styles.actionBar}>
                  {selectedReq.status === 'pending' && (
                    <>
                      <TouchableOpacity
                        style={styles.approveBtn}
                        onPress={() => handleApprove(selectedReq)}
                        disabled={actionInProgress}
                      >
                        <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={styles.approveBtnText}>Approve</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.requestDocBtn}
                        onPress={() => setActionPrompt('request_doc')}
                        disabled={actionInProgress}
                      >
                        <Text style={styles.requestDocBtnText}>Request Docs</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.rejectBtn}
                        onPress={() => setActionPrompt('reject')}
                        disabled={actionInProgress}
                      >
                        <Ionicons name="close-circle" size={18} color="#DC2626" style={{ marginRight: 4 }} />
                        <Text style={styles.rejectBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {selectedReq.status === 'approved' && (
                    <TouchableOpacity
                      style={styles.suspendBtn}
                      onPress={() => setActionPrompt('suspend')}
                      disabled={actionInProgress}
                    >
                      <Ionicons name="ban" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.suspendBtnText}>Suspend Privileges</Text>
                    </TouchableOpacity>
                  )}

                  {selectedReq.status === 'rejected' && (
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleApprove(selectedReq)}
                      disabled={actionInProgress}
                    >
                      <Text style={styles.approveBtnText}>Re-evaluate & Approve</Text>
                    </TouchableOpacity>
                  )}

                  {selectedReq.status === 'suspended' && (
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleApprove(selectedReq)}
                      disabled={actionInProgress}
                    >
                      <Text style={styles.approveBtnText}>Re-activate Account</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Reason Prompt Dialog Modal */}
      <Modal
        visible={!!actionPrompt}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setActionPrompt(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.promptCard}>
            <Text style={styles.promptTitle}>
              {actionPrompt === 'reject'
                ? 'Reason for Rejection'
                : actionPrompt === 'request_doc'
                ? 'Specify Required Documents'
                : 'Reason for Suspension'}
            </Text>
            <Text style={styles.promptSubtitle}>
              This will be recorded in the audit trail and sent to the applicant.
            </Text>

            <TextInput
              style={styles.promptInput}
              placeholder="Enter official reasoning or document list..."
              placeholderTextColor={colors.textMuted}
              multiline={true}
              numberOfLines={3}
              value={promptReason}
              onChangeText={setPromptReason}
            />

            <View style={styles.promptButtons}>
              <TouchableOpacity
                style={styles.promptCancelBtn}
                onPress={() => {
                  setActionPrompt(null);
                  setPromptReason('');
                }}
              >
                <Text style={styles.promptCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.promptConfirmBtn}
                onPress={handleConfirmPromptAction}
                disabled={actionInProgress}
              >
                {actionInProgress ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.promptConfirmText}>Submit Decision</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeader: {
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  headerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: colors.primary,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.4,
  },
  tabTextActive: {
    color: colors.primaryDark,
  },
  subFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
  },
  chipActive: {
    backgroundColor: colors.primaryMuted,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primaryDark,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 13,
    color: colors.textSecondary,
  },
  listContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    padding: spacing.xl,
    alignItems: 'center',
    marginTop: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 8,
  },
  emptySub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  reqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  cardOrgName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  cardPerson: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  rejectionNotice: {
    backgroundColor: '#FEF2F2',
    padding: 8,
    borderRadius: borderRadius.sm,
    marginTop: 8,
  },
  rejectionNoticeText: {
    fontSize: 11,
    color: '#991B1B',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  docsCount: {
    fontSize: 11,
    color: colors.textMuted,
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    maxHeight: '85%',
  },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  modalOrgTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  modalRoleSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  modalScroll: {
    marginVertical: spacing.md,
  },
  modalSection: {
    marginBottom: spacing.md,
  },
  modalSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  modalRow: {
    fontSize: 13,
    color: colors.textSecondary,
    marginVertical: 3,
  },
  docItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginVertical: 4,
    gap: 8,
  },
  docItemTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  verifiedTag: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.status.green,
  },
  actionBar: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.status.green,
    height: 44,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  approveBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  requestDocBtn: {
    paddingHorizontal: 12,
    backgroundColor: colors.surfaceAlt,
    height: 44,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  requestDocBtnText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  rejectBtn: {
    paddingHorizontal: 12,
    backgroundColor: '#FEF2F2',
    height: 44,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  rejectBtnText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },
  suspendBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#DC2626',
    height: 44,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  suspendBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  promptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    margin: spacing.lg,
    width: '90%',
    alignSelf: 'center',
  },
  promptTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  promptSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.md,
  },
  promptInput: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: 13,
    color: colors.text,
    textAlignVertical: 'top',
    height: 80,
  },
  promptButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  promptCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  promptCancelText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  promptConfirmBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: borderRadius.md,
  },
  promptConfirmText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
