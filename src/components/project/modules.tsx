"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import type { ProjectModule } from "@/lib/projects";
import css from "./case.module.css";

/** What the product is made of: pick a part on the left, read about it on the right. */
export default function Modules({ modules }: { modules: ProjectModule[] }) {
  const [on, setOn] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const current = modules[on];

  const pick = (index: number, focus = false) => {
    const next = (index + modules.length) % modules.length;
    if (next !== on) {
      setOn(next);
      if (panel.current && !prefersReducedMotion()) gsap.fromTo(panel.current, { rotate: next > on ? 1.6 : -1.6, y: next > on ? 26 : -26 }, { rotate: 0, y: 0, duration: 0.6, ease: "lay", overwrite: true });
    }
    if (focus) tabs.current?.querySelectorAll("button")[next]?.focus();
  };
  const keys = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    pick(on + step, true);
  };

  return (
    <div className={css.index}>
      <div ref={tabs} className={css.tabs} role="tablist" aria-orientation="vertical" aria-label="Parts of the product" onKeyDown={keys}>
        {modules.map((item, i) => (
          <button key={item.title} type="button" role="tab" id={`tab-${i}`} aria-selected={on === i} aria-controls="module-panel" tabIndex={on === i ? 0 : -1} onClick={() => pick(i)}>
            {item.title}
          </button>
        ))}
      </div>
      <div ref={panel} className={css.panel} id="module-panel" role="tabpanel" aria-labelledby={`tab-${on}`} tabIndex={0}>
        <p className="lead">{current.description}</p>
        {current.points && (
          <ul>
            {current.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
