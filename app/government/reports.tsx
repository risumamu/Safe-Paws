import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Report } from '../../src/types';
import { getAllReports, assignReport } from '../../src/services/reports/reportService';
import { colors, borderRadius, spacing } from '../../src/theme/colors';
import { ReportCard } from '../../src/components/ReportCard';

export default function GovernmentReportsManageScreen() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchReports = async () => {
    try {
      const all = await getAllReports();
      setReports(all);
    } catch (e) {
      console.warn('Error fetching all reports:', e);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchReports();
    setRefreshing(false);
  };

  const handleAssignPrompt = (report: Report) => {
    Alert.alert(
      `Dispatch Case #${report.reportId}`,
      `Assign rescue response and veterinary triage:`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Assign to Blue Cross NGO',
          onPress: async () => {
            await assignReport(report.reportId, 'Blue Cross Society', 'Dr. Priya Ramesh');
            await fetchReports();
            Alert.alert('Assigned', `Report ${report.reportId} dispatched to Blue Cross.`);
          },
        },
        {
          text: 'Assign to Municipal Animal Control',
          onPress: async () => {
            await assignReport(report.reportId, 'Municipal ABC Mobile Unit', 'Dr. Suresh Nair');
            await fetchReports();
            Alert.alert('Assigned', `Report ${report.reportId} routed to Municipal Mobile Unit.`);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Municipal Case Dispatch</Text>
        <View style={{ width: 32 }} />
      </View>

      <FlatList
        data={reports}
        keyExtractor={(item) => item.reportId}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <View style={styles.itemWrapper}>
            <ReportCard
              report={item}
              onPress={() => router.push(`/(citizen)/reports/${item.reportId}`)}
            />
            <View style={styles.dispatchBar}>
              <TouchableOpacity
                style={styles.dispatchBtn}
                onPress={() => handleAssignPrompt(item)}
              >
                <Ionicons name="git-branch-outline" size={16} color={colors.primary} />
                <Text style={styles.dispatchBtnText}>
                  {item.assignedNgo ? `Re-assign (${item.assignedNgo})` : 'Assign NGO & Vet'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingTop: 48,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: spacing.xs,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: 40,
  },
  itemWrapper: {
    marginBottom: spacing.md,
  },
  dispatchBar: {
    marginTop: -8,
    backgroundColor: colors.surfaceSubtle,
    borderBottomLeftRadius: borderRadius.lg,
    borderBottomRightRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: colors.border,
  },
  dispatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  dispatchBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
});
