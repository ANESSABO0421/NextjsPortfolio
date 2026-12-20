"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { site } from "@/lib/site";
import { useClock } from "@/lib/use-clock";
import { whenIntroDone } from "@/lib/stores";
import SplitWords from "@/components/ui/split-words";
import { useShape } from "@/components/home/use-shape";

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const time = useClock();
  useShape(ref, "name");

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(ref);
      gsap.set(q(".sw-i, .hx-name .ln > span"), { yPercent: 110 });
      gsap.set(q(".hx-k"), { autoAlpha: 0 });
      gsap.set(q(".hx-meta > *"), { autoAlpha: 0, y: 14 });
      return whenIntroDone(() => {
        gsap
          .timeline({ delay: 0.5 })
          .to(q(".hx-name .ln > span"), { yPercent: 0, duration: 1.4, ease: "expo.out", stagger: 0.08 })
          .to(q(".hx-k"), { autoAlpha: 1, duration: 0.6 }, 0.3)
          .to(q(".sw-i"), { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: 0.04 })
          .to(q(".hx-meta > *"), { autoAlpha: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.06 }, 0.2);
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="hx" aria-label="Introduction">
      <h1 className="hx-name" aria-label={`${site.name}, ${site.role}`}>
        <span className="hx-k mono" aria-hidden>{"// hi, i'm"}</span>
        <span className="ln" aria-hidden><span>Anees</span></span>
        <span className="ln" aria-hidden><span>Aboobacker</span></span>
      </h1>
      <div className="hx-foot">
        <p className="hx-line">
          <SplitWords text="I build the unglamorous software businesses actually run on. ERPs, HRMS, dashboards. MERN, mostly." />
        </p>
        <div className="hx-meta mono">
          <span><b>$</b> whoami</span>
          <span className="out">full-stack dev · MERN · kerala</span>
          <span><b>$</b> git log -1 --format=%cr</span>
          <span className="out">{time ? `pushed today, ${time} IST` : "\u00a0"}</span>
          <span><b>$</b> status</span>
          <span className="out ok">open to work</span>
        </div>
      </div>
    </section>
  );
}
