import { Image } from 'expo-image';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

const SPLASH_DURATION = 3200;
const EXIT_DURATION = 950;
const PROGRESS_WIDTH = 192;

export function TixoraSplashOverlay({ onComplete }: { onComplete?: () => void }) {
  const [visible, setVisible] = useState(true);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const hasStarted = useRef(false);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animations = useRef<Animated.CompositeAnimation[]>([]);
  const [motion] = useState(() => ({
    leftShutter: new Animated.Value(0),
    rightShutter: new Animated.Value(0),
    contentOpacity: new Animated.Value(0),
    contentOffset: new Animated.Value(18),
    contentScale: new Animated.Value(0.96),
    progress: new Animated.Value(0),
  }));

  useEffect(() => () => {
    if (exitTimer.current) clearTimeout(exitTimer.current);
    animations.current.forEach((animation) => animation.stop());
  }, []);

  if (!visible) return null;

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width <= 0 || height <= 0) return;
    setViewport({ width, height });
    if (hasStarted.current) return;
    hasStarted.current = true;

    if (Platform.OS !== 'web') {
      void ExpoSplashScreen.hideAsync().catch(() => undefined);
    }

    const entrance = Animated.parallel([
      Animated.timing(motion.contentOpacity, {
        toValue: 1,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(motion.contentOffset, {
        toValue: 0,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(motion.contentScale, {
        toValue: 1,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    const progressAnimation = Animated.timing(motion.progress, {
      toValue: 1,
      duration: SPLASH_DURATION - EXIT_DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animations.current = [entrance, progressAnimation];
    entrance.start();
    progressAnimation.start();

    exitTimer.current = setTimeout(() => {
      const exit = Animated.parallel([
        Animated.timing(motion.leftShutter, {
          toValue: -(width / 2 + 2),
          duration: EXIT_DURATION,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(motion.rightShutter, {
          toValue: width / 2 + 2,
          duration: EXIT_DURATION,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(motion.contentOpacity, {
          toValue: 0,
          duration: 650,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(motion.contentScale, {
          toValue: 0.96,
          duration: EXIT_DURATION,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]);
      animations.current = [exit];
      exit.start(({ finished }) => {
        if (!finished) return;
        setVisible(false);
        onComplete?.();
      });
    }, SPLASH_DURATION - EXIT_DURATION);
  };

  const progressWidth = motion.progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, PROGRESS_WIDTH],
  });
  const shutterWidth = viewport.width / 2 + 2;

  return (
    <View
      onLayout={handleLayout}
      pointerEvents="auto"
      accessibilityLabel="Memuat Tixora"
      accessibilityLiveRegion="polite"
      style={styles.overlay}
    >
      <Animated.View style={[styles.shutter, styles.leftShutter, { width: shutterWidth, transform: [{ translateX: motion.leftShutter }] }]}>
        <Svg pointerEvents="none" width={shutterWidth} height={viewport.height} viewBox={`0 0 ${shutterWidth} ${viewport.height}`}>
          <Defs>
            <LinearGradient id="tixoraLeftShutterGlow" x1="0" y1="0" x2={String(shutterWidth)} y2="0" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#7c3aed" stopOpacity="0" />
              <Stop offset="1" stopColor="#7c3aed" stopOpacity="0.18" />
            </LinearGradient>
          </Defs>
          <Rect width={shutterWidth} height={viewport.height} fill="url(#tixoraLeftShutterGlow)" />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.shutter, { left: viewport.width / 2, width: shutterWidth, transform: [{ translateX: motion.rightShutter }] }]}>
        <Svg pointerEvents="none" width={shutterWidth} height={viewport.height} viewBox={`0 0 ${shutterWidth} ${viewport.height}`}>
          <Defs>
            <LinearGradient id="tixoraRightShutterGlow" x1="0" y1="0" x2={String(shutterWidth)} y2="0" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#7c3aed" stopOpacity="0.18" />
              <Stop offset="1" stopColor="#7c3aed" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect width={shutterWidth} height={viewport.height} fill="url(#tixoraRightShutterGlow)" />
        </Svg>
      </Animated.View>

      <Animated.View style={[styles.content, { opacity: motion.contentOpacity, transform: [{ translateY: motion.contentOffset }, { scale: motion.contentScale }] }]}>
        <Image
          source={require('@/assets/images/tixora-logo.png')}
          contentFit="contain"
          accessibilityLabel="Tixora"
          style={styles.logo}
        />
        <Text style={styles.tagline}>YOUR NEXT MOMENT AWAITS.</Text>
        <Text style={styles.description}>Menyiapkan pengalaman konser terbaik untukmu.</Text>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressWidth }]}>
            <Svg width={PROGRESS_WIDTH} height={4} viewBox={`0 0 ${PROGRESS_WIDTH} 4`}>
              <Defs>
                <LinearGradient id="tixoraSplashGradient" x1="0" y1="0" x2={String(PROGRESS_WIDTH)} y2="0" gradientUnits="userSpaceOnUse">
                  <Stop offset="0" stopColor="#7c3aed" />
                  <Stop offset="0.55" stopColor="#d946ef" />
                  <Stop offset="1" stopColor="#a855f7" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width={PROGRESS_WIDTH} height="4" rx="2" fill="url(#tixoraSplashGradient)" />
            </Svg>
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutter: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: '#0b0815',
  },
  leftShutter: { left: 0 },
  content: {
    zIndex: 1,
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    width: 224,
    height: 136,
    marginBottom: 28,
    shadowColor: '#a855f7',
    shadowOpacity: 0.35,
    shadowRadius: 28,
    elevation: 12,
  },
  tagline: {
    color: '#c084fc',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 3,
    textAlign: 'center',
  },
  description: {
    maxWidth: 270,
    marginTop: 12,
    color: '#c4b8d5',
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
  },
  progressTrack: {
    width: PROGRESS_WIDTH,
    height: 6,
    marginTop: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(168,85,247,0.25)',
    borderRadius: 999,
    backgroundColor: '#21162f',
  },
  progressFill: {
    height: 4,
    overflow: 'hidden',
    borderRadius: 999,
  },
});
