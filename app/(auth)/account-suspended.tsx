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

export default function AccountSuspendedScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleContactCompliance = () => {
    Alert.alert(
      'Compliance & Legal Desk',
      'For investigation or appeals regarding regulatory suspensions, write to legal@safepaws.org with Reference ID: ' +
        (user?.uid || 'REF-N/A')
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
            <Ionicons name="ban-outline" size={54} color="#DC2626" />
          </View>
          <Text style={styles.title}>Account Access Suspended</Text>
          <Text style={styles.subtitle}>
            This account has been temporarily or permanently restricted by administrative authorities.
          </Text>
        </View>

        {/* Reason Card */}
        <View style={styles.reasonCard}>
          <View style={styles.reasonHeader}>
            <Ionicons name="warning" size={18} color="#991B1B" />
            <Text style={styles.reasonHeading}>Suspension Notice</Text>
          </View>
          <Text style={styles.reasonText}>
            {user?.suspensionReason ||
              'Account suspended in compliance with municipal animal welfare protocols and platform terms of service.'}
          </Text>
        </View>

        {/* Information box */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Account Details:</Text>
          <Text style={styles.infoText}>• Name: {user?.name}</Text>
          <Text style={styles.infoText}>• Registered Email: {user?.email}</Text>
          <Text style={styles.infoText}>• Role: {user?.role?.toUpperCase()}</Text>
          <Text style={styles.infoText}>• Status: SUSPENDED</Text>
        </View>

        {/* Actions */}
        <View style={styles.buttonGroup}>
          <TouchableOpacity style={styles.contactButton} onPress={handleContactCompliance}>
            <Ionicons name="shield-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.contactButtonText}>Appeal Suspension</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
            <Text style={styles.logoutButtonText}>Sign Out</Text>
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
    color: '#991B1B',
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
    borderColor: '#F87171',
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
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginVertical: 3,
  },
  buttonGroup: {
    gap: spacing.sm,
  },
  contactButton: {
    flexDirection: 'row',
    backgroundColor: '#DC2626',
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
