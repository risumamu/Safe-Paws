/**
 * SafePaws AI — Design System & Color Tokens
 * Theme: Elite Glassmorphism & Luxury Jewel
 * (Frosted crystal surfaces, specular glowing borders, deep obsidian depth, and luminous jewel accents)
 */

export const glassmorphicTheme = {
  // Primary Jewel: Royal Cyber Indigo & Electric Iris
  primary: '#6366F1',
  primaryDark: '#4F46E5',
  primaryLight: '#818CF8',
  primaryMuted: 'rgba(99, 102, 241, 0.16)',

  // Secondary Jewel: Luminous Cyber Emerald
  secondary: '#10B981',
  secondaryDark: '#059669',
  secondaryLight: 'rgba(16, 185, 129, 0.16)',

  // Deep Canvas & Glass Surfaces
  background: '#080B14', // Deep Luxury Obsidian Canvas
  surface: 'rgba(18, 24, 38, 0.78)', // Frosted Dark Crystal Glass
  surfaceSubtle: 'rgba(255, 255, 255, 0.04)', // Ultra-subtle glass tint
  surfaceAlt: 'rgba(255, 255, 255, 0.08)', // Elevated frosted glass container
  surfaceGlass: 'rgba(255, 255, 255, 0.06)',
  surfaceHighlight: 'rgba(255, 255, 255, 0.12)',

  // Specular Borders & Frosted Reflections
  border: 'rgba(255, 255, 255, 0.12)', // Crisp specular frosted border
  borderSubtle: 'rgba(255, 255, 255, 0.06)', // Soft translucent edge
  borderDark: 'rgba(255, 255, 255, 0.22)', // Specular highlight rim
  borderGlow: 'rgba(99, 102, 241, 0.35)', // Ambient jewel edge glow

  // Crystalline Typography (High-contrast WCAG AA)
  text: '#F8FAFC', // Pure Ice White
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8', // Frosted Platinum Slate
  textMuted: '#64748B', // Cool Titanium Gray
  textLight: '#FFFFFF',
  textInverse: '#080B14', // Obsidian Inverse

  // Elite Jewel Accents
  accentSapphire: '#38BDF8', // Celestial Ice Sapphire
  accentGold: '#F59E0B', // Champagne Amber
  accentRose: '#F43F5E', // Imperial Ruby Rose
  accentAmethyst: '#A855F7', // Royal Amethyst
  accentTeal: '#14B8A6', // Cyber Neon Teal

  // Status visual language (Frosted glass pills with glowing jewel edges)
  status: {
    green: '#10B981', // Verified / Safe
    greenLight: 'rgba(16, 185, 129, 0.14)',
    greenText: '#34D399',

    orange: '#F59E0B', // In-Review / Pending
    orangeLight: 'rgba(245, 158, 11, 0.14)',
    orangeText: '#FBBF24',

    red: '#F43F5E', // Urgent / Bite Alert
    redLight: 'rgba(244, 63, 94, 0.16)',
    redText: '#FB7185',

    blue: '#38BDF8', // Adoption / Medical Check
    blueLight: 'rgba(56, 189, 248, 0.14)',
    blueText: '#38BDF8',

    purple: '#A855F7', // Official Verification
    purpleLight: 'rgba(168, 85, 247, 0.14)',
    purpleText: '#C084FC',

    gray: '#94A3B8',
    grayLight: 'rgba(148, 163, 184, 0.10)',
    grayText: '#CBD5E1',
  },

  // Priority mapping (Luminous Frosted Glass Cards)
  priority: {
    low: { bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.35)', text: '#34D399', dot: '#10B981' },
    medium: { bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.35)', text: '#FBBF24', dot: '#F59E0B' },
    high: { bg: 'rgba(244, 63, 94, 0.15)', border: 'rgba(244, 63, 94, 0.40)', text: '#FB7185', dot: '#F43F5E' },
    emergency: { bg: 'rgba(244, 63, 94, 0.25)', border: 'rgba(244, 63, 94, 0.60)', text: '#FFFFFF', dot: '#F43F5E' },
  },
};

// Active theme default is Elite Glassmorphism & Jewel
export const colors = glassmorphicTheme;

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
