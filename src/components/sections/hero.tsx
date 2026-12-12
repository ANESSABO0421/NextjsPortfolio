"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap, hasFinePointer, prefersReducedMotion } from "@/lib/gsap";
import { whenIntroDone } from "@/lib/stores";
import { site } from "@/lib/site";
import { scrollToHash } from "@/components/providers/transition-provider";
import Ribbon, { gutterWidth, route, stripeWidth } from "@/components/ui/ribbon";
import TransitionLink from "@/components/ui/transition-link";

const lines = site.name.split(" ");

/** Both passes of the stripe are measured from the same boxes, so they always meet. */
function wrapAround(w: number, h: number, host: HTMLElement) {
  const s = stripeWidth();
  const portrait = host.querySelector<HTMLElement>(".portrait")!;
  const intro = host.querySelector<HTMLElement>(".intro")!;
  // offsetLeft ignores the -50% translate, so this is the portrait's centre.
  const cx = portrait.offsetLeft;
  const captionOnTop = intro.offsetTop < portrait.offsetTop;
  const gap = s * 1.3;
  // Except on phones, the caption sits under the front pass, which clears it.
  const front = captionOnTop ? h - portrait.offsetHeight * 0.48 + gap : intro.offsetTop - s * 0.5 - 14;
  const behind = front - gap;
  const right = Math.min(w - s * 0.62, cx + portrait.offsetWidth * 0.56);
  const exit = gutterWidth() + s / 2;
  return { s, behind, front, right, exit, mid: (behind + front) / 2, r: gap / 2 };
}

const passBehind = (w: number, h: number, host: HTMLElement) => {
  const g = wrapAround(w, h, host);
  return route([[-g.s, g.behind], [g.right, g.behind], [g.right, g.mid]], g.r);
};
const passInFront = (w: number, h: number, host: HTMLElement) => {
  const g = wrapAround(w, h, host);
  return route([[g.right, g.mid], [g.right, g.front], [g.exit, g.front], [g.exit, h + 1]], g.r);
};

/** Letters near the pointer stretch; the rest of the line gives up the width. */
function useStretch(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    const rows = Array.from(root.children).map((row) =>
      Array.from(row.children as HTMLCollectionOf<HTMLElement>).map((el) => ({ el, now: 75, goal: 100 }))
    );
    const letters = rows.flat();
    let settled = false;
    let pointer: { x: number; y: number } | null = null;

    // One read and one write per frame, however fast the pointer moves.
    const aim = () => {
      if (!pointer) return;
      const { x, y } = pointer;
      pointer = null;
      rows.forEach((row) => {
        const pull = row.map(({ el }) => {
          const box = el.getBoundingClientRect();
          const dx = (x - box.left - box.width / 2) / (window.innerWidth * 0.13);
          const dy = (y - box.top - box.height / 2) / (window.innerHeight * 0.4);
          return Math.exp(-(dx * dx + dy * dy));
        });
        const mean = pull.reduce((sum, v) => sum + v, 0) / pull.length;
        row.forEach((letter, i) => {
          letter.goal = Math.min(125, Math.max(75, 100 + (pull[i] - mean) * 58));
        });
      });
    };

    const tick = () => {
      if (settled) return;
      aim();
      settled = true;
      for (const letter of letters) {
        const next = letter.now + (letter.goal - letter.now) * 0.11;
        if (Math.abs(letter.goal - next) > 0.05) settled = false;
        letter.now = next;
        letter.el.style.setProperty("--w", `${next.toFixed(2)}%`);
      }
    };
    const cancelWait = whenIntroDone(() => gsap.ticker.add(tick));

    const onMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      settled = false;
    };
    const onLeave = () => {
      pointer = null;
      letters.forEach((letter) => (letter.goal = 100));
      settled = false;
    };
    const section = root.parentElement;
    if (hasFinePointer()) {
      section?.addEventListener("pointermove", onMove, { passive: true });
      section?.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelWait();
      gsap.ticker.remove(tick);
      section?.removeEventListener("pointermove", onMove);
      section?.removeEventListener("pointerleave", onLeave);
    };
  }, [ref]);
}

export default function Hero() {
  const nameRef = useRef<HTMLDivElement>(null);
  useStretch(nameRef);

  return (
    <section id="hero" aria-labelledby="hero-title" className="hero">
      <h1 id="hero-title" className="sr-only">
        {site.name}, {site.role}
      </h1>
      <div ref={nameRef} aria-hidden className="name display">
        {lines.map((line, n) => (
          <span key={line} className={n === 0 ? "first" : "last"}>
            {Array.from(line).map((letter, i) => (
              <i key={i}>{letter}</i>
            ))}
          </span>
        ))}
      </div>

      <Ribbon build={passBehind} draw="load" delay={0.35} duration={1.0} ease="power2.in" style={{ zIndex: 2 }} />
      <div className="portrait">
        <Image
          src={site.portrait}
          alt={`${site.name}, smiling, in a navy sweatshirt`}
          fill
          preload
          sizes="(max-width: 768px) 80vw, 50vw"
          className="object-contain object-bottom"
        />
      </div>
      <Ribbon build={passInFront} draw="load" delay={1.35} duration={1.1} ease="power2.out" style={{ zIndex: 4 }} />

      <div className="intro">
        <p>I build the admission, payroll and attendance software that academies in Kerala run on.</p>
        <div className="cta">
          <a
            href="#works"
            className="btn"
            onClick={(event) => {
              event.preventDefault();
              scrollToHash("#works");
            }}
          >
            See the work
          </a>
          <TransitionLink href="/contact" label="Contact" className="link">
            Write to me
          </TransitionLink>
        </div>
      </div>
    </section>
  );
}
