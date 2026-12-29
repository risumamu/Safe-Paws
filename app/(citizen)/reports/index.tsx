import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/context/AuthContext';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { Report, ReportStatus } from '../../../src/types';
import { getUserReports, subscribeToReports } from '../../../src/services/reports/reportService';
import { ReportCard } from '../../../src/components/ReportCard';
import { EmptyState } from '../../../src/components/EmptyState';
import { Loading } from '../../../src/components/Loading';

type FilterType = 'all' | 'active' | 'resolved';

export default function MyReportsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const fetchReports = async () => {
    try {
      const data = await getUserReports(user?.uid || 'developer_citizen');
      setReports(data);
    } catch (e) {
      console.warn('Failed to load user reports:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();

    // Subscribe to live cloud updates
    const unsub = subscribeToReports((allReports) => {
      const uid = user?.uid || '';
      const isDevOrDemo =
        !uid ||
        uid.includes('demo') ||
        uid.includes('developer') ||
        uid.includes('citizen') ||
        uid === 'user';

      const filtered = allReports.filter(
        (r) => r.reportedBy === uid || r.reportedBy === user?.email || isDevOrDemo
      );
      setReports(filtered.length > 0 ? filtered : allReports);
    });

    return () => unsub();
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchReports();
    setRefreshing(false);
  };

  const filteredReports = reports.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'resolved') return r.status === 'resolved';
    if (filter === 'active') return r.status !== 'resolved' && r.status !== 'rejected';
    return true;
  });

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>My Reports</Text>
          <Text style={styles.headerSubtitle}>
            Track rescue dispatch and treatment progress for your submissions
          </Text>
        </View>
        <TouchableOpacity
          style={styles.newReportBtn}
          onPress={() => router.push('/report')}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.newReportText}>Report Dog</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['all', 'active', 'resolved'] as FilterType[]).map((f) => {
          const isSelected = filter === f;
          return (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterChip, isSelected && styles.filterChipSelected]}
            >
              <Text style={[styles.filterText, isSelected && styles.filterTextSelected]}>
                {f.charAt(0).toUpperCase() + f.slice(1)} (
                {
                  reports.filter((r) => {
                    if (f === 'all') return true;
                    if (f === 'resolved') return r.status === 'resolved';
                    return r.status !== 'resolved' && r.status !== 'rejected';
                  }).length
                }
                )
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Report List */}
      {loading ? (
        <Loading message="Fetching incident records..." />
      ) : (
        <FlatList
          data={filteredReports}
          keyExtractor={(item) => item.reportId}
          renderItem={({ item }) => (
            <ReportCard
              report={item}
              onPress={() => router.push(`/(citizen)/reports/${item.reportId}`)}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <EmptyState
              iconName="document-text-outline"
              title="No Reports Found"
              description={
                filter === 'all'
                  ? "You haven't filed any street dog reports yet. Use 'Report Dog' whenever you spot an injured or at-risk animal."
                  : `No ${filter} reports found.`
              }
              actionTitle="Report a Dog"
              onAction={() => router.push('/report')}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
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
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    maxWidth: 220,
  },
  newReportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    gap: 4,
  },
  newReportText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    gap: 8,
    backgroundColor: colors.surface,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipSelected: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  filterTextSelected: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: 24,
  },
});
