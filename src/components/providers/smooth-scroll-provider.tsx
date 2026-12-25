"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, isTouchDevice, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import { setLenis } from "@/lib/stores";

/**
 * Smooths the wheel only. Touch scrolling is already smooth, and anyone who
 * asked for less motion gets the browser's own scrolling. Lenis runs on GSAP's
 * ticker so it, ScrollTrigger and the paper all share one frame loop.
 */
export default function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let cancelled = false;
    // Web fonts swapping in move every trigger's start and end.
    void document.fonts?.ready.then(() => {
      if (!cancelled) ScrollTrigger.refresh();
    });
    if (isTouchDevice() || prefersReducedMotion()) {
      return () => {
        cancelled = true;
      };
    }

    const lenis = new Lenis({ autoRaf: false, lerp: 0.11, wheelMultiplier: 1, stopInertiaOnNavigate: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    // Lag smoothing would let scroll-linked motion drift after a dropped frame.
    gsap.ticker.lagSmoothing(0);
    setLenis(lenis);

    return () => {
      cancelled = true;
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return <>{children}</>;
}
