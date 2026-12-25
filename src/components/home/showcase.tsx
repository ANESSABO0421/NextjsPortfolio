"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import Film from "@/components/ui/film";
import TransitionLink from "@/components/ui/transition-link";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import { allProjects, projectCount } from "@/lib/projects";
import { getLenis } from "@/lib/stores";
import { halve, widest } from "@/lib/type-fit";
import css from "./showcase.module.css";

const COUNT = allProjects.length;
/** The last product has nothing to hand over to, so its turn is shorter. */
const END = COUNT - 0.14;

/** What happens during one product's turn, 0…1. */
const ACT = {
  /** The film grows through the middle of the name. */
  grow: [0.05, 0.44],
  /** The card comes in, and leaves again. */
  card: [0.44, 0.52],
  away: [0.8, 0.86],
  /** A window opens in the middle of the film, with the next name behind it. */
  through: [0.82, 1],
} as const;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const part = (t: number, [from, to]: readonly [number, number]) => clamp((t - from) / (to - from));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;

/** Everything except a rounded window in the middle, `share` of the way open. */
function windowed(w: number, h: number, share: number, radius: number) {
  const iw = w * share;
  const ih = h * share;
  const x = (w - iw) / 2;
  const y = (h - ih) / 2;
  const r = Math.min(radius, iw / 2, ih / 2);
  const f = (n: number) => n.toFixed(1);
  return `path(evenodd, "M0 0H${w}V${h}H0ZM${f(x + r)} ${f(y)}H${f(x + iw - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + iw)} ${f(y + r)}V${f(y + ih - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + iw - r)} ${f(y + ih)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + ih - r)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z")`;
}

/**
 * Every product, one pinned screen. Each name fills it; the product's film
 * comes up through the middle of the word, pushes the letters apart and takes
 * over the screen. Then the next product comes through the middle of the film.
 */
