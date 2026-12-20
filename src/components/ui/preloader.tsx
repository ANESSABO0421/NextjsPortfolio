"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { allProjects } from "@/lib/projects";
import { getLenis, markIntroDone } from "@/lib/stores";

const COLS = 10;
const ROWS = 6;

// A build log that types itself out while the counter runs. [text, % at which it appears]
const log: [string, number][] = [
  ["$ npm run portfolio", 0],
  ["> anees@2026 dev", 4],
  ["  ▲ next 16 · react 19 · three r187", 10],
  ["  ✓ fonts: syne, inter, jetbrains mono", 20],
  [`  ✓ projects: ${allProjects.length} loaded`, 32],
  ...allProjects.map((p, i): [string, number] => [`    ├─ ${p.id}`, 36 + i * 4]),
  ["  ✓ particles: 14,000 spawned", 68],
  ["  ✓ portrait: sampled to halftone", 78],
  ["  ✓ coffee: ☕ ok", 88],
  ["  ready in 1.9s — hi.", 98],
];

/**
 * First visit only. A build log types out next to a big counter; at 100 the
 * screen breaks into tiles that flip away from the centre, revealing the dot
 * portrait underneath. The script in layout.tsx decides whether it plays.
 */
export default function Preloader() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    const html = document.documentElement;
    if (!root || html.dataset.intro !== "play" || prefersReducedMotion()) {
      html.dataset.intro = "done";
      markIntroDone();
      return;
    }

    let alive = true;
    const lock = requestAnimationFrame(() => getLenis()?.stop());
    const q = gsap.utils.selector(root);
    const count = q(".pl-count")[0] as HTMLElement;
    const lines = q(".pl-log li:not(.pl-caret)") as HTMLElement[];
    const tally = { v: 0 };

    const enter = gsap
      .timeline()
      .from(q(".pl-row > *"), { yPercent: 110, duration: 0.7, ease: "expo.out", stagger: 0.05 })
      .to(
        tally,
        {
          v: 100,
          duration: 2.8,
          ease: "power1.inOut",
          onUpdate: () => {
            const v = tally.v;
            count.textContent = String(Math.round(v)).padStart(3, "0");
            lines.forEach((li, i) => {
              if (v >= log[i][1]) li.dataset.on = "true";
            });
          },
        },
        0.1,
      );

    let left = false;
    const go = () => {
      if (left || !alive) return;
      left = true;
      enter.progress(1).pause();
      gsap
        .timeline({ onComplete: () => { html.dataset.intro = "done"; } })
        .to(q(".pl-ui"), { autoAlpha: 0, duration: 0.35, ease: "power2.in" })
        .add(() => {
          getLenis()?.start();
          try {
            sessionStorage.setItem("intro-seen", "1");
          } catch {
            // Without storage it simply plays again next time.
          }
          markIntroDone();
        }, 0.3)
        .to(
          q(".pl-tiles i"),
          {
            scaleY: 0,
            rotateX: 90,
            duration: 0.9,
            ease: "power3.inOut",
            stagger: { grid: [ROWS, COLS], from: "center", amount: 0.7 },
          },
          0.3,
        )
        .set(root, { autoAlpha: 0 });
    };
    void Promise.all([enter, document.fonts?.ready]).then(() => gsap.delayedCall(0.3, go));
    root.addEventListener("click", go);
    window.addEventListener("keydown", go, { once: true });

    return () => {
      alive = false;
      cancelAnimationFrame(lock);
      enter.kill();
      root.removeEventListener("click", go);
      window.removeEventListener("keydown", go);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="preloader pl">
      <div className="pl-tiles" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {Array.from({ length: COLS * ROWS }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className="pl-ui">
        <div className="pl-row mono">
          <span>~/anees-aboobacker</span>
          <span>zsh — 80×24</span>
        </div>
        <ul className="pl-log mono">
          {log.map(([text]) => (
            <li key={text}>{text}</li>
          ))}
          <li data-on="true" className="pl-caret">▍</li>
        </ul>
        <span className="pl-mask">
          <strong className="pl-count">000</strong>
        </span>
      </div>
    </div>
  );
}
