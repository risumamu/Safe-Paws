import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Platform, ViewStyle, Animated } from 'react-native';
import { Accelerometer } from 'expo-sensors';

export interface SpatialGyroWrapperProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  intensity?: number;
  maxAngleRad?: number;
  disabled?: boolean;
}

/**
 * SpatialGyroWrapper — Dynamic 3D Parallax & Depth Controller.
 * 
 * Pillar 2 of Spatial Computing:
 * Translates mobile gyroscope / accelerometer hardware sensor readings into
 * real-time 3D perspective matrix transformations with jitter dampening.
 */
export const SpatialGyroWrapper: React.FC<SpatialGyroWrapperProps> = ({
  children,
  style,
  intensity = 1.0,
  maxAngleRad = 0.12, // approx 7 degrees maximum tilt
  disabled = false,
}) => {
  const [pitch, setPitch] = useState<number>(0);
  const [roll, setRoll] = useState<number>(0);

  const pitchRef = useRef<number>(0);
  const rollRef = useRef<number>(0);

  useEffect(() => {
    if (disabled) return;

    let subscription: any = null;

    if (Platform.OS !== 'web') {
      try {
        // Set update frequency to ~30ms (33Hz) for responsive 60fps tracking without battery drain
        Accelerometer.setUpdateInterval(30);

        subscription = Accelerometer.addListener((event) => {
          // Low-pass exponential smoothing filter to eliminate sensor jitter
          const targetPitch = event.y * -0.05 * intensity;
          const targetRoll = event.x * 0.05 * intensity;

          pitchRef.current = pitchRef.current * 0.82 + targetPitch * 0.18;
          rollRef.current = rollRef.current * 0.82 + targetRoll * 0.18;

          const clampedPitch = Math.max(-maxAngleRad, Math.min(maxAngleRad, pitchRef.current));
          const clampedRoll = Math.max(-maxAngleRad, Math.min(maxAngleRad, rollRef.current));

          setPitch(clampedPitch);
          setRoll(clampedRoll);
        });
      } catch (err) {
        console.warn('[Spatial UI] Accelerometer sensor unavailable:', err);
      }
    } else {
      // Web desktop interactive 3D parallax on mouse hover
      const handleMouseMove = (e: MouseEvent) => {
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;
        const normX = (e.clientX - centerX) / centerX;
        const normY = (e.clientY - centerY) / centerY;

        const targetPitch = normY * -0.06 * intensity;
        const targetRoll = normX * 0.06 * intensity;

        setPitch(Math.max(-maxAngleRad, Math.min(maxAngleRad, targetPitch)));
        setRoll(Math.max(-maxAngleRad, Math.min(maxAngleRad, targetRoll)));
      };

      if (typeof window !== 'undefined') {
        window.addEventListener('mousemove', handleMouseMove);
      }

      return () => {
        if (typeof window !== 'undefined') {
          window.removeEventListener('mousemove', handleMouseMove);
        }
      };
    }

    return () => {
      if (subscription && subscription.remove) {
        subscription.remove();
      }
    };
  }, [disabled, intensity, maxAngleRad]);

  const transformStyle = disabled
    ? {}
    : {
        transform: [
          { perspective: 900 },
          { rotateX: `${pitch}rad` },
          { rotateY: `${roll}rad` },
        ],
      };

  return (
    <View style={[styles.container, transformStyle, style]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // Hardware acceleration hint
    backfaceVisibility: 'hidden',
  },
});
