import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Dog, UserProfile } from '../types';
import { colors, borderRadius, spacing } from '../theme/colors';
import { assignEarTag } from '../services/tags/tagService';

interface TagAssignmentModalProps {
  visible: boolean;
  dog: Dog | null;
  currentUser: UserProfile | null;
  onClose: () => void;
  onSuccess: (updatedDog: Dog) => void;
}

export const TagAssignmentModal: React.FC<TagAssignmentModalProps> = ({
  visible,
  dog,
  currentUser,
  onClose,
  onSuccess,
}) => {
  const [newTagId, setNewTagId] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  if (!dog || !currentUser) return null;

  const currentTag = dog.tagId || dog.qrCode || 'None assigned';
  const isReplacement = Boolean(dog.tagId && dog.tagId.trim().length > 0);

  const handleSubmit = async () => {
    if (!newTagId.trim()) {
      Alert.alert('Tag ID Required', 'Please enter a valid Ear Tag identifier (e.g. SP1025).');
      return;
    }

    setSaving(true);
    try {
      const res = await assignEarTag(
        dog.dogId,
        newTagId.trim(),
        currentUser,
        reason.trim() || (isReplacement ? 'Field ear tag replacement' : 'Initial registration')
      );

      Alert.alert('Tag Updated', res.message, [
        {
          text: 'OK',
          onPress: () => {
            onSuccess(res.dog);
            onClose();
          },
        },
      ]);
    } catch (e: any) {
      Alert.alert('Tag Assignment Failed', e.message || 'Unable to assign ear tag.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.iconCircle}>
                <Ionicons name="pricetag" size={18} color="#60A5FA" />
              </View>
              <View>
                <Text style={styles.title}>{isReplacement ? 'Replace Ear Tag' : 'Assign New Ear Tag'}</Text>
                <Text style={styles.subTitle}>Authorized Animal Welfare Registry</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Target Dog Details */}
          <View style={styles.dogSummaryBox}>
            <Text style={styles.dogName}>{dog.name} ({dog.dogId})</Text>
            <Text style={styles.currentTagText}>
              Current Tag: <Text style={{ color: '#FCD34D', fontWeight: '700' }}>{currentTag}</Text>
            </Text>
            {isReplacement ? (
              <View style={styles.replacementWarningPill}>
                <Ionicons name="alert-circle-outline" size={14} color="#F59E0B" />
                <Text style={styles.replacementWarningText}>
                  Replacing this tag will deactivate {currentTag} and record an audit entry.
                </Text>
              </View>
            ) : null}
          </View>

          {/* New Tag Input */}
          <Text style={styles.label}>New Ear Tag ID *</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. SP1025 or SP-TAG-0001"
            placeholderTextColor={colors.textMuted}
            value={newTagId}
            onChangeText={setNewTagId}
            autoCapitalize="characters"
          />

          {/* Reason Input */}
          <Text style={styles.label}>Reason / Field Notes</Text>
          <TextInput
            style={[styles.textInput, { height: 70, textAlignVertical: 'top' }]}
            placeholder={isReplacement ? "e.g. Previous ear tag was damaged or lost in territory" : "e.g. Anti-rabies drive tag registration"}
            placeholderTextColor={colors.textMuted}
            value={reason}
            onChangeText={setReason}
            multiline
          />

          {/* Action Buttons */}
          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSubmit}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>{isReplacement ? 'Confirm Tag Replacement' : 'Assign Official Tag'}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.85}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 20, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#0F172A',
    borderRadius: borderRadius.xl,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  subTitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  closeBtn: {
    padding: 6,
  },
  dogSummaryBox: {
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  dogName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#F1F5F9',
  },
  currentTagText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  replacementWarningPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    padding: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  replacementWarningText: {
    fontSize: 11,
    color: '#FCD34D',
    flex: 1,
    lineHeight: 15,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
    marginTop: spacing.xs,
  },
  textInput: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  btnRow: {
    marginTop: spacing.sm,
    gap: 8,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: borderRadius.md,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
