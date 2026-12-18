"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface SplashScreenProps {
  duration?: number;
  showOnce?: boolean;
  className?: string;
  onComplete?: () => void;
}

const SPLASH_STORAGE_KEY = "tixora-splash-seen";
const OPEN_DURATION = 800;

export function SplashScreen({
  duration = 3000,
  showOnce = false,
  className,
  onComplete,
}: SplashScreenProps) {
  const [visible, setVisible] = useState(false);
  const [checking, setChecking] = useState(true);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    let hasSeen = false;
    if (showOnce && typeof window !== "undefined") {
      try {
        hasSeen =
          window.sessionStorage.getItem(SPLASH_STORAGE_KEY) === "true" ||
          window.sessionStorage.getItem("concertix-splash-seen") === "true";
        if (!hasSeen) window.sessionStorage.setItem(SPLASH_STORAGE_KEY, "true");
      } catch {
        hasSeen = false;
      }
    }

    let openTimer = 0;
    let finishTimer = 0;
    const previousOverflow = document.body.style.overflow;
    const beginTimer = window.setTimeout(() => {
      setChecking(false);

      if (hasSeen) {
        setVisible(false);
        onComplete?.();
        return;
      }

      setVisible(true);
      setOpening(false);
      document.body.style.overflow = "hidden";

      const safeDuration = Math.max(OPEN_DURATION + 300, duration);
      const openingDelay = Math.max(0, safeDuration - OPEN_DURATION);

      openTimer = window.setTimeout(() => {
        setOpening(true);
      }, openingDelay);

      finishTimer = window.setTimeout(() => {
        setVisible(false);
        document.body.style.overflow = previousOverflow;
        onComplete?.();
      }, safeDuration);
    }, 0);

    return () => {
      window.clearTimeout(beginTimer);
      window.clearTimeout(openTimer);
      window.clearTimeout(finishTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [duration, onComplete, showOnce]);

  if (checking || !visible) return null;

  return (
    <div
      className={cn(
        "splash-screen fixed inset-0 z-[100] flex min-h-[100dvh] items-center justify-center overflow-hidden text-white",
        opening && "splash-screen-opening",
        className,
      )}
      role="status"
      aria-live="polite"
      aria-label="Memuat Tixora"
    >
      <div
        aria-hidden="true"
        className="splash-shutter splash-shutter-left"
      />
      <div
        aria-hidden="true"
        className="splash-shutter splash-shutter-right"
      />
      <div className="splash-exit-content relative z-10 flex w-[calc(100%-2rem)] max-w-lg flex-col items-center">
        <div className="splash-content flex w-full flex-col items-center px-6 py-10 text-center">
          <div className="relative mb-7 flex items-center justify-center">
            <Image
              src="/tixora1.png"
              alt="Tixora"
              width={260}
              height={158}
              priority
              className="relative h-auto w-56 object-contain drop-shadow-[0_0_36px_rgba(168,85,247,0.35)] sm:w-72"
            />
          </div>

          <h1 className="sr-only">Tixora</h1>

          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#c084fc]">
            Your next moment awaits.
          </p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-[#c4b8d5]">
            Menyiapkan pengalaman konser terbaik untukmu.
          </p>

          <div className="mt-8 h-1.5 w-48 overflow-hidden rounded-full border border-[#a855f7]/25 bg-[#21162f]">
            <div
              className="splash-progress h-full w-full origin-left rounded-full bg-gradient-to-r from-[#7c3aed] via-[#d946ef] to-[#a855f7] shadow-[0_0_14px_rgba(192,132,252,0.65)]"
              style={{
                animationDuration: `${Math.max(1, duration - OPEN_DURATION)}ms`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default SplashScreen;
