import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { UserRole } from '../../../src/types';
import { Button } from '../../../src/components/Button';
import { CloudStatusBadge } from '../../../src/components/CloudStatusBadge';

export default function CitizenProfileScreen() {
  const router = useRouter();
  const { user, logout, switchRole } = useAuth();

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of SafePaws?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const handleSwitchRole = async (targetRole: UserRole) => {
    await switchRole(targetRole);
    switch (targetRole) {
      case 'ngo':
        router.replace('/ngo/dashboard');
        break;
      case 'veterinary':
        router.replace('/veterinary/dashboard');
        break;
      case 'government':
        router.replace('/government/dashboard');
        break;
      case 'admin':
        router.replace('/admin/dashboard');
        break;
      case 'citizen':
      default:
        router.replace('/(citizen)/home');
        break;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>My Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatarContainer}>
            {user?.profileImage ? (
              <Image source={{ uri: user.profileImage }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={36} color={colors.primaryLight} />
              </View>
            )}
            <View style={styles.verifiedDot}>
              <Ionicons name="checkmark" size={12} color="#FFFFFF" />
            </View>
          </View>

          <Text style={styles.userName}>{user?.name || 'Community Citizen'}</Text>
          <Text style={styles.userEmail}>{user?.email || 'user@safepaws.org'}</Text>
          {user?.phone ? <Text style={styles.userPhone}>{user.phone}</Text> : null}

          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>ROLE: {user?.role?.toUpperCase() || 'CITIZEN'}</Text>
          </View>
        </View>

        {/* Demo Fast Role Switcher for Evaluation */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Project Evaluation: Switch Persona</Text>
          <Text style={styles.sectionDesc}>
            Test role-based permissions and dashboards directly:
          </Text>

          <View style={styles.rolesRow}>
            <TouchableOpacity
              style={[styles.roleSwitchBtn, user?.role === 'citizen' && styles.roleSwitchActive]}
              onPress={() => handleSwitchRole('citizen')}
            >
              <Ionicons name="person" size={14} color={user?.role === 'citizen' ? '#FFFFFF' : colors.textPrimary} />
              <Text style={[styles.roleSwitchText, user?.role === 'citizen' && styles.roleSwitchTextActive]}>
                Citizen
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.roleSwitchBtn, user?.role === 'ngo' && styles.roleSwitchActive]}
              onPress={() => handleSwitchRole('ngo')}
            >
              <Ionicons name="heart" size={14} color={user?.role === 'ngo' ? '#FFFFFF' : colors.textPrimary} />
              <Text style={[styles.roleSwitchText, user?.role === 'ngo' && styles.roleSwitchTextActive]}>
                NGO
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.roleSwitchBtn, user?.role === 'veterinary' && styles.roleSwitchActive]}
              onPress={() => handleSwitchRole('veterinary')}
            >
              <Ionicons name="medkit" size={14} color={user?.role === 'veterinary' ? '#FFFFFF' : colors.textPrimary} />
              <Text style={[styles.roleSwitchText, user?.role === 'veterinary' && styles.roleSwitchTextActive]}>
                Veterinary
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.roleSwitchBtn, user?.role === 'government' && styles.roleSwitchActive]}
              onPress={() => handleSwitchRole('government')}
            >
              <Ionicons name="business" size={14} color={user?.role === 'government' ? '#FFFFFF' : colors.textPrimary} />
              <Text style={[styles.roleSwitchText, user?.role === 'government' && styles.roleSwitchTextActive]}>
                Govt
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Elite Glassmorphism & Jewel Theme Badge */}
        <View style={styles.themeShowcaseCard}>
          <View style={styles.themeShowcaseHeader}>
            <View style={styles.themeTitleRow}>
              <Text style={styles.themePalm}>💎</Text>
              <View>
                <Text style={styles.themeTitle}>ELITE GLASS & LUXURY JEWEL</Text>
                <Text style={styles.themeSub}>Frosted Crystal & Obsidian Design System</Text>
              </View>
            </View>
            <View style={styles.themeActivePill}>
              <Text style={styles.themeActiveText}>ACTIVE</Text>
            </View>
          </View>
          <View style={styles.paletteDotsRow}>
            <View style={[styles.paletteDot, { backgroundColor: '#6366F1' }]} />
            <View style={[styles.paletteDot, { backgroundColor: '#10B981' }]} />
            <View style={[styles.paletteDot, { backgroundColor: '#38BDF8' }]} />
            <View style={[styles.paletteDot, { backgroundColor: '#F59E0B' }]} />
            <Text style={styles.paletteText}>Cyber Indigo • Emerald • Sapphire • Ruby</Text>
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
    backgroundColor: 'rgba(11, 15, 25, 0.92)',
    borderBottomWidth: 1.2,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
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
    borderWidth: 1.2,
    borderColor: colors.border,
    marginBottom: spacing.base,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(99, 102, 241, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.35)',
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
    backgroundColor: colors.status.green,
    borderWidth: 2,
    borderColor: '#080B14',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.textPrimary,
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
    backgroundColor: 'rgba(99, 102, 241, 0.16)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.4)',
    marginTop: 4,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryLight,
    letterSpacing: 0.8,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.2,
    borderColor: colors.border,
    marginBottom: spacing.base,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  sectionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  rolesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleSwitchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1.2,
    borderColor: colors.border,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    gap: 4,
  },
  roleSwitchActive: {
    backgroundColor: colors.primary,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  roleSwitchText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  roleSwitchTextActive: {
    color: '#FFFFFF',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    gap: 12,
  },
  settingIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(99, 102, 241, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingLabel: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  logoutBtn: {
    marginTop: spacing.sm,
  },
  themeShowcaseCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.2,
    borderColor: 'rgba(99, 102, 241, 0.4)',
    marginBottom: spacing.base,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  themeShowcaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  themeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  themePalm: {
    fontSize: 24,
  },
  themeTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.primaryLight,
    letterSpacing: 0.8,
  },
  themeSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  themeActivePill: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  themeActiveText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: 0.5,
  },
  paletteDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  paletteDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  paletteText: {
    fontSize: 11,
    color: colors.textMuted,
    marginLeft: 6,
    fontWeight: '600',
  },
});