export default function Showcase() {
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(0);
  const [near, setNear] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const root = track.current;
    if (!root || prefersReducedMotion()) return;
    const stage = root.firstElementChild as HTMLElement;
    const layers = Array.from(stage.querySelectorAll<HTMLElement>("[data-layer]")).map((layer, i) => ({
      layer,
      title: layer.querySelector<HTMLElement>("[data-title]")!,
      film: layer.querySelector<HTMLElement>("[data-film]")!,
      card: layer.querySelector<HTMLElement>("[data-card]")!,
      lines: Array.from(layer.querySelectorAll<HTMLElement>("[data-line]")).map((line) => ({
        halves: Array.from(line.children) as HTMLElement[],
        offset: Number(line.dataset.offset),
      })),
      last: i === COUNT - 1,
    }));

    let width = 1;
    let height = 1;
    let radius = 16;
    let sizes: number[] = [];
    const measure = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      radius = Math.min(18, Math.max(11, width * 0.011));
      sizes = layers.map(({ title }) => parseFloat(getComputedStyle(title).fontSize));
    };

    const draw = (progress: number) => {
      const p = progress * END;
      layers.forEach(({ layer, title, film, card, lines, last }, i) => {
        const t = p - i;
        const on = t > -0.18 && t < 1;
        layer.style.visibility = on ? "visible" : "hidden";
        if (!on) return;
        const grow = inOut(part(t, ACT.grow));
        const through = last ? 0 : inOut(part(t, ACT.through));
        const size = sizes[i];

        // The film starts at the seam of the word and drifts to the middle.
        const seam = (lines.reduce((sum, line) => sum + line.offset, 0) / lines.length) * size;
        const half = (grow * width) / 2;
        const centre = seam * (1 - grow);
        const scale = grow * (1 + through * 0.34);
        layer.style.clipPath = through > 0 ? windowed(width, height, through, radius * 1.4) : "none";
        film.style.transform = `perspective(1400px) translateX(${centre.toFixed(1)}px) rotateX(${((1 - grow) * 34).toFixed(2)}deg) scale(${Math.max(scale, 0.0001).toFixed(4)})`;
        film.style.visibility = grow > 0.002 ? "inherit" : "hidden";
        film.style.borderRadius = grow > 0.999 ? "0" : `${(radius / Math.max(grow, 0.06)).toFixed(1)}px`;

        // The letters are pushed by its edges, and swing like doors.
        for (const { halves, offset } of lines) {
          const at = offset * size;
          const left = Math.max(0, at - (centre - half)) * Math.min(1, grow * 14);
          const right = Math.max(0, centre + half - at) * Math.min(1, grow * 14);
          halves[0].style.transform = `translateX(${(-left * 1.03).toFixed(1)}px) rotateY(${(grow * 46).toFixed(1)}deg)`;
          halves[1].style.transform = `translateX(${(right * 1.03).toFixed(1)}px) rotateY(${(-grow * 46).toFixed(1)}deg)`;
        }
        // While the one before is leaving, this name comes forward.
        const arrive = i === 0 ? 1 : inOut(clamp((t + 0.18) / 0.18));
        title.style.transform = `scale(${(0.5 + 0.5 * arrive).toFixed(4)})`;

        const shown = out(part(t, ACT.card)) * (last ? 1 : 1 - part(t, ACT.away) ** 2);
        card.style.transform = `translateY(${((1 - shown) * 130).toFixed(1)}%)`;
        card.style.opacity = shown > 0.01 ? "1" : "0";
        card.style.visibility = shown > 0.01 ? "inherit" : "hidden";
      });
      setOpen(Math.min(COUNT - 1, Math.max(0, Math.floor(p + 0.12))));
    };

    measure();
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => draw(self.progress),
      onRefresh: (self) => {
        measure();
        draw(self.progress);
      },
    });
    draw(trigger.progress);

    const approach = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    const watch = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting));
    approach.observe(root);
    watch.observe(root);
    return () => {
      trigger.kill();
      approach.disconnect();
      watch.disconnect();
    };
  }, []);

  /** Scrolls to the moment a product's film fills the screen. */
  const goTo = (index: number) => {
    const root = track.current;
    if (!root) return;
    const top = root.getBoundingClientRect().top + window.scrollY + ((index + 0.6) / END) * (root.offsetHeight - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { duration: 1.6, force: true });
    else window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const follow = (event: PointerEvent<HTMLElement>) => {
    const badge = event.currentTarget.querySelector<HTMLElement>("[data-badge]");
    const box = event.currentTarget.getBoundingClientRect();
    if (badge && box.width) gsap.to(badge, { x: ((event.clientX - box.left) / box.width) * event.currentTarget.offsetWidth, y: ((event.clientY - box.top) / box.height) * event.currentTarget.offsetHeight, duration: 0.5, ease: "lay", overwrite: true });
  };

  return (
    <section className={css.section} aria-labelledby="work">
      <header className={css.intro}>
        <h2 id="work" className="shout head">
          <span style={{ textTransform: "capitalize" }}>{projectCount}</span> products.
        </h2>
        <p className="lead">For academies, a football club, a builder, and your phone.</p>
      </header>
      <div ref={track} className={css.track} style={{ "--count": COUNT } as CSSProperties}>
        <div className={css.stage}>
          {allProjects.map((project, i) => {
            const lines = project.lines ?? [project.name];
            const film = () => document.querySelector<HTMLElement>(`[data-film="${project.id}"]`);
            return (
              <article key={project.id} className={css.layer} data-layer aria-labelledby={`work-${project.id}`} style={{ zIndex: COUNT - i, "--stock": project.stock, "--fit": widest(lines), "--rows": lines.length } as CSSProperties}>
                <h3 id={`work-${project.id}`} className={`${css.title} shout`} data-title aria-label={project.name}>
                  {lines.map((line) => {
                    const { left, right, offset } = halve(line);
                    return (
                      <span key={line} className={css.line} data-line data-offset={offset} aria-hidden>
                        <span className={css.half}>{left}</span>
                        <span className={css.half}>{right}</span>
                      </span>
                    );
                  })}
                </h3>
                <div className={css.film} data-film={project.id} onPointerMove={follow} onPointerEnter={follow}>
                  <Film id={project.id} name={project.name} active={live && open === i} near={near && Math.abs(open - i) <= 1} sizes="100vw" />
                  <TransitionLink href={`/work/${project.id}`} aria-label={`View ${project.name}`} tabIndex={-1} film={film} />
                  <span className={css.badge} data-badge aria-hidden>
                    View
                  </span>
                </div>
                <div className={css.card} data-card>
                  <strong className="shout">{project.name}</strong>
                  <p>{project.summary}</p>
                  <div className={css.actions}>
                    <TransitionLink href={`/work/${project.id}`} className="button" film={film}>
                      View project
                    </TransitionLink>
                    {project.link && (
                      <a className="link" href={project.link.href} target="_blank" rel="noopener noreferrer">
                        {project.link.label}
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          <nav className={css.index} aria-label="Jump to a product">
            {allProjects.map((project, i) => (
              <button key={project.id} type="button" aria-current={open === i} aria-label={project.name} title={project.name} onClick={() => goTo(i)} style={{ "--dot": project.stock } as CSSProperties}>
                <i />
              </button>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
