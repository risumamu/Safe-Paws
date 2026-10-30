/**
 * SafePaws AI — Design System & Color Tokens
 * Theme: Midnight Oceanic Navy & Vibrant Mint Teal (Matches Official SafePaws UI Reference)
 */

export const safePawsTheme = {
  // Primary Signature: Vibrant Mint Teal (Screen 1, 5, 7, 9, 10, 17)
  primary: '#00D29E', // Vibrant Mint Teal (Buttons, Active Icons, Brand Paw)
  primaryDark: '#00B88A', // Deep Mint
  primaryLight: '#34E4B5', // Bright Mint
  primaryMuted: 'rgba(0, 210, 158, 0.14)',

  // Secondary Accents: Clinical & Analytics
  secondary: '#38BDF8', // Sky Blue (View Map tile)
  secondaryDark: '#0284C7',
  secondaryLight: 'rgba(56, 189, 248, 0.14)',

  // Dashboard 4-Tile Palette (Screen 7)
  tiles: {
    mint: { bg: 'rgba(0, 210, 158, 0.16)', border: '#00D29E', text: '#00D29E', icon: '#00D29E' },
    coral: { bg: 'rgba(255, 107, 107, 0.16)', border: '#FF6B6B', text: '#FF6B6B', icon: '#FF6B6B' },
    purple: { bg: 'rgba(167, 139, 250, 0.16)', border: '#A78BFA', text: '#A78BFA', icon: '#A78BFA' },
    blue: { bg: 'rgba(56, 189, 248, 0.16)', border: '#38BDF8', text: '#38BDF8', icon: '#38BDF8' },
  },

  // Deep Midnight Oceanic Canvas & Rich Navy Cards
  background: '#08131F', // Deep Midnight Navy Canvas
  surface: '#0F2236', // Rich Slate Navy Card
  surfaceSubtle: '#0B1A2C', // Container fill / Input background
  surfaceAlt: '#16314D', // Elevated / Active container
  surfaceGlass: 'rgba(15, 34, 54, 0.95)',
  surfaceHighlight: 'rgba(255, 255, 255, 0.05)',

  // Structural Navy Borders
  border: '#1B3858', // Slate Navy border
  borderSubtle: '#12273D',
  borderDark: '#234973',
  borderGlow: 'rgba(0, 210, 158, 0.25)',

  // High-Contrast Clean Typography
  text: '#FFFFFF', // Pure White Header & Title
  textPrimary: '#FFFFFF',
  textSecondary: '#94A8C0', // Soft Slate Gray-Blue
  textMuted: '#627D98', // Muted Slate
  textLight: '#CBD5E1',
  textInverse: '#08131F', // Dark Navy text on Mint buttons

  // Multi-Category Accents
  accentSapphire: '#38BDF8', // Sky Blue
  accentGold: '#F59E0B', // Amber / Incidents
  accentRose: '#FF6B6B', // Coral Red / Emergency
  accentAmethyst: '#A78BFA', // Soft Purple
  accentTeal: '#00D29E', // Mint Teal

  // Status visual language
  status: {
    green: '#00D29E', // Active / Verified / Safe
    greenLight: 'rgba(0, 210, 158, 0.14)',
    greenText: '#00E5AE',

    orange: '#F59E0B', // Pending / Review
    orangeLight: 'rgba(245, 158, 11, 0.14)',
    orangeText: '#FBBF24',

    red: '#FF6B6B', // Incident / Bite / Emergency
    redLight: 'rgba(255, 107, 107, 0.15)',
    redText: '#FF8787',

    blue: '#38BDF8', // Telemetry / Map / Medical
    blueLight: 'rgba(56, 189, 248, 0.14)',
    blueText: '#7DD3FC',

    purple: '#A78BFA', // Statutory / Official
    purpleLight: 'rgba(167, 139, 250, 0.14)',
    purpleText: '#C4B5FD',

    gray: '#627D98',
    grayLight: 'rgba(98, 125, 152, 0.12)',
    grayText: '#94A8C0',
  },

  // Priority mapping
  priority: {
    low: { bg: 'rgba(0, 210, 158, 0.14)', border: 'rgba(0, 210, 158, 0.4)', text: '#00E5AE', dot: '#00D29E' },
    medium: { bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.4)', text: '#FBBF24', dot: '#F59E0B' },
    high: { bg: 'rgba(255, 107, 107, 0.16)', border: 'rgba(255, 107, 107, 0.4)', text: '#FF8787', dot: '#FF6B6B' },
    emergency: { bg: 'rgba(255, 107, 107, 0.28)', border: '#FF6B6B', text: '#FFFFFF', dot: '#FF6B6B' },
  },
};

export const glassmorphicTheme = safePawsTheme;
export const colors = safePawsTheme;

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
  xl: 20,
  full: 9999,
};
