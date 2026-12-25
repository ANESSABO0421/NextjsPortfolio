"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import type { ReplacedForm } from "@/lib/replaced";
import css from "./replaced.module.css";

const WIDTH = 720;
const HEIGHT = 1018;
/** A hand-drawn stroke, different for each line. */
const strokes = ["M0 .55C.2 .3 .5 .62 1 .4", "M0 .42C.3 .7 .6 .32 1 .56", "M0 .6C.25 .42 .7 .66 1 .36", "M0 .4C.4 .36 .55 .7 1 .5"];

/**
 * The forms a product replaced. Scrolling works down the list: each line is
 * highlighted, the card turns up that form, then turns over to show the screen
 * that took its place, and the pen crosses the line out.
 */
export default function Replaced({ items }: { items: ReplacedForm[] }) {
  const root = useRef<HTMLElement>(null);
  const flipper = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(0);
  const [struck, setStruck] = useState(-1);
  const current = useRef(-1);
  const card = useRef<{ show: (index: number) => void } | null>(null);

  const select = useCallback((index: number) => {
    if (index === current.current) return;
    current.current = index;
    setOn(index);
    card.current?.show(index);
  }, []);

  useEffect(() => {
    const section = root.current;
    const turner = flipper.current;
    if (!section || !turner) return;
    const faces = Array.from(turner.querySelectorAll("canvas"));
    const calm = prefersReducedMotion();
    let alive = true;
    let timeline: gsap.core.Timeline | null = null;

    const prepare = async () => {
      const forms = await import("@/lib/paper/forms");
      const fonts = forms.readFonts();
      await forms.loadFormFonts(fonts);
      if (!alive) return;

      const screens = items.map((item) => {
        const image = new Image();
        image.src = item.screen;
        return image;
      });

      const paint = (face: HTMLCanvasElement, index: number, kind: "paper" | "software") => {
        const ctx = face.getContext("2d");
        if (!ctx) return;
        const item = items[index];
        face.dataset.kind = kind;
        ctx.clearRect(0, 0, WIDTH, HEIGHT);
        if (kind === "paper") {
          const sheet = document.createElement("canvas");
          sheet.width = WIDTH;
          sheet.height = HEIGHT;
          const s = sheet.getContext("2d");
          if (!s) return;
          forms.drawForm(s, fonts, item.form, 0, 0, WIDTH, HEIGHT);
          // Tint the stock without filling in the punch holes.
          ctx.drawImage(sheet, 0, 0);
          ctx.globalCompositeOperation = "source-in";
          ctx.fillStyle = item.stock;
          ctx.fillRect(0, 0, WIDTH, HEIGHT);
          ctx.globalCompositeOperation = "multiply";
          ctx.drawImage(sheet, 0, 0);
          ctx.globalCompositeOperation = "source-over";
          return;
        }
        const image = screens[index];
        const picture = () => {
          if (face.dataset.kind === "software" && current.current === index && image.naturalWidth) ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
        };
        ctx.fillStyle = "#2b1a7e";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        if (image.complete) picture();
        else image.addEventListener("load", picture, { once: true });
      };

      const state = { turn: 0 };
      const apply = () => {
        const between = Math.sin((state.turn % 1) * Math.PI);
        turner.style.transform = `translateY(${-between * 5}%) rotateZ(${between * -3}deg) rotateY(${state.turn * 180}deg)`;
      };

      card.current = {
        show(index) {
          timeline?.kill();
          const facing = Math.round(state.turn);
          if (calm) {
            paint(faces[facing % 2], index, "software");
            setStruck(index);
            return;
          }
          paint(faces[(facing + 1) % 2], index, "paper");
          timeline = gsap
            .timeline()
            .to(state, { turn: facing + 1, duration: 0.6, ease: "turn", onUpdate: apply })
            .add(() => paint(faces[facing % 2], index, "software"))
            .to(state, { turn: facing + 2, duration: 0.75, ease: "turn", onUpdate: apply }, "+=0.3")
            .add(() => setStruck(index), "<0.15");
        },
      };
      paint(faces[0], Math.max(0, current.current), "paper");
      if (current.current >= 0) card.current.show(current.current);
    };

    // Nothing loads until the section is a screen or so away.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        void prepare();
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(section);

    const context = gsap.context(() => {
      if (calm) {
        select(0);
        return;
      }
      ScrollTrigger.create({
        trigger: section,
        start: "top 45%",
        end: "bottom bottom",
        onUpdate: (self) => select(Math.min(items.length - 1, Math.floor(self.progress * items.length))),
      });
    });

    return () => {
      alive = false;
      near.disconnect();
      timeline?.kill();
      context.revert();
      card.current = null;
    };
  }, [select, items]);

  return (
    <section ref={root} className={css.section} aria-labelledby="replaced">
      <div className={css.stage}>
        <h2 id="replaced" className="shout head">
          What it replaced.
        </h2>
        <ol className={css.list}>
          {items.map((item, i) => (
            <li key={item.form} className={css.item} data-on={i === on} data-struck={i <= struck || i < on}>
              <button type="button" className={`${css.name} shout`} onClick={() => select(i)} onPointerEnter={(event) => event.pointerType === "mouse" && select(i)} onFocus={() => select(i)}>
                <del>{item.paper}</del>
                <svg className={css.pen} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
                  <path d={strokes[i % strokes.length]} pathLength={1} />
                </svg>
              </button>
              <p className={css.what}>
                <ins>{item.software}</ins>
              </p>
            </li>
          ))}
        </ol>
        <div className={css.card} aria-hidden>
          <div ref={flipper} className={css.flipper}>
            <canvas className={css.face} width={WIDTH} height={HEIGHT} />
            <canvas className={css.face} width={WIDTH} height={HEIGHT} />
          </div>
        </div>
      </div>
    </section>
  );
}
