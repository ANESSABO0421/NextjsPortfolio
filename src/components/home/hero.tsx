"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { usePageTransition } from "@/components/providers/transition-provider";
import TransitionLink from "@/components/ui/transition-link";
import { decodePicture } from "@/lib/gl";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import type { Orbit } from "@/lib/orbit";
import { cover } from "@/lib/people";
import { allProjects, loopOf } from "@/lib/projects";
import { site } from "@/lib/site";
import css from "./hero.module.css";

const COUNT = allProjects.length;
const wrap = (n: number) => ((n % COUNT) + COUNT) % COUNT;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** Resolves when the picture can be drawn, without insisting that it is on screen. */
const loaded = (image: HTMLImageElement) =>
  image.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        image.addEventListener("load", () => resolve(), { once: true });
        image.addEventListener("error", () => resolve(), { once: true });
      });

/** Lets the first paint and the first tap go before the 3D. */
const quietMoment = (limit: number) =>
  new Promise<void>((resolve) => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => resolve(), { timeout: limit });
    else setTimeout(resolve, limit / 2);
  });

/** His name parts here to let him in. */
const HALVES = ["An", "ees"];

/**
 * Him in the middle of his own name, arms on his work: seven products circling
 * around him. The ring turns by itself until somebody touches it; drag to spin
 * it, click a screen to open it. Scrolling flies into the product in front.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const portrait = useRef<HTMLImageElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const controls = useRef<{ go: (by: number) => void; pause: (still: boolean) => void }>({ go: (by) => setActive((i) => wrap(i + by)), pause: () => undefined });
  const { navigate } = usePageTransition();
  const project = allProjects[active];

  /** Hands the front screen to the page transition, so it grows into the project page. */
  const open = useCallback(
    (index: number, box: { x: number; y: number; w: number; h: number } | null) => {
      const stage = host.current;
      const id = allProjects[index].id;
      if (!stage || !box) return navigate(`/work/${id}`);
      const stand = document.createElement("div");
      stand.style.cssText = `position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;border-radius:var(--screen);background:url(/film/${id}.jpg) center/cover`;
      stage.append(stand);
      navigate(`/work/${id}`, { film: stand });
    },
    [navigate],
  );

  useEffect(() => {
    const section = root.current;
    const holder = host.current;
    const picture = portrait.current;
    if (!section || !holder || !picture) return;
    const stage = holder.parentElement!;
    const calm = prefersReducedMotion();
    const q = gsap.utils.selector(section);

    let alive = true;
    let orbit: Orbit | null = null;
    let front = 0;
    let target = 0;
    let visible = true;
    let progress = 0;
    let touched = false;
    let still = false;
    let reel: HTMLVideoElement | null = null;
    let sharp: HTMLVideoElement | null = null;
    let sharpened = -1;
    let turning: gsap.core.Tween | null = null;
    let next: gsap.core.Tween | null = null;
    const off: (() => void)[] = [];

    /** The front screen gets its own full-quality film, in step with the small one. */
    const sharpen = () => {
      if (!orbit || calm || sharpened === front) return;
      // On a phone the small film is sharp enough until it starts to grow.
      if (window.innerWidth < 760 && progress < 0.01) return;
      sharpened = front;
      sharp?.pause();
      sharp = document.createElement("video");
      sharp.muted = sharp.loop = sharp.playsInline = true;
      sharp.src = loopOf(allProjects[front].id);
      const video = sharp;
      const tile = front;
      video.addEventListener(
        "loadeddata",
        () => {
          if (video !== sharp || !orbit) return;
          if (reel) video.currentTime = reel.currentTime % video.duration;
          if (!still) void video.play().catch(() => undefined);
          orbit.setFront(video, tile);
        },
        { once: true },
      );
    };

    const settle = (index: number) => {
      const changed = index !== front;
      front = index;
      if (changed) setActive(index);
      return changed;
    };

    const rest = () => {
      next?.kill();
      if (touched || still || calm) return;
      next = gsap.delayedCall(3.4, () => {
        if (visible && progress < 0.02 && !document.hidden) turn(target + 1);
        else rest();
      });
    };

    const turn = (to: number, duration = 1.25, ease = "turn") => {
      target = to;
      if (!orbit || calm) {
        settle(wrap(to));
        if (orbit) {
          orbit.scene.spin = to;
          orbit.render(1);
        }
        return;
      }
      turning?.kill();
      next?.kill();
      const { scene } = orbit;
      turning = gsap.to(scene, {
        spin: to,
        duration,
        ease,
        onUpdate: () => void settle(wrap(Math.round(scene.spin))),
        onComplete: () => {
          sharpen();
          rest();
        },
      });
    };
    controls.current.go = (by) => {
      touched = true;
      turn(Math.round(target) + by, 0.9);
    };

    const films = (run: boolean) => {
      for (const video of [reel, sharp]) {
        if (!video) continue;
        if (run) void video.play().catch(() => undefined);
        else video.pause();
      }
    };
    controls.current.pause = (value) => {
      still = value;
      films(!value);
      if (value) next?.kill();
      else {
        touched = false;
        rest();
      }
    };

    const start = async () => {
      const small = window.innerWidth < 760;
      const [{ Orbit: Engine }] = await Promise.all([import("@/lib/orbit"), loaded(picture)]);
      await quietMoment(small ? 900 : 300);
      const outline = await decodePicture(picture);
      if (!alive) return;
      const canvas = document.createElement("canvas");
      holder.append(canvas);
      off.push(() => canvas.remove());
      /** Without WebGL there is nothing to fly into, so the section is one plain screen. */
      const plain = () => {
        canvas.remove();
        section.dataset.plain = "true";
        ScrollTrigger.refresh();
      };
      try {
        orbit = new Engine(canvas, COUNT, plain);
      } catch {
        plain();
        return;
      }
      const { scene } = orbit;

      /** Screens behind him are cut along his outline, so it has to know where he is. */
      const locate = () => {
        if (!orbit) return;
        if (calm) {
          // Drawn only once, so it has to be the place where he ends up.
          orbit.person = { x: picture.offsetLeft, y: picture.offsetTop, w: picture.offsetWidth, h: picture.offsetHeight };
          return;
        }
        const box = holder.getBoundingClientRect();
        const him = picture.getBoundingClientRect();
        orbit.person = { x: him.left - box.left, y: him.top - box.top, w: him.width, h: him.height };
      };
      const measure = () => {
        if (!orbit) return;
        const box = holder.getBoundingClientRect();
        orbit.resize(box.width, box.height, Math.min(window.devicePixelRatio || 1, 2));
        locate();
        // Where he will be standing, not where his entrance has got to.
        orbit.seat = { x: picture.offsetLeft + picture.offsetWidth * cover.middle, y: picture.offsetTop + picture.offsetHeight * cover.rest };
        if (calm) orbit.render(1);
      };
      measure();
      orbit.setPerson(outline, cover.arms);
      orbit.ground = rgb(allProjects[front].stock);
      scene.spin = target = front;

      void decodePicture("/film/orbit.webp").then(
        (poster) => {
          orbit?.setPoster(poster);
          if (calm) orbit?.render(1);
        },
        () => undefined,
      );

      const observer = new ResizeObserver(measure);
      observer.observe(holder);
      observer.observe(picture);
      off.push(() => observer.disconnect());

      const at = (event: PointerEvent | MouseEvent) => {
        const box = holder.getBoundingClientRect();
        return { x: event.clientX - box.left, y: event.clientY - box.top };
      };
      const pick = (event: MouseEvent) => {
        if (!orbit || progress > 0.02) return;
        const point = at(event);
        const index = orbit.hit(point.x, point.y);
        if (index < 0) return;
        if (index === front) open(index, orbit.boxOf(index));
        else {
          touched = true;
          let by = index - wrap(Math.round(target));
          if (by > COUNT / 2) by -= COUNT;
          if (by < -COUNT / 2) by += COUNT;
          turn(Math.round(target) + by, 1);
        }
      };

      if (calm) {
        stage.addEventListener("click", pick);
        off.push(() => stage.removeEventListener("click", pick));
        return;
      }

      reel = document.createElement("video");
      reel.muted = reel.loop = reel.playsInline = true;
      reel.src = "/film/orbit.mp4";
      orbit.setReel(reel);
      void reel.play().catch(() => undefined);

      /* Drag to spin, let go to coast to the nearest screen. */
      let hold: { x: number; y: number; spin: number; id: number; moved: boolean } | null = null;
      let speed = 0;
      let last = { x: 0, t: 0 };
      const down = (event: PointerEvent) => {
        if (event.button !== 0 || progress > 0.02 || (event.target as HTMLElement).closest("a, button")) return;
        turning?.kill();
        next?.kill();
        hold = { x: event.clientX, y: event.clientY, spin: scene.spin, id: event.pointerId, moved: false };
        last = { x: event.clientX, t: event.timeStamp };
        speed = 0;
      };
      const move = (event: PointerEvent) => {
        const box = holder.getBoundingClientRect();
        if (event.pointerType === "mouse") {
          gsap.to(scene, { leanX: (event.clientX - box.left) / box.width - 0.5, leanY: (event.clientY - box.top) / box.height - 0.5, duration: 1.2, ease: "power3.out", overwrite: "auto" });
        }
        if (hold) {
          const travel = event.clientX - hold.x;
          if (!hold.moved && Math.abs(travel) > 6) {
            hold.moved = touched = true;
            stage.dataset.dragging = "true";
            stage.setPointerCapture(hold.id);
          }
          if (hold.moved) {
            scene.spin = hold.spin - travel / (box.width * 0.3);
            settle(wrap(Math.round(scene.spin)));
            const dt = Math.max(1, event.timeStamp - last.t);
            speed = speed * 0.6 + ((event.clientX - last.x) / dt) * 0.4;
            last = { x: event.clientX, t: event.timeStamp };
          }
        } else if (event.pointerType === "mouse" && progress < 0.02 && orbit) {
          const over = (event.target as HTMLElement).closest("a, button") ? -1 : orbit.hit(event.clientX - box.left, event.clientY - box.top);
          stage.dataset.over = over === front ? "front" : over < 0 ? "" : "other";
        }
      };
      const up = (event: PointerEvent) => {
        if (!hold) return;
        const { moved } = hold;
        hold = null;
        delete stage.dataset.dragging;
        if (!moved) {
          pick(event);
          if (!touched) rest();
          return;
        }
        // A flick carries on for a screen or two, never more.
        turn(Math.round(scene.spin + Math.min(1.6, Math.max(-1.6, -speed * 0.9))), 0.8, "power3.out");
      };
      const cancel = () => {
        if (!hold) return;
        hold = null;
        delete stage.dataset.dragging;
        turn(Math.round(scene.spin), 0.6, "power3.out");
      };
      stage.addEventListener("pointerdown", down);
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
      off.push(() => {
        stage.removeEventListener("pointerdown", down);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
      });

      const room = [...orbit.ground] as [number, number, number];
      let settling = 2.5;
      const frame = (_: number, delta: number) => {
        if (!orbit || !visible) return;
        const seconds = delta / 1000;
        // He is still stepping into place for the first moments.
        if (settling > 0) {
          settling -= seconds;
          locate();
        }
        const aim = rgb(allProjects[front].stock);
        aim.forEach((value, i) => (room[i] += (value - room[i]) * (1 - Math.exp(-seconds * 4))));
        orbit.ground = room;
        const zoom = clamp((progress - 0.04) / 0.7);
        const eased = zoom < 0.5 ? 4 * zoom ** 3 : 1 - (-2 * zoom + 2) ** 3 / 2;
        scene.zoom += (eased - scene.zoom) * (1 - Math.exp(-seconds * 14));
        if (Math.abs(eased - scene.zoom) < 0.0005) scene.zoom = eased;
        // Never fly in between two screens.
        if (progress > 0.02 && !hold && Math.abs(scene.spin - Math.round(scene.spin)) > 0.001 && !turning?.isActive()) turn(Math.round(scene.spin), 0.4, "power3.out");
        if (progress > 0.01) sharpen();
        orbit.render(seconds);
      };
      gsap.ticker.add(frame);
      off.push(() => gsap.ticker.remove(frame));

      /* Entrance: the screens come in from all sides and slow down around him. */
      gsap.set(scene, { spread: 2.7, spin: front - 2.2, presence: 0 });
      gsap.to(scene, { presence: 1, duration: 0.5, ease: "none" });
      gsap.to(scene, { spread: 1, duration: 1.7, ease: "lay" });
      turn(front, 1.9, "lay");
    };

    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      films(visible && !still);
    });
    watch.observe(section);

    const context = gsap.context(() => {
      if (calm) return;
      ScrollTrigger.create({ trigger: section, start: "top top", end: "bottom bottom", onUpdate: (self) => (progress = self.progress), onRefresh: (self) => (progress = self.progress) });
      gsap
        .timeline({ scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: true } })
        .to(q("[data-fade]"), { autoAlpha: 0, y: -40, duration: 0.16, ease: "none" }, 0.02)
        .to(q("[data-closeup]"), { autoAlpha: 1, duration: 0.12, ease: "none" }, 0.74)
        .set({}, {}, 1);
    }, section);
    void start().catch(() => undefined);

    return () => {
      alive = false;
      watch.disconnect();
      off.forEach((undo) => undo());
      context.revert();
      turning?.kill();
      next?.kill();
      reel?.pause();
      sharp?.pause();
      orbit?.dispose();
      orbit = null;
    };
  }, [open]);

  return (
    <section ref={root} className={css.hero} style={{ "--ground": project.stock } as CSSProperties} aria-label="Introduction">
      <div className={css.stage}>
        <h1 className={`${css.name} shout`}>
          <span className="sr-only">Anees Aboobacker, full-stack developer</span>
          {HALVES.map((half, side) => (
            <span key={half} className={css.half} data-side-of={side ? "right" : "left"} aria-hidden>
              {half.split("").map((letter, i) => (
                <span key={i} data-letter style={{ "--i": side * HALVES[0].length + i } as CSSProperties}>
                  {letter}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <Image ref={portrait} className={css.person} src={cover.src} alt={cover.alt} width={cover.width} height={cover.height} sizes="(max-aspect-ratio: 11/10) 62vw, 28vw" preload draggable={false} />
        <div ref={host} className={css.ring} aria-hidden />

        <div className={css.base} data-fade>
          <p className={css.role} data-side>
            Full-stack developer in Kerala, India
          </p>
          <div className={css.actions} data-side>
            <TransitionLink href="/#work" className="button">
              See my work
            </TransitionLink>
            <a className="link" href={site.resume} download={site.resumeFileName}>
              Résumé
            </a>
          </div>
          <div className={css.showing} data-side>
            <TransitionLink href={`/work/${project.id}`} className={css.title}>
              <span className="shout">{project.name}</span>
              <span className={css.kind}>{project.kind}</span>
            </TransitionLink>
            <div className={css.steps}>
              <button
                type="button"
                className={css.step}
                aria-label={paused ? "Play the films" : "Pause the films"}
                onClick={() => {
                  controls.current.pause(!paused);
                  setPaused(!paused);
                }}
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  {paused ? <path d="M4 2.2v11.6L13.500 8z" fill="currentColor" /> : <path d="M5 2.500v11M11 2.500v11" fill="none" stroke="currentColor" strokeWidth="2.8" />}
                </svg>
              </button>
              <button type="button" className={css.step} aria-label="Previous project" onClick={() => controls.current.go(-1)}>
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M10.5 2 4.5 8l6 6" fill="none" stroke="currentColor" strokeWidth="2.4" />
                </svg>
              </button>
              <button type="button" className={css.step} aria-label="Next project" onClick={() => controls.current.go(1)}>
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="m5.500 2 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div className={css.closeup} data-closeup>
          <TransitionLink href={`/work/${project.id}`} className="button">
            View {project.name}
          </TransitionLink>
        </div>
      </div>
    </section>
  );
}
