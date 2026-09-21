/**
 * SafePaws AI — Design System & Color Tokens
 * Theme: GTA Vice City (1980s Miami Synthwave Neon)
 */

export const viceCityTheme = {
  primary: '#FF2A85', // Vice City Hot Magenta / Neon Pink
  primaryDark: '#D90368',
  primaryLight: '#FF70A6',
  primaryMuted: 'rgba(255, 42, 133, 0.18)',

  secondary: '#00F0FF', // Electric Miami Cyan / Aqua
  secondaryLight: 'rgba(0, 240, 255, 0.15)',

  background: '#0D0221', // Deep Vice City Midnight Purple / Obsidian
  surface: '#1A0B2E', // Dark Synthwave Card Surface
  surfaceSubtle: '#240B47',
  surfaceAlt: '#2D1254',
  border: '#3B1D61', // Neon Purple Outline
  borderSubtle: '#250E42',
  borderDark: '#5E2CA5',

  text: '#FFFFFF',
  textPrimary: '#FFFFFF',
  textSecondary: '#E0AAFF', // Soft Neon Lilac
  textMuted: '#9D4EDD', // Muted Synthwave Lavender
  textLight: '#FFFFFF',
  textInverse: '#0D0221',

  // 1980s Vice City Special Accents
  accentSunset: '#FF9E00', // Miami Sunset Amber
  accentCyan: '#00F0FF',
  accentPink: '#FF2A85',
  accentNeonGreen: '#39FF14',

  // Status visual language (Vibrant High-Contrast Neon Synthwave)
  status: {
    green: '#00F0FF', // Electric Cyan
    greenLight: 'rgba(0, 240, 255, 0.15)',
    greenText: '#00F0FF',

    orange: '#FF9E00', // Sunset Gold
    orangeLight: 'rgba(255, 158, 0, 0.15)',
    orangeText: '#FFB703',

    red: '#FF0055', // Neon Hot Crimson
    redLight: 'rgba(255, 0, 85, 0.15)',
    redText: '#FF3377',

    blue: '#7209B7', // Vice Purple
    blueLight: 'rgba(114, 9, 183, 0.25)',
    blueText: '#C77DFF',

    purple: '#F72585',
    purpleLight: 'rgba(247, 37, 133, 0.2)',
    purpleText: '#FF70A6',

    gray: '#6C757D',
    grayLight: 'rgba(108, 117, 125, 0.2)',
    grayText: '#C8B6FF',
  },

  // Priority mapping (Neon Outlines and Glowing Cards)
  priority: {
    low: { bg: 'rgba(0, 240, 255, 0.12)', border: '#00F0FF', text: '#00F0FF', dot: '#00F0FF' },
    medium: { bg: 'rgba(255, 158, 0, 0.12)', border: '#FF9E00', text: '#FF9E00', dot: '#FF9E00' },
    high: { bg: 'rgba(255, 0, 85, 0.15)', border: '#FF0055', text: '#FF0055', dot: '#FF0055' },
    emergency: { bg: '#590219', border: '#FF0055', text: '#FFFFFF', dot: '#FF0055' },
  },
};

export const classicTheme = {
  primary: '#0D9488',
  primaryDark: '#0F766E',
  primaryLight: '#2DD4BF',
  primaryMuted: '#CCFBF1',

  secondary: '#059669',
  secondaryLight: '#D1FAE5',

  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceSubtle: '#F1F5F9',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  borderSubtle: '#F1F5F9',
  borderDark: '#CBD5E1',

  text: '#0F172A',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  textLight: '#F8FAFC',
  textInverse: '#FFFFFF',

  accentSunset: '#F59E0B',
  accentCyan: '#0D9488',
  accentPink: '#EC4899',
  accentNeonGreen: '#10B981',

  status: {
    green: '#10B981',
    greenLight: '#D1FAE5',
    greenText: '#065F46',

    orange: '#F59E0B',
    orangeLight: '#FEF3C7',
    orangeText: '#92400E',

    red: '#EF4444',
    redLight: '#FEE2E2',
    redText: '#991B1B',

    blue: '#3B82F6',
    blueLight: '#DBEAFE',
    blueText: '#1E40AF',

    purple: '#8B5CF6',
    purpleLight: '#EDE9FE',
    purpleText: '#5B21B6',

    gray: '#64748B',
    grayLight: '#F1F5F9',
    grayText: '#334155',
  },

  priority: {
    low: { bg: '#ECFDF5', border: '#A7F3D0', text: '#065F46', dot: '#10B981' },
    medium: { bg: '#FFFBEB', border: '#FDE68A', text: '#92400E', dot: '#F59E0B' },
    high: { bg: '#FEF2F2', border: '#FECACA', text: '#991B1B', dot: '#EF4444' },
    emergency: { bg: '#7F1D1D', border: '#991B1B', text: '#FFFFFF', dot: '#F87171' },
  },
};

// Active theme default is GTA Vice City
export const colors = viceCityTheme;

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
