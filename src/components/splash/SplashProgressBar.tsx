import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface SplashProgressBarProps {
  duration?: number; // duration in ms to reach 100%
  onComplete?: () => void;
}

/**
 * SplashProgressBar: A thin, elegant green loading bar with a luminous tip
 * and minimalist "Loading..." indicator matching the Hotstar launch aesthetic.
 */
export const SplashProgressBar: React.FC<SplashProgressBarProps> = ({
  duration = 2400,
  onComplete,
}) => {
  const progressAnim = useRef(new Animated.Value(0)).current;
  const textFadeAnim = useRef(new Animated.Value(0)).current;
  const [statusText, setStatusText] = useState('Loading...');

  useEffect(() => {
    // Fade in the loading indicator shortly after launch
    Animated.timing(textFadeAnim, {
      toValue: 1,
      duration: 500,
      delay: 350,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    // Progress line animation
    Animated.timing(progressAnim, {
      toValue: 1,
      duration,
      useNativeDriver: false, // needed for width interpolation
    }).start(({ finished }) => {
      if (finished && onComplete) {
        onComplete();
      }
    });

    // Dynamic subtle loading steps for feedback
    const t1 = setTimeout(() => setStatusText('Initializing secure network...'), 900);
    const t2 = setTimeout(() => setStatusText('Preparing animal welfare portal...'), 1700);
    const t3 = setTimeout(() => setStatusText('Ready'), 2350);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [progressAnim, textFadeAnim, duration, onComplete]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={[styles.container, { opacity: textFadeAnim }]}>
      {/* Outer track */}
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { width: progressWidth }]}>
          <LinearGradient
            colors={['#0F4C4A', '#1FA36B', '#00D29E']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Luminous glow point at the tip */}
          <View style={styles.glowTip} />
        </Animated.View>
      </View>

      {/* Loading text */}
      <Text style={styles.loadingText}>{statusText}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 40,
  },
  track: {
    width: 200,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 2,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 12,
  },
  fill: {
    height: '100%',
    borderRadius: 2,
    position: 'relative',
  },
  glowTip: {
    position: 'absolute',
    right: 0,
    top: -1,
    width: 6,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
    shadowColor: '#00D29E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  loadingText: {
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: '500',
    color: '#8EA4B8',
    textTransform: 'uppercase',
  },
});
