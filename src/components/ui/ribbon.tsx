"use client";

import { useRef } from "react";
import { gsap, isTouchDevice, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { whenIntroDone } from "@/lib/stores";

// Paths are normalised to this length. GSAP rounds px values to whole numbers,
// so a length of 1 would snap between hidden and drawn.
const LENGTH = 2000;

type Point = readonly [number, number];

/** Mirrors --stripe in globals.css. */
export const stripeWidth = () =>
  Math.min(120, Math.max(44, Math.min(window.innerWidth * 0.075, window.innerHeight * 0.11)));
export const gutterWidth = () => Math.min(72, Math.max(20, window.innerWidth * 0.042));

/** A path through right-angled points with rounded corners. */
export function route(points: Point[], radius: number) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    const a = Math.hypot(x - px, y - py) || 1;
    const b = Math.hypot(nx - x, ny - y) || 1;
    const r = Math.min(radius, a, b);
    const sx = x - ((x - px) / a) * r;
    const sy = y - ((y - py) / a) * r;
    const ex = x + ((nx - x) / b) * r;
    const ey = y + ((ny - y) / b) * r;
    const turn = (x - px) * (ny - y) - (y - py) * (nx - x);
    d += `L${sx} ${sy}A${r} ${r} 0 0 ${turn > 0 ? 1 : 0} ${ex} ${ey}`;
  }
  const [lx, ly] = points[points.length - 1];
  return `${d}L${lx} ${ly}`;
}

const liveries = {
  maroon: ["var(--maroon)", "var(--white)", "var(--green)"],
  sky: ["var(--sky)", "var(--ink)", "var(--yellow)"],
} as const;

interface RibbonProps {
  /** Returns the path for the current size; re-run on every refresh. */
  build: (width: number, height: number, host: HTMLElement) => string;
  livery?: keyof typeof liveries;
  /**
   * "scroll" draws across the host's scroll range; "follow" keeps the tip level
   * with the reader on long downward paths; "load" draws once, after `delay`.
   */
  draw?: "scroll" | "follow" | "load";
  delay?: number;
  duration?: number;
  ease?: string;
  start?: string;
  end?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * The stripe. One path stroked three times at narrowing widths gives a
 * symmetrical livery band that can turn any corner.
 */
export default function Ribbon({
  build,
  livery = "maroon",
  draw = "scroll",
  delay = 0,
  duration = 1,
  ease = "none",
  start = "top 75%",
  end = "bottom 75%",
  className = "",
  style,
}: RibbonProps) {
  const ref = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const svg = ref.current;
      const host = svg?.closest<HTMLElement>("[data-ribbon-host]") ?? svg?.parentElement;
      if (!svg || !host) return;
      const paths = Array.from(svg.querySelectorAll("path"));

      // Redrawing a page-long stripe on every scroll frame is too much painting
      // for phones. There it is simply painted once and scrolls into view.
      const still = prefersReducedMotion() || (draw !== "load" && isTouchDevice());

      const layout = () => {
        const d = build(host.clientWidth, host.clientHeight, host);
        const s = stripeWidth();
        [1, 0.58, 0.3].forEach((k, i) => {
          paths[i].setAttribute("d", d);
          paths[i].setAttribute("stroke-width", String(s * k));
        });
      };
      // For "follow": the furthest y reached at each step along the path.
      const STEPS = 240;
      let depth: number[] = [];
      const measure = () => {
        layout();
        if (still || draw !== "follow") return;
        const length = paths[0].getTotalLength();
        let max = -Infinity;
        depth = Array.from({ length: STEPS + 1 }, (_, i) => {
          max = Math.max(max, paths[0].getPointAtLength((i / STEPS) * length).y);
          return max;
        });
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(host);

      let cancelWait: (() => void) | undefined;
      if (still) gsap.set(paths, { strokeDashoffset: 0 });
      else if (draw === "load") {
        const tween = gsap.fromTo(
          paths,
          { strokeDashoffset: LENGTH },
          { strokeDashoffset: 0, duration, delay, ease, paused: true }
        );
        cancelWait = whenIntroDone(() => tween.restart(true));
      }
      else if (draw === "follow") {
        const follow = () => {
          const y = window.innerHeight * 0.66 - host.getBoundingClientRect().top;
          const i = depth.findIndex((value) => value > y);
          const done = i === -1 ? 1 : i / STEPS;
          gsap.to(paths, { strokeDashoffset: LENGTH * (1 - done), duration: 0.5, ease: "power2.out", overwrite: true });
        };
        ScrollTrigger.create({ trigger: host, start: "top bottom", end: "bottom top", onUpdate: follow, onRefresh: follow });
      } else
        gsap.fromTo(
          paths,
          { strokeDashoffset: LENGTH },
          { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: host, start, end, scrub: 0.4 } }
        );
      return () => {
        cancelWait?.();
        observer.disconnect();
      };
    },
    { scope: ref }
  );

  return (
    <svg ref={ref} aria-hidden className={`ribbon ${className}`} style={style}>
      {liveries[livery].map((stroke) => (
        <path key={stroke} stroke={stroke} pathLength={LENGTH} strokeDasharray={`${LENGTH} ${LENGTH * 2}`} strokeDashoffset={LENGTH} />
      ))}
    </svg>
  );
}
