import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius } from '../../src/theme/colors';
import { getDogs } from '../../src/services/dogs/dogService';
import { getReports } from '../../src/services/reports/reportService';
import { Dog, Report } from '../../src/types';

export default function GlobalSearchScreen() {
  const router = useRouter();
  const [queryText, setQueryText] = useState('');
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [allDogs, allReports] = await Promise.all([getDogs(), getReports()]);
      setDogs(allDogs);
      setReports(allReports);
    } finally {
      setLoading(false);
    }
  };

  const q = queryText.trim().toLowerCase();

  const filteredDogs = q
    ? dogs.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.dogId.toLowerCase().includes(q) ||
          d.qrCode.toLowerCase().includes(q) ||
          d.address.toLowerCase().includes(q) ||
          d.color.toLowerCase().includes(q)
      )
    : [];

  const filteredReports = q
    ? reports.filter(
        (r) =>
          r.reportId.toLowerCase().includes(q) ||
          r.address.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.reportType.toLowerCase().includes(q) ||
          (r.assignedNgo && r.assignedNgo.toLowerCase().includes(q))
      )
    : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.searchHeader}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.inputWrapper}>
          <Ionicons name="search" size={20} color={colors.textMuted} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search Dog ID, QR code, Report #, Location..."
            placeholderTextColor={colors.textMuted}
            value={queryText}
            onChangeText={setQueryText}
            autoFocus={true}
          />
          {queryText.length > 0 && (
            <TouchableOpacity onPress={() => setQueryText('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Indexing community data...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {!q ? (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>Universal Search</Text>
              <Text style={styles.emptySub}>
                Type a dog name (e.g. "Bella", "Rocky"), dog tag ID, report number, or street location.
              </Text>
            </View>
          ) : filteredDogs.length === 0 && filteredReports.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="alert-circle-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>No matching records</Text>
              <Text style={styles.emptySub}>
                No dogs, reports, or coordinates matched "{queryText}".
              </Text>
            </View>
          ) : (
            <>
              {/* Dogs Results */}
              {filteredDogs.length > 0 && (
                <View style={styles.resultSection}>
                  <Text style={styles.sectionTitle}>
                    🐾 Dogs & Digital Passports ({filteredDogs.length})
                  </Text>
                  {filteredDogs.map((d) => (
                    <TouchableOpacity
                      key={d.dogId}
                      style={styles.card}
                      onPress={() => router.push(`/dog/${d.dogId}` as any)}
                    >
                      <View style={styles.cardRow}>
                        <View style={styles.iconThumb}>
                          <Ionicons name="paw" size={20} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardTitle}>{d.name}</Text>
                          <Text style={styles.cardSub}>
                            ID: {d.dogId} • QR: {d.qrCode}
                          </Text>
                          <Text style={styles.cardLoc}>📍 {d.address}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Reports Results */}
              {filteredReports.length > 0 && (
                <View style={styles.resultSection}>
                  <Text style={styles.sectionTitle}>
                    📋 Incidents & Rescue Reports ({filteredReports.length})
                  </Text>
                  {filteredReports.map((r) => (
                    <TouchableOpacity
                      key={r.reportId}
                      style={styles.card}
                      onPress={() => router.push(`/(citizen)/reports/${r.reportId}` as any)}
                    >
                      <View style={styles.cardRow}>
                        <View style={[styles.iconThumb, { backgroundColor: '#FEE2E2' }]}>
                          <Ionicons name="document-text" size={20} color="#DC2626" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardTitle}>{r.reportId}</Text>
                          <Text style={styles.cardSub}>
                            Type: {r.reportType.replace('_', ' ').toUpperCase()} • Status: {r.status.toUpperCase()}
                          </Text>
                          <Text style={styles.cardLoc}>📍 {r.address}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 13,
    color: colors.textSecondary,
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.xl,
    marginTop: spacing.xl,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
    paddingHorizontal: spacing.lg,
  },
  resultSection: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.sm,
    letterSpacing: 0.3,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginVertical: 4,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconThumb: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  cardSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardLoc: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
});
