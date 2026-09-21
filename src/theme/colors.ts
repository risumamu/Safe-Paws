/**
 * SafePaws AI — Design System & Color Tokens
 * Theme: Golden Paws & Biscuit (Canine Welfare & Dog-Centric Design)
 */

export const dogTheme = {
  primary: '#D97706', // Warm Golden Honey / Retriever Coat
  primaryDark: '#B45309', // Warm Chestnut Brown
  primaryLight: '#FBBF24', // Sunlit Golden Fur
  primaryMuted: '#FEF3C7', // Soft Biscuit Cream

  secondary: '#059669', // Fresh Park Green / Grass
  secondaryLight: '#D1FAE5',

  background: '#FDFBF7', // Cozy Oat Milk / Warm Parchment
  surface: '#FFFFFF', // Pure White Card Surface
  surfaceSubtle: '#F7F4EE', // Warm Biscuit Surface
  surfaceAlt: '#F1EDE4', // Warm Oat Container
  border: '#EBE5D8', // Soft Sand Border
  borderSubtle: '#F5EFE6',
  borderDark: '#D6CDC0',

  text: '#2D1F17', // Deep Warm Espresso Fur
  textPrimary: '#2D1F17',
  textSecondary: '#6B5E55', // Warm Bark Gray
  textMuted: '#A3968C', // Warm Sandstone
  textLight: '#FDFBF7',
  textInverse: '#FFFFFF',

  // Canine-Inspired Special Accents
  accentDogNose: '#FF6B8B', // Soft Puppy Nose Pink
  accentGolden: '#F59E0B', // Golden Retriever Amber
  accentParkGreen: '#059669', // Park Stroll Green
  accentSky: '#0284C7', // Blue Collar Ribbon
  accentWarmBrown: '#78350F', // Chocolate Lab Fur

  // Status visual language (Warm, high-visibility caring badges)
  status: {
    green: '#059669', // Verified / Vaccinated
    greenLight: '#ECFDF5',
    greenText: '#065F46',

    orange: '#D97706', // In-Review / Needs Booster
    orangeLight: '#FEF3C7',
    orangeText: '#92400E',

    red: '#DC2626', // Urgent / Bite Alert
    redLight: '#FEE2E2',
    redText: '#991B1B',

    blue: '#0284C7', // Adoption / Medical Check
    blueLight: '#E0F2FE',
    blueText: '#0369A1',

    purple: '#7C3AED', // Official Verification
    purpleLight: '#F3E8FF',
    purpleText: '#5B21B6',

    gray: '#64748B',
    grayLight: '#F1F5F9',
    grayText: '#334155',
  },

  // Priority mapping (Warm Caring Visuals)
  priority: {
    low: { bg: '#ECFDF5', border: '#A7F3D0', text: '#065F46', dot: '#059669' },
    medium: { bg: '#FEF3C7', border: '#FDE68A', text: '#92400E', dot: '#D97706' },
    high: { bg: '#FEE2E2', border: '#FECACA', text: '#991B1B', dot: '#DC2626' },
    emergency: { bg: '#7F1D1D', border: '#991B1B', text: '#FFFFFF', dot: '#EF4444' },
  },
};

// Active theme default is Golden Paws & Biscuit
export const colors = dogTheme;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
};

export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};
