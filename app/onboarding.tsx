import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius } from '../src/theme/colors';
import { SpatialBackground } from '../src/components/spatial';

const { width } = Dimensions.get('window');

interface Slide {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  badge: string;
  title: string;
  description: string;
  accentColor: string;
}

const SLIDES: Slide[] = [
  {
    id: '1',
    icon: 'shield-checkmark',
    badge: 'Field Triage & Rescue',
    title: 'Protect Community Animals',
    description:
      'Report injured or distressed community dogs in seconds. Intelligent AI screening and real-time GPS alert verified NGO responders immediately.',
    accentColor: colors.primary,
  },
  {
    id: '2',
    icon: 'qr-code-outline',
    badge: 'Digital Health Registry',
    title: 'Digital QR Medical Record',
    description:
      'Every community dog receives a digital health profile. Instantly verify rabies vaccination tags, sterilization (ABC), and clinical history with one scan.',
    accentColor: colors.secondary,
  },
  {
    id: '3',
    icon: 'business-outline',
    badge: 'Municipal & Shelter Network',
    title: 'Coordinated Animal Welfare',
    description:
      'Connect citizens with authorized animal shelters, accredited veterinarians, and municipal health officers for care and adoption.',
    accentColor: colors.accentAmethyst,
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const handleFinish = async () => {
    try {
      await AsyncStorage.setItem('@safepaws_onboarding_completed', 'true');
    } catch (e) {
      console.warn('Error saving onboarding flag:', e);
    }
    router.replace('/(auth)/login');
  };

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      Animated.sequence([
        Animated.timing(fadeAnim, { toValue: 0.2, duration: 150, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      ]).start();
      setCurrentIndex(currentIndex + 1);
    } else {
      handleFinish();
    }
  };

  const currentSlide = SLIDES[currentIndex];

  return (
    <SpatialBackground>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />

        {/* Top Header with Skip */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <Ionicons name="paw" size={24} color={colors.primary} />
            <Text style={styles.brandName}>SafePaws <Text style={{ color: colors.primary }}>AI</Text></Text>
          </View>

          {currentIndex < SLIDES.length - 1 ? (
            <TouchableOpacity style={styles.skipButton} onPress={handleFinish}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 50 }} />
          )}
        </View>

        {/* Main Slide Content */}
        <Animated.View style={[styles.slideContainer, { opacity: fadeAnim }]}>
          {/* Large Illustration Icon */}
          <View
            style={[
              styles.iconCircle,
              {
                borderColor: currentSlide.accentColor,
                shadowColor: currentSlide.accentColor,
              },
            ]}
          >
            <View style={[styles.iconInner, { backgroundColor: 'rgba(15, 34, 54, 0.9)' }]}>
              <Ionicons name={currentSlide.icon} size={64} color={currentSlide.accentColor} />
            </View>
          </View>

          {/* Feature Badge */}
          <View
            style={[
              styles.badge,
              {
                borderColor: `${currentSlide.accentColor}66`,
                backgroundColor: `${currentSlide.accentColor}18`,
              },
            ]}
          >
            <Text style={[styles.badgeText, { color: currentSlide.accentColor }]}>
              {currentSlide.badge}
            </Text>
          </View>

          {/* Title */}
          <Text style={styles.title}>{currentSlide.title}</Text>

          {/* Description */}
          <Text style={styles.description}>{currentSlide.description}</Text>
        </Animated.View>

        {/* Bottom Controls */}
        <View style={styles.bottomBar}>
          {/* Pagination Dots */}
          <View style={styles.dotsContainer}>
            {SLIDES.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  index === currentIndex
                    ? [
                        styles.activeDot,
                        {
                          backgroundColor: colors.primary,
                          shadowColor: colors.primary,
                        },
                      ]
                    : null,
                ]}
              />
            ))}
          </View>

          {/* Action Button */}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleNext}
            activeOpacity={0.88}
          >
            <Text style={styles.buttonText}>
              {currentIndex === SLIDES.length - 1 ? 'Get Started 🐾' : 'Next'}
            </Text>
            <Ionicons
              name={currentIndex === SLIDES.length - 1 ? 'arrow-forward' : 'chevron-forward'}
              size={20}
              color={colors.textInverse}
              style={{ marginLeft: 6 }}
            />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SpatialBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandName: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  skipButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  slideContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.surface,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
  iconInner: {
    width: 106,
    height: 106,
    borderRadius: 53,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
  bottomBar: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  activeDot: {
    width: 24,
    height: 8,
    borderRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: 'rgba(0, 210, 158, 0.4)',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonText: {
    color: colors.textInverse,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
