"use client";

import { useRef, useState } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { getLenis } from "@/lib/stores";
import { allProjects } from "@/lib/projects";
import ProjectMedia from "@/components/ui/project-media";
import TransitionLink from "@/components/ui/transition-link";

const count = allProjects.length;

// Anek's width axis spans 75–125. Short names get all of it; long ones stay
// narrow enough to fit the window.
const fit = (name: string) => `${Math.round(Math.min(122, Math.max(75, 168 - name.length * 6.6)))}%`;

/**
 * Selected work as a bus destination blind: scrolling rolls the next name
 * into the window and its screen follows. Small screens get a plain list.
 */
export default function Works() {
  const ref = useRef<HTMLElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      trigger.current = ScrollTrigger.create({
        trigger: "[data-blind]",
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => setActive(Math.min(count - 1, Math.floor(self.progress * count))),
      });
    },
    { scope: ref }
  );

  const rollTo = (index: number) => {
    const t = trigger.current;
    if (!t) return;
    const y = t.start + ((index + 0.5) / count) * (t.end - t.start);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 0.8 });
    else window.scrollTo(0, y);
  };

  const project = allProjects[active];

  return (
    <section id="works" ref={ref} aria-labelledby="works-title" className="work on-dark">
      <h2 id="works-title" className="sr-only">
        Work
      </h2>

      <div data-blind className="blind" style={{ height: `${100 + count * 62}svh` }}>
        <div className="stick">
          <div className="window">
            <ul className="roll" style={{ transform: `translateY(calc(var(--row) * ${-(active + 0.5)}))` }}>
              {allProjects.map((item, i) => (
                <li key={item.id}>
                  <TransitionLink
                    href={`/work/${item.id}`}
                    label={item.listTitle}
                    className="display"
                    data-on={i === active}
                    style={{ ["--fit" as string]: fit(item.listTitle) }}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(":focus-visible")) rollTo(i);
                    }}
                    onClick={(event) => {
                      // A name further up or down the blind rolls into place first.
                      if (i !== active && event.detail > 0) {
                        event.preventDefault();
                        rollTo(i);
                      }
                    }}
                  >
                    {item.listTitle}
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="screen">
              {allProjects.map((item, i) => (
                <ProjectMedia
                  key={item.id}
                  project={item}
                  active={i === active}
                  pos={i === active ? "on" : i < active ? "past" : "next"}
                />
              ))}
            </div>
            <div className="about-it">
              <p className="lead">{project.summary}</p>
              <p>
                <TransitionLink href={`/work/${project.id}`} label={project.listTitle} className="btn">
                  Open {project.listTitle}
                </TransitionLink>
              </p>
            </div>
          </div>
        </div>
      </div>

      <ul className="work-list">
        {allProjects.map((item) => (
          <li key={item.id}>
            <TransitionLink href={`/work/${item.id}`} label={item.listTitle} className="block">
              <ProjectMedia project={item} />
              <h3 className="display">{item.listTitle}</h3>
              <p className="mt-3">{item.summary}</p>
            </TransitionLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
