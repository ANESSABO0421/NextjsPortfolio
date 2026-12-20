"use client";

import { useEffect, type RefObject } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { setShape } from "@/lib/particle-bus";

/**
 * While this section crosses the line 55 % down the screen, the particles take
 * `shape`. Every section uses the same line. Each zone runs a few px past its
 * end so neighbours overlap: ScrollTrigger counts a trigger sitting exactly on
 * its start or end as inactive, which would otherwise leave a stale shape.
 */
export function useShape(ref: RefObject<HTMLElement | null>, shape: string, start = "top 55%", end = "bottom 55%") {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const [edge, line] = end.split(" ");
    const st = ScrollTrigger.create({
      trigger: el,
      start,
      end: `${edge}+=4 ${line}`,
      onToggle: (self) => {
        if (self.isActive) setShape(shape);
      },
    });
    return () => st.kill();
  }, [ref, shape, start, end]);
}
