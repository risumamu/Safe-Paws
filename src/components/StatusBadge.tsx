import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../theme/colors';

export type BadgeTone = 'green' | 'orange' | 'red' | 'blue' | 'purple' | 'gray';

interface StatusBadgeProps {
  label: string;
  tone: BadgeTone;
  iconName?: keyof typeof Ionicons.glyphMap;
  size?: 'small' | 'medium';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone,
  iconName,
  size = 'small',
}) => {
  const getColors = () => {
    switch (tone) {
      case 'green':
        return { bg: colors.status.greenLight, text: colors.status.greenText, dot: colors.status.green };
      case 'orange':
        return { bg: colors.status.orangeLight, text: colors.status.orangeText, dot: colors.status.orange };
      case 'red':
        return { bg: colors.status.redLight, text: colors.status.redText, dot: colors.status.red };
      case 'blue':
        return { bg: colors.status.blueLight, text: colors.status.blueText, dot: colors.status.blue };
      case 'purple':
        return { bg: colors.status.purpleLight, text: colors.status.purpleText, dot: colors.status.purple };
      case 'gray':
      default:
        return { bg: colors.status.grayLight, text: colors.status.grayText, dot: colors.status.gray };
    }
  };

  const c = getColors();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: c.bg,
          borderColor: c.dot,
          borderWidth: 1,
          shadowColor: c.dot,
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.25,
          shadowRadius: 4,
        },
        size === 'small' ? styles.small : styles.medium,
      ]}
    >
      {iconName ? (
        <Ionicons name={iconName} size={size === 'small' ? 12 : 14} color={c.text} style={styles.icon} />
      ) : (
        <View style={[styles.dot, { backgroundColor: c.dot }]} />
      )}
      <Text style={[styles.text, { color: c.text }, size === 'small' ? styles.smallText : styles.mediumText]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  small: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  medium: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  icon: {
    marginRight: 4,
  },
  text: {
    fontWeight: '600',
  },
  smallText: {
    fontSize: 11,
  },
  mediumText: {
    fontSize: 13,
  },
});
