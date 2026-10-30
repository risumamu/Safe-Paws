import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { PulseGlow } from './PulseGlow';
import { ShimmerSweep } from './ShimmerSweep';
import { SplashProgressBar } from './SplashProgressBar';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SplashScreenViewProps {
  onAnimationComplete?: () => void;
  /** Minimum duration in ms before screen fades out */
  minDuration?: number;
}

/**
 * SplashScreenView: Hotstar-style cinematic animated launch screen for SAFEPAWS.
 *
 * Visual hierarchy:
 * 1. Deep gradient canvas: Navy #0B1F2A -> Midnight #071822 -> Dark Teal #0F4C4A
 * 2. Soft green pulsating radial glow
 * 3. Centered logo with bounce scale (0.6 -> 1.0) & single shimmer sweep
 * 4. Staggered typography: "SAFEPAWS" white bold sans-serif + "Locate • Protect • Care"
 * 5. Minimalist bottom progress bar and loading feedback
 * 6. Smooth exit fade transition
 */
export const SplashScreenView: React.FC<SplashScreenViewProps> = ({
  onAnimationComplete,
  minDuration = 2700,
}) => {
  // Screen-level fade for seamless exit transition
  const screenFadeAnim = useRef(new Animated.Value(1)).current;

  // 1. Logo animations (fade + bounce scale)
  const logoFadeAnim = useRef(new Animated.Value(0)).current;
  const logoScaleAnim = useRef(new Animated.Value(0.6)).current;

  // 3. App Name animations (fade + slide up)
  const nameFadeAnim = useRef(new Animated.Value(0)).current;
  const nameSlideAnim = useRef(new Animated.Value(24)).current;

  // 4. Tagline animations (fade + slight slide)
  const taglineFadeAnim = useRef(new Animated.Value(0)).current;
  const taglineSlideAnim = useRef(new Animated.Value(10)).current;

  // Logo box size
  const logoSize = Math.min(136, SCREEN_WIDTH * 0.34);

  useEffect(() => {
    // 1. Logo Entrance (0ms - 800ms) with bounce spring
    Animated.parallel([
      Animated.timing(logoFadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.spring(logoScaleAnim, {
        toValue: 1,
        friction: 6.5,
        tension: 55,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();

    // 3. App Name slides up and fades in after the logo (~400ms delay)
    const nameTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(nameFadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.spring(nameSlideAnim, {
          toValue: 0,
          friction: 8,
          tension: 60,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    }, 420);

    // 4. Tagline fades in after the name (~750ms delay)
    const taglineTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(taglineFadeAnim, {
          toValue: 1,
          duration: 550,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(taglineSlideAnim, {
          toValue: 0,
          duration: 550,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    }, 780);

    // 7. Smooth exit fade transition to next screen after minDuration
    const exitTimer = setTimeout(() => {
      Animated.timing(screenFadeAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (finished && onAnimationComplete) {
          onAnimationComplete();
        }
      });
    }, minDuration);

    return () => {
      clearTimeout(nameTimer);
      clearTimeout(taglineTimer);
      clearTimeout(exitTimer);
    };
  }, [
    logoFadeAnim,
    logoScaleAnim,
    nameFadeAnim,
    nameSlideAnim,
    taglineFadeAnim,
    taglineSlideAnim,
    screenFadeAnim,
    minDuration,
    onAnimationComplete,
  ]);

  return (
    <Animated.View style={[styles.container, { opacity: screenFadeAnim }]}>
      <StatusBar style="light" />

      {/* Full-screen dark gradient background: Navy #0B1F2A to Dark Teal #0F4C4A */}
      <LinearGradient
        colors={['#0B1F2A', '#081720', '#0B2428', '#0F4C4A']}
        locations={[0, 0.45, 0.78, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Center Hero Block */}
      <View style={styles.centerStage}>
        {/* 2. Soft green radial glow pulsing behind logo */}
        <PulseGlow size={logoSize * 1.3} glowColor="#1FA36B" />

        {/* 1. Centered Logo with bounce scale and shimmer sweep */}
        <Animated.View
          style={[
            styles.logoWrapper,
            {
              width: logoSize,
              height: logoSize,
              opacity: logoFadeAnim,
              transform: [{ scale: logoScaleAnim }],
            },
          ]}
        >
          <Image
            source={require('../../../assets/images/logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />

          {/* 5. A shimmer sweeps across the logo once */}
          <ShimmerSweep
            width={logoSize}
            height={logoSize}
            delay={1050}
            duration={850}
          />
        </Animated.View>

        {/* 3. App Name: "SAFEPAWS" in bold, clean sans-serif, white */}
        <Animated.View
          style={[
            styles.nameContainer,
            {
              opacity: nameFadeAnim,
              transform: [{ translateY: nameSlideAnim }],
            },
          ]}
        >
          <Text style={styles.brandTitle}>SAFEPAWS</Text>
        </Animated.View>

        {/* 4. Tagline: "Locate • Protect • Care" in light grey with letter spacing */}
        <Animated.View
          style={[
            styles.taglineContainer,
            {
              opacity: taglineFadeAnim,
              transform: [{ translateY: taglineSlideAnim }],
            },
          ]}
        >
          <Text style={styles.tagline}>LOCATE  •  PROTECT  •  CARE</Text>
        </Animated.View>
      </View>

      {/* 6. Bottom Progress Bar & Loading Indicator */}
      <View style={styles.bottomStage}>
        <SplashProgressBar duration={minDuration - 350} />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1F2A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerStage: {
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 20,
    marginTop: -20,
  },
  logoWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginBottom: 26,
    ...Platform.select({
      web: {
        filter: 'drop-shadow(0 12px 24px rgba(31, 163, 107, 0.35))',
      },
      default: {
        shadowColor: '#1FA36B',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.45,
        shadowRadius: 20,
        elevation: 10,
      },
    }),
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  nameContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 4.5,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif-condensed',
      default: 'system-ui, -apple-system, sans-serif',
    }),
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  taglineContainer: {
    alignItems: 'center',
  },
  tagline: {
    color: '#B2C6D5',
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: 2.8,
    textAlign: 'center',
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif-medium',
      default: 'system-ui, -apple-system, sans-serif',
    }),
  },
  bottomStage: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 52 : 38,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
