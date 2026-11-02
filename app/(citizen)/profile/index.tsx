import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { Button } from '../../../src/components/Button';
import { CloudStatusBadge } from '../../../src/components/CloudStatusBadge';

export default function CitizenProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    const executeLogout = async () => {
      try {
        await logout();
        router.replace('/(auth)/login');
      } catch (e: any) {
        console.warn('Logout error:', e);
        router.replace('/(auth)/login');
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        const confirmed = window.confirm('Are you sure you want to sign out of SafePaws?');
        if (confirmed) {
          await executeLogout();
        }
      } else {
        await executeLogout();
      }
      return;
    }

    Alert.alert('Sign Out', 'Are you sure you want to sign out of SafePaws?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: executeLogout,
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>My Profile</Text>
        <TouchableOpacity
          style={styles.topSignOutBtn}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={16} color={colors.status.red} />
          <Text style={styles.topSignOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatarContainer}>
            {user?.profileImage ? (
              <Image source={{ uri: user.profileImage }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={36} color={colors.primary} />
              </View>
            )}
            <View style={styles.verifiedDot}>
              <Ionicons name="checkmark" size={12} color={colors.textInverse} />
            </View>
          </View>

          <Text style={styles.userName}>{user?.name || 'Community Citizen'}</Text>
          <Text style={styles.userEmail}>{user?.email || 'user@safepaws.org'}</Text>
          {user?.phone ? <Text style={styles.userPhone}>{user.phone}</Text> : null}

          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>ROLE: {user?.role?.toUpperCase() || 'CITIZEN'}</Text>
          </View>
        </View>

        {/* Citizen Quick Access */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Citizen Animal Guardian Portal</Text>
          <Text style={styles.sectionDesc}>
            Quick access to your street animal welfare actions:
          </Text>

          <View style={styles.citizenActionsCol}>
            <TouchableOpacity
              style={styles.citizenActionBtn}
              onPress={() => router.push('/(citizen)/reports')}
            >
              <Ionicons name="document-text-outline" size={20} color={colors.primary} />
              <View style={styles.citizenActionText}>
                <Text style={styles.citizenActionTitle}>My Submitted Reports</Text>
                <Text style={styles.citizenActionSub}>Track dispatch, arrival photos, and treatment verification</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.citizenActionBtn}
              onPress={() => router.push('/adoption/my-applications')}
            >
              <Ionicons name="heart-outline" size={20} color={colors.primary} />
              <View style={styles.citizenActionText}>
                <Text style={styles.citizenActionTitle}>My Adoption Applications</Text>
                <Text style={styles.citizenActionSub}>Track citizen verification, home visits & digital certificate</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.citizenActionBtn}
              onPress={() => router.push('/(citizen)/map')}
            >
              <Ionicons name="map-outline" size={20} color={colors.secondary} />
              <View style={styles.citizenActionText}>
                <Text style={styles.citizenActionTitle}>Community GIS Heatmap</Text>
                <Text style={styles.citizenActionSub}>View verified packs and safety zones</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.citizenActionBtn, { borderBottomWidth: 0 }]}
              onPress={() => router.push('/emergency/bite-report')}
            >
              <Ionicons name="warning-outline" size={20} color={colors.status.red} />
              <View style={styles.citizenActionText}>
                <Text style={styles.citizenActionTitle}>Emergency Hotline & Bite SOS</Text>
                <Text style={styles.citizenActionSub}>Instant alert for dog bites & severe trauma</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Civic Verification Badge */}
        <View style={styles.civicRegistryCard}>
          <View style={styles.civicRegistryHeader}>
            <View style={styles.civicTitleRow}>
              <View style={styles.civicIconBox}>
                <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={styles.civicTitle}>Municipal Animal Welfare Registry</Text>
                <Text style={styles.civicSub}>Authorized Citizen Guardian • Active Safety Network</Text>
              </View>
            </View>
            <View style={styles.civicActivePill}>
              <Text style={styles.civicActiveText}>ACTIVE</Text>
            </View>
          </View>
        </View>

        {/* Cloud Storage & Database Status */}
        <CloudStatusBadge />

        {/* Settings Options */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Preferences & Tools</Text>

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => router.push('/qr-scanner')}
          >
            <View style={[styles.settingIconBox, { backgroundColor: 'rgba(253, 224, 71, 0.15)' }]}>
              <Ionicons name="pricetag" size={18} color="#FDE047" />
            </View>
            <Text style={styles.settingLabel}>Ear Tag Scanner (Canine QR ID)</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => Alert.alert('Edit Profile', 'Profile details updated.')}
          >
            <View style={styles.settingIconBox}>
              <Ionicons name="create-outline" size={18} color={colors.primary} />
            </View>
            <Text style={styles.settingLabel}>Edit Profile Information</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => router.push('/(auth)/forgot-password')}
          >
            <View style={styles.settingIconBox}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.primary} />
            </View>
            <Text style={styles.settingLabel}>Change Password</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => Alert.alert('Notification Settings', 'Push and in-app alerts are active.')}
          >
            <View style={styles.settingIconBox}>
              <Ionicons name="notifications-outline" size={18} color={colors.primary} />
            </View>
            <Text style={styles.settingLabel}>Notification Settings</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() =>
              Alert.alert(
                'Privacy Policy',
                'SafePaws encrypts reporter geolocation and contact information. Only authorized municipal rescue teams receive dispatch coordinates.'
              )
            }
          >
            <View style={styles.settingIconBox}>
              <Ionicons name="shield-outline" size={18} color={colors.primary} />
            </View>
            <Text style={styles.settingLabel}>Privacy Policy & Data Security</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingRow, { borderBottomWidth: 0 }]}
            onPress={() =>
              Alert.alert(
                'SafePaws Support',
                'CSE Final Year Project 2026\nSupervisor: CSE Dept Review Committee\nHelpline: support@safepaws.org'
              )
            }
          >
            <View style={styles.settingIconBox}>
              <Ionicons name="help-circle-outline" size={18} color={colors.primary} />
            </View>
            <Text style={styles.settingLabel}>Help & Project Documentation</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Sign Out Button */}
        <Button
          title="Sign Out"
          onPress={handleLogout}
          variant="outline"
          size="large"
          style={styles.logoutBtn}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    paddingHorizontal: spacing.base,
    paddingTop: 48,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  topSignOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(255, 107, 107, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.3)',
  },
  topSignOutText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.status.red,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  userCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifiedDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  roleBadge: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.35)',
    marginTop: 4,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.8,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  sectionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  citizenActionsCol: {
    gap: 8,
  },
  citizenActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  citizenActionText: {
    flex: 1,
    marginLeft: 12,
  },
  citizenActionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  citizenActionSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    gap: 12,
  },
  settingIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingLabel: {
    flex: 1,
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  logoutBtn: {
    marginTop: spacing.sm,
    borderColor: colors.border,
  },
  civicRegistryCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
  },
  civicRegistryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  civicTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  civicIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  civicTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  civicSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  civicActivePill: {
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  civicActiveText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
  },
});
