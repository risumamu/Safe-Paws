import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Platform } from 'react-native';

interface PulseGlowProps {
  size?: number;
  glowColor?: string;
}

/**
 * PulseGlow: Hotstar-style soft pulsating radial glow behind the logo.
 * Gently expands and fades in a continuous loop to create depth and energy.
 */
export const PulseGlow: React.FC<PulseGlowProps> = ({
  size = 180,
  glowColor = '#1FA36B',
}) => {
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1600,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1600,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const scale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.22],
  });

  const outerOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.22, 0.45],
  });

  const innerOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 0.75],
  });

  return (
    <View style={[styles.container, { width: size * 1.5, height: size * 1.5 }]} pointerEvents="none">
      {/* Outer soft halo */}
      <Animated.View
        style={[
          styles.outerHalo,
          {
            width: size * 1.4,
            height: size * 1.4,
            borderRadius: (size * 1.4) / 2,
            backgroundColor: glowColor,
            opacity: outerOpacity,
            transform: [{ scale }],
          },
        ]}
      />

      {/* Mid vibrant glow */}
      <Animated.View
        style={[
          styles.midHalo,
          {
            width: size * 1.05,
            height: size * 1.05,
            borderRadius: (size * 1.05) / 2,
            backgroundColor: glowColor,
            opacity: innerOpacity,
            transform: [{ scale }],
          },
        ]}
      />

      {/* Core bright emission */}
      <View
        style={[
          styles.coreGlow,
          {
            width: size * 0.7,
            height: size * 0.7,
            borderRadius: (size * 0.7) / 2,
            backgroundColor: '#00D29E',
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  outerHalo: {
    position: 'absolute',
    ...Platform.select({
      web: {
        filter: 'blur(45px)',
      },
      default: {
        shadowColor: '#1FA36B',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.9,
        shadowRadius: 40,
      },
    }),
  },
  midHalo: {
    position: 'absolute',
    ...Platform.select({
      web: {
        filter: 'blur(28px)',
      },
      default: {
        shadowColor: '#1FA36B',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 25,
      },
    }),
  },
  coreGlow: {
    position: 'absolute',
    opacity: 0.35,
    ...Platform.select({
      web: {
        filter: 'blur(16px)',
      },
      default: {
        shadowColor: '#00D29E',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.7,
        shadowRadius: 15,
      },
    }),
  },
});
