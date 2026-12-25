"use client";

import { useEffect, useRef, useState } from "react";
import Film from "@/components/ui/film";
import { decodePicture } from "@/lib/gl";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import type { Paper } from "@/lib/paper/engine";
import { loopOf, posterOf } from "@/lib/projects";
import css from "./paper-story.module.css";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Shares of the scroll where the forms land, and where they turn over. */
const LAND = [0.02, 0.5];
const TURN = [0.6, 0.88];

/**
 * The old office forms blow about, lay themselves out as a wall that spells a
 * line, then turn over one by one, and on the other side the product is
 * running. A4 is 1:√2, so forty sheets make almost exactly one 16:9 screen.
 */
export default function PaperStory({ id, lines }: { id: string; lines: string[] }) {
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const section = root.current;
    const holder = host.current;
    if (!section || !holder) return;
    let alive = true;
    let paper: Paper | null = null;
    let video: HTMLVideoElement | null = null;
    let visible = false;
    let progress = 0;
    let begun = false;
    const off: (() => void)[] = [];

    const start = async () => {
      const [{ Paper: Engine }, forms] = await Promise.all([import("@/lib/paper/engine"), import("@/lib/paper/forms")]);
      const fonts = forms.readFonts();
      await forms.loadFormFonts(fonts);
      if (!alive) return;
      const small = Math.min(window.innerWidth, window.innerHeight) < 700;
      const canvas = document.createElement("canvas");
      holder.append(canvas);
      off.push(() => canvas.remove());
      const ground = getComputedStyle(section).backgroundColor.match(/[\d.]+/g)?.slice(0, 3).map((n) => Number(n) / 255) ?? [1, 0.62, 0.77];
      paper = new Engine(canvas, { count: small ? 46 : 52, shape: "wide", ground: ground as [number, number, number], onLost: () => setStill(true) });
      const { scene } = paper;
      scene.sentence = 1;

      let written = false;
      let retype = 0;
      const write = () => {
        written = true;
        paper?.setSentence(forms.drawMessage(fonts, lines, 2048, 1158, paper.visible));
      };
      const measure = () => {
        const box = holder.getBoundingClientRect();
        paper?.resize(box.width, box.height, Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75));
        window.clearTimeout(retype);
        if (written) retype = window.setTimeout(write, 200);
      };
      measure();
      paper.setForms(forms.drawAtlas(fonts, small ? 340 : 512));
      write();
      void decodePicture(posterOf(id)).then((poster) => paper?.setPoster(poster), () => undefined);

      const film = () => {
        if (video) return video;
        video = document.createElement("video");
        video.muted = video.loop = video.playsInline = true;
        video.src = loopOf(id);
        paper?.setFilm(video);
        return video;
      };

      let last = { x: 0, y: 0, t: 0 };
      const move = (event: PointerEvent) => {
        if (!visible || !paper) return;
        const box = holder.getBoundingClientRect();
        const x = event.clientX - box.left;
        const y = event.clientY - box.top;
        const dt = Math.max(8, event.timeStamp - last.t) / 1000;
        if (last.t && dt < 0.2) paper.breeze(x, y, (x - last.x) / dt, (y - last.y) / dt);
        last = { x, y, t: event.timeStamp };
      };
      const frame = (_: number, delta: number) => {
        if (!paper || !visible) return;
        const gather = clamp((progress - LAND[0]) / (LAND[1] - LAND[0]));
        const flip = clamp((progress - TURN[0]) / (TURN[1] - TURN[0]));
        const ease = 1 - Math.exp(-delta * 0.013);
        scene.gather += (gather - scene.gather) * ease;
        scene.flip += (flip - scene.flip) * ease;
        if (Math.abs(gather - scene.gather) < 0.0004) scene.gather = gather;
        if (Math.abs(flip - scene.flip) < 0.0004) scene.flip = flip;
        if (flip > 0) {
          const v = film();
          if (v.paused) void v.play().catch(() => undefined);
        } else if (video && !video.paused && scene.flip < 0.001) video.pause();
        paper.render(delta / 1000);
      };
      const observer = new ResizeObserver(measure);
      observer.observe(holder);
      window.addEventListener("pointermove", move, { passive: true });
      gsap.ticker.add(frame);
      off.push(() => {
        window.clearTimeout(retype);
        observer.disconnect();
        window.removeEventListener("pointermove", move);
        gsap.ticker.remove(frame);
      });
    };

    if (prefersReducedMotion()) {
      const frame = requestAnimationFrame(() => setStill(true));
      return () => cancelAnimationFrame(frame);
    }
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || begun) return;
        begun = true;
        void start().catch(() => setStill(true));
      },
      { rootMargin: "100% 0px" },
    );
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) video?.pause();
    });
    near.observe(section);
    watch.observe(section);
    const read = (self: ScrollTrigger) => (progress = self.progress);
    const trigger = ScrollTrigger.create({ trigger: section, start: "top top", end: "bottom bottom", onUpdate: read, onRefresh: read });

    return () => {
      alive = false;
      near.disconnect();
      watch.disconnect();
      trigger.kill();
      off.forEach((undo) => undo());
      video?.pause();
      paper?.dispose();
    };
  }, [id, lines]);

  // The section changes height when it falls back to the plain film.
  useEffect(() => {
    if (still) ScrollTrigger.refresh();
  }, [still]);

  return (
    <section ref={root} className={css.section} data-still={still} aria-label={lines.join(" ")}>
      <div className={css.stage}>
        <div ref={host} className={css.paper} aria-hidden />
      </div>
      <div className={css.film}>{still && <Film id={id} name="" active sizes="95vw" />}</div>
    </section>
  );
}
