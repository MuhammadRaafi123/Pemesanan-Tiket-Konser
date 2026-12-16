import { Platform, StatusBar, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type BreakpointTier = 'narrow' | 'phone' | 'tablet' | 'desktop';

export function useSafeTopInset() {
  const insets = useSafeAreaInsets();
  if (insets.top > 0) return insets.top;
  return Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0;
}

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const topInset = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0);
  const bottomInset = insets.bottom;

  const tier: BreakpointTier =
    width < 360 ? 'narrow' :
    width < 600 ? 'phone' :
    width < 900 ? 'tablet' : 'desktop';

  const isNarrow = tier === 'narrow';
  const isPhone = tier === 'phone';
  const isTablet = tier === 'tablet';
  const isDesktop = tier === 'desktop';

  const gutter = isNarrow ? 14 : isPhone ? 18 : isTablet ? 24 : 32;
  const maxContentWidth = isDesktop ? 1080 : isTablet ? 760 : undefined;
  const safeHorizontal = Math.max(insets.left, insets.right);
  const containerWidth = Math.min(width - safeHorizontal * 2, maxContentWidth ?? width - safeHorizontal * 2);
  const innerWidth = Math.max(containerWidth - gutter * 2, 240);

  const getColumns = (kind: 'events' | 'compactEvents' | 'artists' | 'services' | 'options') => {
    if (kind === 'events') {
      if (isDesktop) return 3;
      if (isTablet) return 2;
      return 1;
    }
    if (kind === 'compactEvents' || kind === 'services' || kind === 'options') {
      if (isDesktop) return 4;
      if (isTablet) return 3;
      if (isNarrow) return 1;
      return 2;
    }
    // artists
    if (isDesktop) return 4;
    if (isTablet) return 3;
    if (isNarrow) return 1;
    return 2;
  };

  const getCardWidth = (columns: number, gap: number, availableWidth = innerWidth) => {
    if (columns <= 1) return availableWidth;
    return Math.floor((availableWidth - gap * (columns - 1)) / columns);
  };

  return {
    width,
    height,
    tier,
    isNarrow,
    isPhone,
    isTablet,
    isDesktop,
    insets,
    topInset,
    bottomInset,
    gutter,
    maxContentWidth,
    containerWidth,
    innerWidth,
    getColumns,
    getCardWidth,
  };
}
