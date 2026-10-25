import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

/**
 * SpatialBackground — Deep Cosmic Atmosphere with Refractive Optical Orbs.
 * 
 * In Spatial Computing, deep cosmic hues (#080B11 / #0B0F19) paired with
 * blurred vibrant chromatic orbs produce realistic light bounce through
 * floating frosted glass layers.
 */
export const SpatialBackground: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  return (
    <View style={styles.container}>
      {/* Deep Cosmic Base Gradient */}
      <LinearGradient
        colors={['#080C16', '#0B0F1D', '#06080F']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Optical Orb 1: Cyan / Electric Blue (Top Left Specular Zone) */}
      <View style={[styles.orb, styles.orbCyan]} pointerEvents="none" />

      {/* Optical Orb 2: Deep Indigo / Violet (Center Right Spatial Atmosphere) */}
      <View style={[styles.orb, styles.orbViolet]} pointerEvents="none" />

      {/* Optical Orb 3: Emerald / Mint Glow (Bottom Left Medical / Safety Tone) */}
      <View style={[styles.orb, styles.orbEmerald]} pointerEvents="none" />

      {/* Content Layer */}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080C16',
    position: 'relative',
  },
  orb: {
    position: 'absolute',
    borderRadius: 9999,
  },
  orbCyan: {
    top: -40,
    left: -60,
    width: width * 0.85,
    height: width * 0.85,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    filter: 'blur(75px)',
  } as any,
  orbViolet: {
    top: height * 0.35,
    right: -80,
    width: width * 0.9,
    height: width * 0.9,
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    filter: 'blur(90px)',
  } as any,
  orbEmerald: {
    bottom: -60,
    left: -40,
    width: width * 0.8,
    height: width * 0.8,
    backgroundColor: 'rgba(16, 185, 129, 0.10)',
    filter: 'blur(80px)',
  } as any,
});
