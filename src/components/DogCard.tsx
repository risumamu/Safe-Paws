import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Dog } from '../types';
import { colors, borderRadius, spacing } from '../theme/colors';
import { StatusBadge } from './StatusBadge';
import { formatDistance } from '../utils/distance';

interface DogCardProps {
  dog: Dog;
  onPress: () => void;
  showDistance?: boolean;
}

export const DogCard: React.FC<DogCardProps> = ({ dog, onPress, showDistance = true }) => {
  const isVaccinated = dog.vaccinationStatus === 'vaccinated';
  const isAvailable = dog.adoptionStatus === 'available';

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={styles.card}>
      <Image source={{ uri: dog.photoUrl }} style={styles.image} resizeMode="cover" />
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.name} numberOfLines={1}>
            🐕 {dog.name}
          </Text>
          <Text style={styles.dogId}>{dog.dogId}</Text>
        </View>

        {showDistance && (
          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={13} color={colors.textSecondary} />
            <Text style={styles.distanceText}>{formatDistance(dog.distanceKm)}</Text>
            <Text style={styles.dotSeparator}>•</Text>
            <Text style={styles.attributeText} numberOfLines={1}>
              {dog.age}
            </Text>
          </View>
        )}

        <View style={styles.badgeRow}>
          <StatusBadge
            label={isVaccinated ? 'Vaccinated' : 'Not Vaccinated'}
            tone={isVaccinated ? 'green' : 'red'}
            iconName={isVaccinated ? 'shield-checkmark' : 'alert-circle'}
          />
          {isAvailable && (
            <StatusBadge
              label="For Adoption"
              tone="blue"
              iconName="heart"
            />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
    marginBottom: spacing.md,
  },
  image: {
    width: '100%',
    height: 145,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  content: {
    padding: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  dogId: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryLight,
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.borderDark,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  distanceText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 3,
    fontWeight: '500',
  },
  dotSeparator: {
    marginHorizontal: 5,
    color: colors.textMuted,
  },
  attributeText: {
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
});
