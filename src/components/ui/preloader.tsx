"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { site } from "@/lib/site";
import { getLenis, markIntroDone } from "@/lib/stores";

const board = [
  { text: "Hello", note: "English", lang: "en" },
  { text: "നമസ്കാരം", note: "Malayalam", lang: "ml" },
  { text: "नमस्ते", note: "Hindi", lang: "hi" },
  { text: "مرحباً", note: "Arabic", lang: "ar" },
  { text: "Bonjour", note: "French", lang: "fr" },
  { text: "Hola", note: "Spanish", lang: "es" },
  { text: site.name, note: site.role, lang: "en" },
];
const last = board.length - 1;

/** Fonts and the hero portrait, but never longer than the limit. */
function assetsReady(limit: number) {
  const portrait = document.querySelector<HTMLImageElement>(".hero .portrait img");
  return Promise.race([
    Promise.all([document.fonts?.ready, portrait?.decode().catch(() => undefined)]),
    new Promise((resolve) => window.setTimeout(resolve, limit)),
  ]);
}

/**
 * First visit only: a destination board rolls through hello in six languages
 * until it reaches the name, while the stripe drives across as the progress
 * bar. The stripe then fills the screen and drives off to reveal the hero.
 * The script in layout.tsx decides whether it plays before anything paints.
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
    // Lenis is created by a parent effect, which runs after this one.
    const lock = requestAnimationFrame(() => getLenis()?.stop());
    const q = gsap.utils.selector(root);
    const rows = q("li");
    const bands = q(".band i");

    const enter = gsap.timeline();
    enter
      .set(q(".board"), { visibility: "visible" })
      .fromTo(q("ul"), { yPercent: 100 / board.length }, { yPercent: 0, duration: 0.5, ease: "expo.out" });
    for (let i = 1; i <= last; i++) {
      enter.to(q("ul"), { yPercent: (-100 / board.length) * i, duration: i === last ? 0.7 : 0.34, ease: "expo.inOut" }, i === 1 ? ">0.15" : ">0.08");
    }
    enter.fromTo(rows[last].querySelector("strong"), { fontStretch: "75%" }, { fontStretch: "100%", duration: 0.7, ease: "expo.out" }, "<0.35");
    // Holds short of the far side until everything has really loaded.
    enter.fromTo(q(".band"), { x: 0, xPercent: -100 }, { x: 0, xPercent: -12, duration: enter.duration(), ease: "power1.inOut" }, 0);

    const leave = () => {
      if (!alive) return;
      // Grow with a transform, not height, so the browser never re-lays out.
      const band = q(".band")[0] as HTMLElement;
      const height = root.clientHeight;
      const fill = {
        y: height / 2 - (band.offsetTop + band.offsetHeight / 2),
        scaleY: (height / band.offsetHeight) * 1.02,
      };
      gsap
        .timeline({
          onComplete: () => {
            html.dataset.intro = "done";
          },
        })
        .to(q(".band"), { xPercent: 0, duration: 0.35, ease: "power2.out" })
        .to(q(".board"), { yPercent: -60, opacity: 0, duration: 0.4, ease: "power3.in" }, "<")
        .to(q(".band"), { ...fill, duration: 0.7, ease: "expo.inOut" }, "<0.2")
        .set(root, { backgroundColor: "transparent" })
        .add(() => {
          getLenis()?.start();
          try {
            sessionStorage.setItem("intro-seen", "1");
          } catch {
            // Without storage it simply plays again next time.
          }
        })
        .to(bands, { xPercent: 101, duration: 0.75, ease: "power3.inOut", stagger: { each: 0.07, from: "center" } })
        .add(markIntroDone, "<0.45");
    };

    let left = false;
    const go = () => {
      if (left) return;
      left = true;
      enter.pause();
      leave();
    };
    void Promise.all([enter, assetsReady(5000)]).then(() => alive && go());
    // Impatient visitors can click or press any key to go straight in.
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
    <div ref={ref} aria-hidden className="preloader">
      <div className="board">
        <ul>
          {board.map((row) => (
            <li key={row.text}>
              <strong className="display" lang={row.lang}>
                {row.text}
              </strong>
              <span className="note">{row.note}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="band">
        {["sky", "ink", "yellow", "ink", "sky"].map((colour, i) => (
          <i key={i} style={{ background: `var(--${colour})`, flexGrow: [21, 14, 30, 14, 21][i] }} />
        ))}
      </div>
    </div>
  );
}
