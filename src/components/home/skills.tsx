"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { gsap, hasFinePointer, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { roles } from "@/lib/experience";
import { allProjects } from "@/lib/projects";
import { elements, usage } from "@/lib/skills";
import css from "./skills.module.css";

const tints = ["var(--mint)", "var(--canary)", "var(--sky)", "var(--gold)", "var(--pink)", "var(--lilac)", "var(--coral)"];

/** "Obsera, Spendova and DevPulse" */
const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

function where(name: string) {
  const { projects, jobs } = usage[name];
  const products = projects.length > 4 ? projects.length === allProjects.length ? `all ${projects.length} of my products` : `${projects.length} of my ${allProjects.length} products` : list(projects);
  const work = !jobs ? "" : jobs === roles.length ? `all ${jobs} jobs` : `${jobs} ${jobs === 1 ? "job" : "jobs"}`;
  if (!products && !work) return "Part of my everyday setup.";
  return `Used in ${[products, work].filter(Boolean).join(", and in ")}.`;
}

/**
 * His tools in a dock that runs the width of the page. Tiles swell as the
 * pointer comes near, like the one at the bottom of a Mac.
 */
export default function Skills() {
  const root = useRef<HTMLElement>(null);
  const dock = useRef<HTMLUListElement>(null);
  const [on, setOn] = useState(2);
  const tool = elements[on];

  useEffect(() => {
    const row = dock.current;
    if (!row || prefersReducedMotion() || !hasFinePointer()) return;
    const tiles = Array.from(row.querySelectorAll<HTMLElement>("[data-tile]"));
    const sizes = tiles.map(() => ({ grow: 1 }));
    const wide = window.matchMedia("(min-width: 60.01rem)");
    let pointer: number | null = null;
    let raf = 0;
    const step = () => {
      raf = 0;
      let moving = false;
      const box = row.getBoundingClientRect();
      const unit = box.width / tiles.length;
      // Distance is measured from where each tile sits at rest, which keeps the
      // wave steady. What the near ones gain the far ones give up, so the row
      // always fills the page exactly.
      const pull = tiles.map((_, i) => {
        if (pointer === null) return 1;
        const away = (pointer - box.left - (i + 0.5) * unit) / unit;
        return 0.62 + 1.38 * Math.exp(-(away * away) / 2);
      });
      const fair = tiles.length / pull.reduce((sum, value) => sum + value, 0);
      tiles.forEach((tile, i) => {
        const aim = pull[i] * fair;
        const size = sizes[i];
        size.grow += (aim - size.grow) * 0.2;
        if (Math.abs(aim - size.grow) > 0.002) moving = true;
        else size.grow = aim;
        tile.style.setProperty("--grow", size.grow.toFixed(4));
      });
      if (moving) raf = requestAnimationFrame(step);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !wide.matches) return;
      pointer = event.clientX;
      wake();
    };
    const leave = () => {
      pointer = null;
      wake();
    };
    row.addEventListener("pointermove", move);
    row.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      row.removeEventListener("pointermove", move);
      row.removeEventListener("pointerleave", leave);
    };
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from("[data-tile] > span", { yPercent: 160, rotate: 24, opacity: 0, duration: 0.9, ease: "lay", stagger: 0.045, scrollTrigger: { trigger: dock.current, start: "top 86%", once: true } });
    },
    { scope: root },
  );

  return (
    <section ref={root} className={css.section} aria-labelledby="skills">
      <h2 id="skills" className="shout head">
        What I work with.
      </h2>
      <ul ref={dock} className={css.dock}>
        {elements.map((item, i) => (
          <li key={item.name} style={{ display: "contents" }}>
            <button
              type="button"
              className={css.tile}
              data-tile
              data-on={on === i}
              aria-pressed={on === i}
              aria-label={item.name}
              style={{ "--tint": tints[i % tints.length] } as CSSProperties}
              onPointerEnter={(event) => event.pointerType === "mouse" && setOn(i)}
              onFocus={() => setOn(i)}
              onClick={() => setOn(i)}
            >
              <span>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d={item.mark} />
                </svg>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className={css.readout} aria-live="polite">
        <h3 className="shout">{tool.name}</h3>
        <p className="lead">
          {tool.note}
          <strong>{where(tool.name)}</strong>
        </p>
      </div>
    </section>
  );
}
