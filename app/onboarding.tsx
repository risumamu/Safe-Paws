import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius } from '../src/theme/colors';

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
    badge: '🌴 AI Incident Triage',
    title: 'Report. Protect. Rescue.',
    description:
      'Report injured, aggressive, or vulnerable street dogs in seconds. Real-time GPS pinpointing and smart triage alert local rescue teams immediately.',
    accentColor: colors.primary,
  },
  {
    id: '2',
    icon: 'qr-code-outline',
    badge: '⚡ Digital Identity & Passports',
    title: 'Track Every Paw in the City',
    description:
      'Every community dog gets a secure QR digital passport. Citizens, veterinarians, and NGOs can check rabies vaccinations, sterilization, and health history on-demand.',
    accentColor: colors.secondary,
  },
  {
    id: '3',
    icon: 'people',
    badge: '🌆 Smart Connected Community',
    title: 'Build a Safer Vice City',
    description:
      'Connect citizens with verified NGOs, licensed veterinarians, and municipal health officers. Collaborate seamlessly to prevent conflicts and ensure ethical welfare.',
    accentColor: colors.accentSunset,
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
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Top Header with Skip */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Ionicons name="paw" size={24} color={colors.primary} />
          <Text style={styles.brandName}>SafePaws 🌴</Text>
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
          <View style={styles.iconInner}>
            <Ionicons name={currentSlide.icon} size={72} color={currentSlide.accentColor} />
          </View>
        </View>

        {/* Feature Badge */}
        <View
          style={[
            styles.badge,
            {
              borderColor: currentSlide.accentColor,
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
                        backgroundColor: currentSlide.accentColor,
                        shadowColor: currentSlide.accentColor,
                      },
                    ]
                  : null,
              ]}
            />
          ))}
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={[
            styles.primaryButton,
            {
              backgroundColor: currentSlide.accentColor,
              shadowColor: currentSlide.accentColor,
            },
          ]}
          onPress={handleNext}
          activeOpacity={0.88}
        >
          <Text style={styles.buttonText}>
            {currentIndex === SLIDES.length - 1 ? 'Enter Vice City' : 'Next'}
          </Text>
          <Ionicons
            name={currentIndex === SLIDES.length - 1 ? 'arrow-forward' : 'chevron-forward'}
            size={20}
            color="#FFFFFF"
            style={{ marginLeft: 6 }}
          />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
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
    color: colors.primary,
    letterSpacing: -0.3,
  },
  skipButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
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
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: colors.surface,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 8,
  },
  iconInner: {
    width: 126,
    height: 126,
    borderRadius: 63,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 23,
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
    backgroundColor: colors.borderDark,
  },
  activeDot: {
    width: 24,
    height: 8,
    borderRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: borderRadius.md,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
