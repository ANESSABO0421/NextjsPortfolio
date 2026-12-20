"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { navigation, site } from "@/lib/site";
import { getLenis } from "@/lib/stores";
import { scrollToHash, usePageTransition } from "@/components/providers/transition-provider";
import TransitionLink from "@/components/ui/transition-link";

// One livery colour per link.
const paint = [
  { background: "#1d2021", color: "var(--white)" },
  { background: "#232526", color: "var(--white)" },
  { background: "#282828", color: "var(--white)" },
  { background: "#32302f", color: "var(--white)" },
  { background: "var(--yellow)", color: "var(--ink)" },
];

/**
 * The small-screen menu. Every link is a painted stripe that drives in from
 * the right; picking one swells it over the whole screen, the page moves
 * underneath, and the stripe drives off the other side.
 */
export default function Menu() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  // Set while a link is carrying the visitor away, so nothing interrupts it.
  const leaving = useRef(false);
  const pathname = usePathname();
  const { navigate } = usePageTransition();

  useEffect(
    () => () => {
      timeline.current?.kill();
    },
    []
  );

  const parts = () => {
    const root = dialogRef.current!;
    return {
      root,
      bands: gsap.utils.toArray<HTMLElement>("li", root),
      words: gsap.utils.toArray<HTMLElement>("li strong", root),
      bars: gsap.utils.toArray<HTMLElement>("[data-bar]", root),
    };
  };

  const open = () => {
    const { root, bands, words, bars } = parts();
    timeline.current?.kill();
    leaving.current = false;
    root.showModal();
    getLenis()?.stop();
    // Not "all": the stripes keep their paint in inline styles too.
    gsap.set(bands, { clearProps: "transform,flexGrow" });
    gsap.set(bars, { clearProps: "height,paddingBlock" });
    if (prefersReducedMotion()) {
      gsap.set([...words, ...bars], { clearProps: "all" });
      return;
    }
    timeline.current = gsap
      .timeline()
      .fromTo(bars, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0)
      .fromTo(bands, { xPercent: 101 }, { xPercent: 0, duration: 0.75, stagger: 0.065, ease: "expo.out" }, 0)
      .fromTo(
        words,
        { x: "45vw", fontStretch: "75%" },
        { x: 0, fontStretch: "100%", duration: 0.95, stagger: 0.065, ease: "expo.out" },
        0.08
      );
  };

  const finish = () => {
    dialogRef.current?.close();
    leaving.current = false;
  };

  const close = () => {
    if (leaving.current) return;
    const { bands, words, bars } = parts();
    timeline.current?.kill();
    const done = () => {
      finish();
      getLenis()?.start();
    };
    if (prefersReducedMotion()) return done();
    leaving.current = true;
    timeline.current = gsap
      .timeline({ onComplete: done })
      .to(words, { fontStretch: "75%", duration: 0.35, ease: "power2.in" }, 0)
      .to([...bands].reverse(), { xPercent: 101, duration: 0.45, stagger: 0.045, ease: "power3.in" }, 0)
      .to(bars, { opacity: 0, duration: 0.2 }, 0.4);
  };

  const go = (index: number, href: string, label: string) => {
    if (leaving.current) return;
    const { bands, words, bars } = parts();
    const url = new URL(href, window.location.href);
    const samePage = url.pathname === pathname;
    const jump = () => {
      if (url.hash) scrollToHash(url.hash, true);
      else if (getLenis()) getLenis()?.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
    };
    timeline.current?.kill();

    if (prefersReducedMotion()) {
      finish();
      getLenis()?.start();
      if (samePage) jump();
      else navigate(href, { label });
      return;
    }

    leaving.current = true;
    const others = bands.filter((_, i) => i !== index);
    // The route changes behind the menu; its own stripes take over from this one.
    // No label there, since this stripe is already showing the name.
    if (!samePage) navigate(href);
    timeline.current = gsap
      .timeline({
        onComplete: () => {
          finish();
          if (samePage) getLenis()?.start();
        },
      })
      .set([bands, words], { xPercent: 0, x: 0 })
      .to(bars, { height: 0, paddingBlock: 0, opacity: 0, duration: 0.6, ease: "expo.inOut" }, 0)
      .to(others, { flexGrow: 0.0001, duration: 0.6, ease: "expo.inOut" }, 0)
      .to(words[index], { fontStretch: "120%", duration: 0.6, ease: "expo.inOut" }, 0)
      .add(() => {
        if (samePage) jump();
      }, 0.66)
      .to(bands[index], { xPercent: -101, duration: 0.65, ease: "power3.inOut" }, samePage ? 0.75 : 0.98);
  };

  return (
    <>
      <button type="button" className="menu-btn" aria-haspopup="dialog" onClick={open}>
        Menu
      </button>
      <dialog
        ref={dialogRef}
        className="menu"
        aria-label="Menu"
        data-lenis-prevent
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <div data-bar className="menu-bar">
          <span>{site.name}</span>
          <button type="button" onClick={close}>
            Close
          </button>
        </div>
        <ul>
          {navigation.map((item, i) => (
            <li key={item.href} style={paint[i]}>
              <TransitionLink
                href={item.href}
                label={item.label}
                aria-current={pathname === item.href ? "page" : undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  go(i, item.href, item.label);
                }}
              >
                <span className="menu-no mono">{String(i + 1).padStart(2, "0")}</span>
                <strong className="display">{item.label}</strong>
                <span className="menu-arrow" aria-hidden>→</span>
              </TransitionLink>
            </li>
          ))}
        </ul>
        <div data-bar className="menu-bar">
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </div>
      </dialog>
    </>
  );
}
