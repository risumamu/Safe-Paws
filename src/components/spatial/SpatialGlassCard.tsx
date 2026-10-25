import React from 'react';
import { StyleSheet, View, ViewProps, ViewStyle, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

export interface SpatialGlassCardProps extends ViewProps {
  children?: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  contentStyle?: ViewStyle | ViewStyle[];
  zLevel?: number; // 1 (base), 2 (standard), 3 (elevated), 4 (floating)
  blurAmount?: number;
  borderRadius?: number;
  glowColor?: string; // Specular rim glow color
  hasBorderGradient?: boolean;
  tint?: 'dark' | 'light' | 'default';
  interactive?: boolean;
}

/**
 * SpatialGlassCard — Core Apple VisionOS / Spatial Computing UI Primitive for SafePaws AI.
 * 
 * Pillars implemented:
 * 1. Physical Glass Slabs & Refraction: Dynamic backdrop blur with translucent optical fill.
 * 2. Specular Highlights: Top-left light source linear gradient border mimicking fixed ambient lighting.
 * 3. Elevated Z-Axis Depth: Multi-layer ambient drop shadow + subtle neon edge glow.
 */
export const SpatialGlassCard: React.FC<SpatialGlassCardProps> = ({
  children,
  style,
  contentStyle,
  zLevel = 2,
  blurAmount = 30,
  borderRadius = 22,
  glowColor = '#00E5FF',
  hasBorderGradient = true,
  tint = 'dark',
  ...rest
}) => {
  const clampedZ = Math.max(1, Math.min(4, zLevel));
  const elevationOffset = clampedZ * 4;

  const shadowStyles = {
    shadowColor: glowColor,
    shadowOffset: { width: 0, height: 4 + elevationOffset },
    shadowOpacity: 0.12 * clampedZ,
    shadowRadius: 12 + elevationOffset * 2,
    elevation: elevationOffset * 2,
  };

  return (
    <View
      style={[
        styles.outerContainer,
        {
          borderRadius,
          ...shadowStyles,
        },
        style,
      ]}
      {...rest}
    >
      {/* Dynamic Native / Web Blur Filter */}
      <BlurView
        intensity={Platform.OS === 'android' ? Math.min(50, blurAmount) : blurAmount}
        tint={tint}
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius,
            overflow: 'hidden',
          },
        ]}
      />

      {/* Optical Glass Slabs & Refraction Fill */}
      <View
        style={[
          StyleSheet.absoluteFill,
          styles.opticalFill,
          {
            borderRadius,
          },
        ]}
      />

      {/* Top-Edge Specular Light Refraction (Simulating fixed top-left overhead illumination) */}
      {hasBorderGradient && (
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0.28)', // Bright top-left specular highlight
            'rgba(255, 255, 255, 0.08)',
            'rgba(255, 255, 255, 0.02)', // Fades towards bottom-right
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius,
              borderWidth: 1.2,
              borderColor: 'transparent',
            },
          ]}
          pointerEvents="none"
        />
      )}

      {/* Subtle neon spatial edge light bounce */}
      <View
        style={[
          styles.specularBorder,
          {
            borderRadius,
            borderColor: 'rgba(255, 255, 255, 0.16)',
          },
        ]}
        pointerEvents="none"
      />

      {/* Card Content Container */}
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: Platform.select({
      web: 'rgba(15, 23, 42, 0.45)',
      default: 'rgba(15, 23, 42, 0.55)',
    }),
  },
  opticalFill: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(190%)',
          WebkitBackdropFilter: 'blur(20px) saturate(190%)',
        } as any)
      : {}),
  },
  specularBorder: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1,
  },
  content: {
    position: 'relative',
    zIndex: 1,
  },
});
