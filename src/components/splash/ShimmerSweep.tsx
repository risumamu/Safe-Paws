import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface ShimmerSweepProps {
  width: number;
  height: number;
  delay?: number;
  duration?: number;
}

/**
 * ShimmerSweep: A light beam sweeps diagonally across the logo once,
 * creating a cinematic, premium Hotstar/Disney+ sheen effect.
 */
export const ShimmerSweep: React.FC<ShimmerSweepProps> = ({
  width,
  height,
  delay = 1100,
  duration = 850,
}) => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }, delay);

    return () => clearTimeout(timer);
  }, [shimmerAnim, delay, duration]);

  const translateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-width * 1.5, width * 1.8],
  });

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 0.1, 0.9, 1],
    outputRange: [0, 0.95, 0.95, 0],
  });

  return (
    <View style={[styles.container, { width, height }]} pointerEvents="none">
      <Animated.View
        style={[
          styles.shimmerBar,
          {
            width: width * 0.55,
            height: height * 2.2,
            opacity,
            transform: [
              { translateX },
              { rotate: '25deg' },
            ],
          },
        ]}
      >
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0)',
            'rgba(232, 247, 240, 0.15)',
            'rgba(255, 255, 255, 0.65)',
            'rgba(232, 247, 240, 0.15)',
            'rgba(255, 255, 255, 0)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
    zIndex: 10,
    borderRadius: 24,
  },
  shimmerBar: {
    position: 'absolute',
    top: -40,
    left: 0,
  },
});
