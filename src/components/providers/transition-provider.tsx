"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { getLenis } from "@/lib/stores";

export interface NavigateOptions {
  /** Shown large on the curtain while the next route loads. */
  label?: string;
}

interface TransitionContextValue {
  navigate: (href: string, options?: NavigateOptions) => void;
}

const TransitionContext = createContext<TransitionContextValue | null>(null);

export function usePageTransition() {
  const context = useContext(TransitionContext);
  if (!context) throw new Error("usePageTransition must be used within <TransitionProvider>");
  return context;
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Scrolls to a section on the current page, accounting for pin spacers. */
export function scrollToHash(hash: string, immediate = false) {
  const target = hash ? document.querySelector<HTMLElement>(hash) : null;
  const lenis = getLenis();
  if (!target) return;
  if (lenis) {
    lenis.scrollTo(target, immediate ? { immediate: true, force: true } : { duration: 1.6, force: true });
  } else {
    target.scrollIntoView({ behavior: immediate ? "auto" : "smooth" });
  }
}

/**
 * Route transitions: the three livery stripes drive across the screen one
 * after another, the route swaps underneath, and they drive off the far side.
 */
export default function TransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const overlayRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLElement>(null);
  const activeRef = useRef(false);
  const commitRef = useRef<{ path: string; resolve: () => void } | null>(null);

  // A navigation counts as done once the new pathname has rendered.
  useEffect(() => {
    const pending = commitRef.current;
    if (pending && pending.path === pathname) {
      commitRef.current = null;
      pending.resolve();
    }
  }, [pathname]);

  const navigate = useCallback(
    (href: string, options: NavigateOptions = {}) => {
      if (activeRef.current) return;
      const url = new URL(href, window.location.href);

      // Same page: just scroll there.
      if (url.pathname === window.location.pathname) {
        if (url.hash) scrollToHash(url.hash);
        else if (getLenis()) getLenis()?.scrollTo(0, { duration: 1.6, force: true });
        else window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const overlay = overlayRef.current;
      const label = labelRef.current;
      if (!overlay || !label) {
        router.push(href);
        return;
      }

      activeRef.current = true;
      const reduce = prefersReducedMotion();
      const lenis = getLenis();
      lenis?.stop();

      label.textContent = options.label ?? "";
      const bands = overlay.querySelectorAll("i");
      gsap.set(overlay, { visibility: "visible", pointerEvents: "auto" });

      const enter = gsap.timeline();
      if (reduce) {
        gsap.set(bands, { xPercent: 0, x: 0, opacity: 0 });
        enter.to(bands, { opacity: 1, duration: 0.2 });
      } else {
        gsap.set(bands, { x: 0, xPercent: -101, opacity: 1 });
        enter
          .to(bands, { xPercent: 0, duration: 0.65, stagger: 0.09, ease: "power3.inOut" })
          .fromTo(
            label,
            { opacity: 0, fontStretch: "75%" },
            { opacity: 1, fontStretch: "110%", duration: 0.6, ease: "expo.out" },
            0.5
          );
      }

      const run = async () => {
        await enter;

        const committed = new Promise<void>((resolve) => {
          commitRef.current = { path: url.pathname, resolve };
          window.setTimeout(resolve, 3000);
        });
        router.push(url.pathname + url.search + url.hash, { scroll: false });
        await committed;
        commitRef.current = null;

        // Let the new page's layout effects (pins, splits) settle first.
        await nextFrame();
        await nextFrame();
        ScrollTrigger.refresh();
        // Lenis still holds the previous page's height and would clamp to it.
        lenis?.resize();
        if (url.hash) {
          scrollToHash(url.hash, true);
        } else {
          window.scrollTo(0, 0);
          lenis?.scrollTo(0, { immediate: true, force: true });
        }
        lenis?.start();
        const exit = gsap.timeline();
        exit.to(label, { opacity: 0, duration: 0.2 });
        if (reduce) exit.to(bands, { opacity: 0, duration: 0.2 });
        else exit.to([...bands].reverse(), { xPercent: 101, duration: 0.65, stagger: 0.09, ease: "power3.inOut" }, 0.05);
        await exit;

        gsap.set(overlay, { visibility: "hidden", pointerEvents: "none" });
        activeRef.current = false;
        // A refresh puts back the scroll position it remembers, which can still
        // be the previous page's. Forget it, and hold the current one.
        const y = window.scrollY;
        ScrollTrigger.clearScrollMemory();
        ScrollTrigger.refresh();
        if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
      };

      void run();
    },
    [router]
  );

  const value = useMemo(() => ({ navigate }), [navigate]);

  return (
    <TransitionContext.Provider value={value}>
      {children}

      <div ref={overlayRef} aria-hidden className="curtain">
        <i style={{ background: "var(--green)" }} />
        <i style={{ background: "var(--white)" }} />
        <i style={{ background: "var(--maroon)" }} />
        <strong ref={labelRef} className="display" />
      </div>
    </TransitionContext.Provider>
  );
}
