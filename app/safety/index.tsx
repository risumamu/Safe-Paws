import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius } from '../../src/theme/colors';

export default function SafetyCenterScreen() {
  const router = useRouter();

  const handleCallEmergency = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Public Safety & Shelters</Text>
          <Text style={styles.headerSub}>Street Dog Safety, Helplines & First-Response Protocol</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Emergency Callout Box */}
        <View style={styles.emergencyCard}>
          <View style={styles.emergencyHeader}>
            <View style={styles.emergencyIconBox}>
              <Ionicons name="warning" size={22} color="#EF4444" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.emergencyTitle}>24/7 Emergency Helplines</Text>
              <Text style={styles.emergencySub}>Immediate dispatch for dog attacks & severe bite trauma</Text>
            </View>
          </View>
          <Text style={styles.emergencyDesc}>
            For active dog attacks, severe bite injuries, or suspected rabid dogs, contact emergency squads immediately:
          </Text>

          <View style={styles.helplineList}>
            <TouchableOpacity
              style={styles.helplineBtn}
              onPress={() => handleCallEmergency('1913')}
              activeOpacity={0.8}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.helplineName}>Municipal Dog Squad Hotline</Text>
                <Text style={styles.helplineSub}>Toll-free 24/7 Rapid Response Unit</Text>
              </View>
              <View style={styles.phoneTag}>
                <Ionicons name="call" size={14} color="#FFFFFF" />
                <Text style={styles.phoneText}>1913</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.helplineBtn}
              onPress={() => handleCallEmergency('108')}
              activeOpacity={0.8}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.helplineName}>Emergency Medical Ambulance</Text>
                <Text style={styles.helplineSub}>National Medical Trauma Response</Text>
              </View>
              <View style={styles.phoneTag}>
                <Ionicons name="call" size={14} color="#FFFFFF" />
                <Text style={styles.phoneText}>108</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.helplineBtn}
              onPress={() => handleCallEmergency('04422354959')}
              activeOpacity={0.8}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.helplineName}>State Veterinary Hospital & ARV Clinic</Text>
                <Text style={styles.helplineSub}>Emergency anti-rabies vaccination</Text>
              </View>
              <View style={styles.phoneTag}>
                <Ionicons name="call" size={14} color="#FFFFFF" />
                <Text style={styles.phoneText}>044-22354959</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section 1: Encountering an Aggressive Dog */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(245, 158, 11, 0.16)' }]}>
              <Ionicons name="alert-circle" size={22} color="#F59E0B" />
            </View>
            <Text style={styles.cardTitle}>If Approached by an Aggressive Dog</Text>
          </View>

          <View style={styles.ruleItem}>
            <Text style={styles.ruleNumber}>1</Text>
            <View style={styles.ruleTextGroup}>
              <Text style={styles.ruleHeading}>Freeze and Stand Still ("Be a Tree")</Text>
              <Text style={styles.ruleBody}>Never run away or make high-pitched screams. Running triggers the dog's predatory chase instinct.</Text>
            </View>
          </View>

          <View style={styles.ruleItem}>
            <Text style={styles.ruleNumber}>2</Text>
            <View style={styles.ruleTextGroup}>
              <Text style={styles.ruleHeading}>Avoid Direct Eye Contact</Text>
              <Text style={styles.ruleBody}>Direct staring is perceived as a territorial challenge. Keep the dog in your peripheral vision instead.</Text>
            </View>
          </View>

          <View style={styles.ruleItem}>
            <Text style={styles.ruleNumber}>3</Text>
            <View style={styles.ruleTextGroup}>
              <Text style={styles.ruleHeading}>Place an Object Between You and the Dog</Text>
              <Text style={styles.ruleBody}>Hold a backpack, umbrella, bicycle, or jacket in front of you as a defensive barrier.</Text>
            </View>
          </View>

          <View style={styles.ruleItem}>
            <Text style={styles.ruleNumber}>4</Text>
            <View style={styles.ruleTextGroup}>
              <Text style={styles.ruleHeading}>Back Away Slowly</Text>
              <Text style={styles.ruleBody}>Once the dog loses interest or stops barking, back away slowly and calmly without turning your back completely.</Text>
            </View>
          </View>
        </View>

        {/* Section 2: Dog Bite First-Response Protocol */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(239, 68, 68, 0.16)' }]}>
              <Ionicons name="medkit" size={22} color="#EF4444" />
            </View>
            <Text style={styles.cardTitle}>Dog Bite First-Aid Protocol (WHO Standards)</Text>
          </View>

          <View style={styles.urgentNotice}>
            <Ionicons name="flash" size={16} color="#F59E0B" style={{ marginRight: 6 }} />
            <Text style={styles.urgentNoticeText}>
              CRITICAL: Immediate first-aid within the first 15 minutes reduces the risk of rabies infection by up to 90%.
            </Text>
          </View>

          <View style={styles.ruleItem}>
            <Text style={styles.ruleNumber}>1</Text>
            <View style={styles.ruleTextGroup}>
              <Text style={styles.ruleHeading}>Wash with Soap & Running Tap Water for 15 Minutes</Text>
              <Text style={styles.ruleBody}>Vigorously flush the bite wound under running tap water using alkaline detergent/soap. Soap dissolves the virus lipid membrane.</Text>
            </View>
          </View>

          <View style={styles.ruleItem}>
            <Text style={styles.ruleNumber}>2</Text>
            <View style={styles.ruleTextGroup}>
              <Text style={styles.ruleHeading}>Apply Antiseptic</Text>
              <Text style={styles.ruleBody}>Disinfect the wound with Povidone Iodine (Betadine) or 70% alcohol. Do not cover or stitch the wound unless advised by a surgeon.</Text>
            </View>
          </View>

          <View style={styles.ruleItem}>
            <Text style={styles.ruleNumber}>3</Text>
            <View style={styles.ruleTextGroup}>
              <Text style={styles.ruleHeading}>Seek Immediate Medical Treatment</Text>
              <Text style={styles.ruleBody}>Visit the nearest Government Hospital or Anti-Rabies Clinic for the Post-Exposure Prophylaxis (PEP) schedule (Day 0, 3, 7, 28) and Tetanus Toxoid.</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => router.push('/emergency/bite-report')}
            activeOpacity={0.85}
          >
            <Ionicons name="warning" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.actionBtnText}>Log Bite Incident in SafePaws</Text>
          </TouchableOpacity>
        </View>

        {/* Section 3: Rabies Awareness */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(56, 189, 248, 0.16)' }]}>
              <Ionicons name="information-circle" size={22} color="#38BDF8" />
            </View>
            <Text style={styles.cardTitle}>Rabies Warning Signs in Dogs</Text>
          </View>

          <Text style={styles.rabiesInfoText}>
            Watch out for unusual behavioral shifts in street dogs:
          </Text>

          <View style={styles.bulletRow}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.bulletText}>Excessive salivation or foaming at the mouth</Text>
          </View>
          <View style={styles.bulletRow}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.bulletText}>Unprovoked aggression or biting inanimate objects (sticks, stones)</Text>
          </View>
          <View style={styles.bulletRow}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.bulletText}>Inability to swallow water (hydrophobia) and altered bark pitch</Text>
          </View>
          <View style={styles.bulletRow}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.bulletText}>Paralysis in hind legs or disorientation / staggering gait</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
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
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  emergencyCard: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    borderWidth: 1.5,
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  emergencyIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emergencyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FF8787',
  },
  emergencySub: {
    fontSize: 11,
    color: '#FCA5A5',
    marginTop: 1,
  },
  emergencyDesc: {
    fontSize: 13,
    color: '#E2E8F0',
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  helplineList: {
    gap: 8,
  },
  helplineBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  helplineName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  helplineSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  phoneTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  phoneText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: spacing.md,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  urgentNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  urgentNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#FBBF24',
    lineHeight: 17,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 6,
    gap: 10,
  },
  ruleNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 210, 158, 0.15)',
    textAlign: 'center',
    lineHeight: 24,
    fontSize: 12,
    fontWeight: '800',
    color: '#00D29E',
  },
  ruleTextGroup: {
    flex: 1,
  },
  ruleHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  ruleBody: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
    marginTop: 2,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    borderRadius: borderRadius.md,
    paddingVertical: 12,
    marginTop: spacing.md,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  rabiesInfoText: {
    fontSize: 13,
    color: '#CBD5E1',
    marginBottom: 8,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 4,
    gap: 6,
  },
  bullet: {
    fontSize: 14,
    color: colors.primary,
    lineHeight: 18,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    color: '#CBD5E1',
    lineHeight: 18,
  },
});
