import React from 'react';
import { StyleSheet, View, ViewProps, ViewStyle, Platform } from 'react-native';

export interface SpatialGlassCardProps extends ViewProps {
  children?: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  contentStyle?: ViewStyle | ViewStyle[];
  zLevel?: number;
  blurAmount?: number;
  borderRadius?: number;
  glowColor?: string;
  hasBorderGradient?: boolean;
  tint?: 'dark' | 'light' | 'default';
  interactive?: boolean;
}

/**
 * SpatialGlassCard — Midnight Slate Navy Card
 * Solid, rich oceanic card with clean border and elevated depth.
 */
export const SpatialGlassCard: React.FC<SpatialGlassCardProps> = ({
  children,
  style,
  contentStyle,
  borderRadius = 18,
  ...rest
}) => {
  return (
    <View
      style={[
        styles.cardContainer,
        {
          borderRadius,
        },
        style,
      ]}
      {...rest}
    >
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#0F2236',
    borderWidth: 1,
    borderColor: '#1B3858',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
    position: 'relative',
    overflow: 'hidden',
  },
  content: {
    position: 'relative',
    zIndex: 1,
  },
});
