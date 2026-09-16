import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing, borderRadius } from '../../src/theme/colors';

export default function AccountRejectedScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleReapply = async () => {
    await logout();
    router.replace('/(auth)/register');
  };

  const handleContact = () => {
    Alert.alert(
      'Verification Support',
      'Please send your updated certificate or query to verification@safepaws.org along with your Application ID.'
    );
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="close-circle-outline" size={54} color={colors.status.red} />
          </View>
          <Text style={styles.title}>Application Not Approved</Text>
          <Text style={styles.subtitle}>
            Your registration as an authorized organization could not be verified at this time.
          </Text>
        </View>

        {/* Reason Box */}
        <View style={styles.reasonCard}>
          <View style={styles.reasonHeader}>
            <Ionicons name="information-circle" size={18} color={colors.status.red} />
            <Text style={styles.reasonHeading}>Official Verification Feedback</Text>
          </View>
          <Text style={styles.reasonText}>
            {user?.rejectionReason ||
              'The submitted certificate or license documentation was incomplete, expired, or could not be verified against the official council/board registry.'}
          </Text>
        </View>

        {/* Guidelines */}
        <View style={styles.guidelineCard}>
          <Text style={styles.guidelineTitle}>What you can do next:</Text>
          <View style={styles.guidelineRow}>
            <Ionicons name="document-text-outline" size={16} color={colors.primary} />
            <Text style={styles.guidelineItem}>Obtain updated registration documentation from your state board.</Text>
          </View>
          <View style={styles.guidelineRow}>
            <Ionicons name="mail-outline" size={16} color={colors.primary} />
            <Text style={styles.guidelineItem}>Contact our verification desk for appeals or document clarification.</Text>
          </View>
          <View style={styles.guidelineRow}>
            <Ionicons name="refresh-outline" size={16} color={colors.primary} />
            <Text style={styles.guidelineItem}>Submit a fresh registration with valid supporting identification.</Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.buttonGroup}>
          <TouchableOpacity style={styles.contactButton} onPress={handleContact}>
            <Ionicons name="mail-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.contactButtonText}>Appeal / Contact Support</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.reapplyButton} onPress={handleReapply}>
            <Ionicons name="create-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={styles.reapplyButtonText}>Submit New Application</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
            <Text style={styles.logoutButtonText}>Return to Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    alignItems: 'center',
    marginVertical: spacing.xl,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: spacing.sm,
  },
  reasonCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: borderRadius.md,
    borderColor: '#FECACA',
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  reasonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  reasonHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#991B1B',
  },
  reasonText: {
    fontSize: 13,
    color: '#7F1D1D',
    lineHeight: 19,
  },
  guidelineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  guidelineTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  guidelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 6,
  },
  guidelineItem: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  buttonGroup: {
    gap: spacing.sm,
  },
  contactButton: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  reapplyButton: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  reapplyButtonText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoutButtonText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
});
