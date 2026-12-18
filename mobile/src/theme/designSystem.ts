import { Platform } from 'react-native';

/**
 * Tixora website design tokens ported to React Native Expo.
 * Mirrors frontend/src/app/globals.css (:root, .admin-theme, .checkout-page).
 */
export const FontFamilies = {
  jakarta: {
    '100': 'PlusJakartaSans_200ExtraLight',
    '200': 'PlusJakartaSans_200ExtraLight',
    '300': 'PlusJakartaSans_300Light',
    '400': 'PlusJakartaSans_400Regular',
    normal: 'PlusJakartaSans_400Regular',
    '500': 'PlusJakartaSans_500Medium',
    '600': 'PlusJakartaSans_600SemiBold',
    '700': 'PlusJakartaSans_700Bold',
    bold: 'PlusJakartaSans_700Bold',
    '800': 'PlusJakartaSans_800ExtraBold',
    '900': 'PlusJakartaSans_800ExtraBold',
  } as Record<string, string>,
} as const;

export const Radii = {
  xs: 8,
  sm: 10,
  md: 12,
  lg: 14,
  xl: 18,
  xxl: 24,
  dialog: 26,
  pill: 9999,
} as const;

export const Spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

/**
 * Admin / Super Admin / Staff operational theme.
 * Matches .admin-theme in frontend/src/app/globals.css and frontend/src/app/admin/*.tsx.
 */
export const AdminTheme = {
  colors: {
    canvas: '#f4f7ff',
    canvasSoft: '#f8faff',
    canvasDeep: '#f3f6ff',
    surface: '#ffffff',
    surfaceMuted: '#f8f9fd',
    surfaceSubtle: '#fafbff',
    surfaceTint: '#f2f4fc',
    inputBg: '#fbfcff',
    inputReadOnly: '#f1f4f9',

    ink: '#252a54',
    inkDeep: '#202b5c',
    inkSecondary: '#343960',
    body: '#4b5373',
    bodySecondary: '#535b7a',
    muted: '#646f92',
    mutedLight: '#7781a1',
    placeholder: '#8f98b2',

    border: '#e7e9f4',
    borderStrong: '#dce2f4',
    borderInput: '#dfe4f0',
    borderDivider: '#edf0f7',

    primary: '#4f46e5',
    primaryDark: '#4338ca',
    primaryHighlight: '#6262d8',
    primarySoft: '#eef0ff',
    primaryTint: '#f2f1ff',
    primaryBorder: '#c7d2fe',
    primaryRing: '#8b80e6',

    violet: '#7c3aed',
    violetSoft: '#f5f3ff',
    blue: '#2563eb',
    blueSoft: '#eff6ff',
    purple: '#9333ea',
    purpleSoft: '#faf5ff',

    emerald: '#047857',
    emeraldText: '#065f46',
    emeraldBg: '#ecfdf5',
    emeraldBorder: '#a7f3d0',

    amber: '#a16207',
    amberBg: '#fffbeb',
    amberBorder: '#fde68a',

    rose: '#be123c',
    roseText: '#9f1239',
    roseBg: '#fff1f2',
    roseBorder: '#fecdd3',

    slate: '#475569',
    slateBg: '#f1f5f9',
    slateBorder: '#cbd5e1',

    scrim: 'rgba(17, 24, 58, 0.52)',
  },
  gradients: {
    primary: ['#4f46e5', '#7c3aed'] as const,
    action: ['#4f66d8', '#7959d9'] as const,
    avatar: ['#2563eb', '#8b5cf6'] as const,
    avatarSoft: ['#586fe2', '#8b5dd7'] as const,
    profileSave: ['#075985', '#4f46e5'] as const,
    headerSoft: ['#eef3ff', '#f5f0ff'] as const,
  },
  shadow: {
    panel: Platform.select({
      ios: {
        shadowColor: '#434e8c',
        shadowOpacity: 0.06,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 2 },
      default: {
        shadowColor: '#434e8c',
        shadowOpacity: 0.05,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      },
    }),
    lift: Platform.select({
      ios: {
        shadowColor: '#142050',
        shadowOpacity: 0.18,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 },
      },
      android: { elevation: 6 },
      default: {
        shadowColor: '#142050',
        shadowOpacity: 0.16,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 },
      },
    }),
    cta: Platform.select({
      ios: {
        shadowColor: '#4f46e5',
        shadowOpacity: 0.22,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 5 },
      },
      android: { elevation: 3 },
      default: {
        shadowColor: '#4f46e5',
        shadowOpacity: 0.2,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 5 },
      },
    }),
  },
} as const;

/**
 * Customer / Public storefront theme tokens.
 * Matches :root, .landing-page, and .checkout-page in frontend/src/app/globals.css.
 */
export const CustomerTheme = {
  colors: {
    canvas: '#fffdf2',
    canvasLavender: '#f5f2ff',
    canvasMuted: '#f7f4fa',
    surface: '#ffffff',
    ink: '#071653',
    inkSecondary: '#211a39',
    body: '#51486c',
    muted: '#5c6482',
    primary: '#6264b5',
    primaryVivid: '#7048e8',
    secondary: '#eeebf4',
    accent: '#e6eefb',
    accentText: '#3156ad',
    gold: '#a8843f',
    goldSoft: '#c9a86a',
    border: '#e8e5ef',
    borderLavender: '#e4def5',
  },
} as const;
