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
import { AppNotification } from '../../../src/types';
import {
  getUserNotifications,
  markNotificationAsRead,
} from '../../../src/services/notifications/notificationService';
import { EmptyState } from '../../../src/components/EmptyState';
import { formatDateTime } from '../../../src/utils/formatters';

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifs = async () => {
    try {
      const list = await getUserNotifications(user?.uid || 'demo-citizen-1');
      setNotifications(list);
    } catch (e) {
      console.warn('Error fetching notifications:', e);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNotifs();
    setRefreshing(false);
  };

  const handleNotificationPress = async (item: AppNotification) => {
    if (!item.isRead) {
      await markNotificationAsRead(item.notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === item.notificationId ? { ...n, isRead: true } : n))
      );
    }

    if (item.relatedReportId) {
      router.push(`/(citizen)/reports/${item.relatedReportId}`);
    } else if (item.relatedDogId) {
      router.push(`/dog/${item.relatedDogId}`);
    }
  };

  const getNotificationIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'rescue':
        return { name: 'shield-checkmark', color: colors.primary, bg: colors.primaryMuted };
      case 'vaccine':
        return { name: 'medkit', color: colors.status.purple, bg: colors.status.purpleLight };
      case 'emergency':
        return { name: 'warning', color: colors.status.red, bg: colors.status.redLight };
      case 'adoption':
        return { name: 'heart', color: colors.status.blue, bg: colors.status.blueLight };
      case 'report':
      default:
        return { name: 'document-text', color: colors.status.orange, bg: colors.status.orangeLight };
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Notifications & Alerts</Text>
        <View style={{ width: 32 }} />
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.notificationId}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => {
          const iconMeta = getNotificationIcon(item.type);
          return (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleNotificationPress(item)}
              style={[styles.itemCard, !item.isRead && styles.unreadCard]}
            >
              <View style={[styles.iconBox, { backgroundColor: iconMeta.bg }]}>
                <Ionicons name={iconMeta.name as any} size={20} color={iconMeta.color} />
              </View>

              <View style={styles.contentBox}>
                <View style={styles.titleRow}>
                  <Text style={[styles.itemTitle, !item.isRead && styles.unreadText]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {!item.isRead && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.itemMessage}>{item.message}</Text>
                <Text style={styles.itemTime}>{formatDateTime(item.createdAt)}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            iconName="notifications-outline"
            title="All Caught Up!"
            description="You have no unread notifications or emergency dispatch alerts."
          />
        }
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
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    gap: 12,
  },
  unreadCard: {
    borderColor: colors.primary,
    backgroundColor: '#F0FDF4',
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentBox: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  unreadText: {
    fontWeight: '800',
    color: colors.primaryDark,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginLeft: 6,
  },
  itemMessage: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 4,
  },
  itemTime: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
