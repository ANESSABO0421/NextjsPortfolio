"use client";

import { useEffect, useRef } from "react";
import { allProjects } from "@/lib/projects";
import { skillLogos } from "@/lib/skill-logos";
import { getShape, onShape } from "@/lib/particle-bus";
import { prefersReducedMotion } from "@/lib/gsap";
import { whenIntroDone } from "@/lib/stores";
import type { Field } from "@/components/home/particle-engine";

// Sources for the particle mosaics: the screenshot, else a frame of the film.
// Spendova's frame exists on disk but is not listed in the project data.
const covers: Record<string, string> = Object.fromEntries(
  allProjects
    .map((p) => [p.id, p.poster ?? (p.id === "spendova" ? "/posters/spendova.jpg" : p.video ?? "")])
    .filter(([, src]) => src),
);
const titles = Object.fromEntries(allProjects.map((p) => [p.id, p.listTitle.toUpperCase()]));

/** The fixed WebGL layer behind the home page. three.js loads only here, after the page. */
export default function ParticleField() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let alive = true;
    let field: Field | null = null;
    const offs: (() => void)[] = [];

    void (async () => {
      const style = getComputedStyle(document.documentElement);
      const displayFont = style.getPropertyValue("--font-display").trim() || "sans-serif";
      const monoFont = style.getPropertyValue("--font-mono").trim() || "monospace";
      await Promise.all([
        document.fonts.load(`800 100px ${displayFont}`),
        document.fonts.load(`500 100px ${monoFont}`),
      ]).catch(() => undefined);
      const { createField } = await import("@/components/home/particle-engine");
      if (!alive) return;

      const small = window.matchMedia("(max-width: 47.9rem)").matches;
      field = createField({
        host,
        count: small ? 6500 : 14000,
        reduce: prefersReducedMotion(),
        small,
        displayFont,
        monoFont,
        covers,
        titles,
        logos: skillLogos,
        portrait: "/anees-aboo3.png",
      });

      let ready = false;
      offs.push(
        whenIntroDone(() => {
          ready = true;
          field?.setShape(getShape());
        }),
      );
      offs.push(onShape((shape) => ready && field?.setShape(shape)));

      let lastY = window.scrollY;
      const onScroll = () => {
        const y = window.scrollY;
        field?.kick(y - lastY);
        lastY = y;
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      offs.push(() => window.removeEventListener("scroll", onScroll));
    })();

    return () => {
      alive = false;
      offs.forEach((off) => off());
      field?.dispose();
    };
  }, []);

  return <div ref={ref} className="h-field" aria-hidden />;
}
