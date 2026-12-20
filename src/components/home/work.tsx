"use client";

import Image from "next/image";
import PreviewVideo from "@/components/ui/preview-video";
import { useRef, useState } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { allProjects } from "@/lib/projects";
import { setShape } from "@/lib/particle-bus";
import TransitionLink from "@/components/ui/transition-link";
import SplitWords from "@/components/ui/split-words";
import { useShape } from "@/components/home/use-shape";

const pad = (n: number) => String(n).padStart(2, "0");
const cover = (p: (typeof allProjects)[number]) => p.poster ?? (p.id === "spendova" ? "/posters/spendova.jpg" : undefined);
const n = allProjects.length;

/**
 * Wide screens: a pinned stage. Scrolling flips through the projects; the
 * particles rebuild each screenshot on the right, and hovering that area shows
 * the real image. Narrow screens: a plain list with the images inline.
 */
export default function Work() {
  const headRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const inStage = useRef(false);
  useShape(headRef, "galaxy");

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 64rem)", () => {
      const pin = ScrollTrigger.create({
        trigger: stageRef.current,
        start: "top top",
        end: () => `+=${window.innerHeight * 0.85 * n}`,
        pin: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const i = Math.min(n - 1, Math.floor(self.progress * n));
          if (i === activeRef.current) return;
          activeRef.current = i;
          setActive(i);
          if (inStage.current) setShape(`project:${allProjects[i].id}`);
        },
      });
      const zone = ScrollTrigger.create({
        trigger: wrapRef.current,
        start: "top 55%",
        end: "bottom+=4 55%",
        onToggle: (self) => {
          inStage.current = self.isActive;
          if (self.isActive) setShape(`project:${allProjects[activeRef.current].id}`);
        },
      });
      return () => {
        pin.kill();
        zone.kill();
      };
    });
    mm.add("(max-width: 63.9rem)", () => {
      const zone = ScrollTrigger.create({
        trigger: wrapRef.current,
        start: "top 55%",
        end: "bottom+=4 55%",
        onToggle: (self) => self.isActive && setShape("galaxy"),
      });
      return () => zone.kill();
    });

    if (!prefersReducedMotion()) {
      const q = gsap.utils.selector(headRef);
      gsap.from(q(".sw-i"), { yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: headRef.current, start: "top 75%", once: true } });
    }
    return () => mm.revert();
  });

  const current = allProjects[active];

  return (
    <section id="works" className="w-sec">
      <div ref={headRef} className="sec w-head">
        <p className="label mono">{"// 02 work"}</p>
        <h2 className="big">
          <SplitWords text="Stuff I've built" />
          <sup className="mono">{pad(n)}</sup>
        </h2>
        <p className="w-intro">
          Mostly ERPs and internal tools, plus a couple of side projects and mobile apps. Scroll to step through them. Hover a screen to play the recording.
        </p>
      </div>

      <div ref={wrapRef} className="w-wrap">
        <div ref={stageRef} className="w-stage">
          <div className="w-info">
            {allProjects.map((p, i) => {
              const src = cover(p);
              return (
                <article key={p.id} className="w-proj" data-active={i === active}>
                  <p className="mono w-num">
                    <span className="dim">$ git checkout</span> <span className="acc">{p.id}</span>{" "}
                    <span className="dim">[{pad(i + 1)}/{pad(n)}]</span>
                  </p>
                  <h3
                    className="w-title"
                    style={{ ["--word" as string]: Math.max(...p.listTitle.split(" ").map((w) => w.length)) }}
                  >
                    <span className="sr-only">{p.listTitle}</span>
                    <span aria-hidden>
                      {/* Letters animate one by one, but each word stays whole so lines only break between words. */}
                      {p.listTitle.split(" ").map((word, w, all) => {
                        const start = all.slice(0, w).join(" ").length + (w ? 1 : 0);
                        return (
                          <span key={w} className="w-word">
                            {word.split("").map((c, k) => (
                              <span key={k} className="ch" style={{ ["--i" as string]: start + k }}>
                                {c}
                              </span>
                            ))}
                          </span>
                        );
                      })}
                    </span>
                  </h3>
                  <p className="mono w-cat">
                    <span className="c">{"// "}{p.category.toLowerCase()} · {p.year}</span>
                  </p>
                  <p className="w-sum">{p.summary}</p>
                  <p className="w-tags mono">
                    <span className="p">deps</span>: [
                    {p.stack.slice(0, 4).map((s, k) => (
                      <span key={s}>
                        {k > 0 && ", "}
                        <span className="s">&quot;{s.toLowerCase()}&quot;</span>
                      </span>
                    ))}
                    ]
                  </p>
                  <div className="w-mimg">
                    {/* The film when there is one (it loads and plays only while on screen), else the screenshot. */}
                    {p.video ? (
                      <PreviewVideo src={p.video} poster={src} label={`${p.listTitle} film`} />
                    ) : src ? (
                      <Image src={src} alt={`${p.listTitle} screenshot`} fill sizes="92vw" />
                    ) : null}
                  </div>
                  <TransitionLink href={`/work/${p.id}`} label={p.listTitle} className="w-open mono">
                    <b>$</b> open ./case-study <span aria-hidden>→</span>
                  </TransitionLink>
                </article>
              );
            })}
          </div>

          <TransitionLink
            href={`/work/${current.id}`}
            label={current.listTitle}
            className="w-shot"
            onPointerEnter={(e) => e.currentTarget.querySelector<HTMLVideoElement>('video[data-on="true"]')?.play().catch(() => {})}
            onPointerLeave={(e) => e.currentTarget.querySelectorAll("video").forEach((v) => v.pause())}
            data-cursor="View"
            aria-label={`Open the ${current.listTitle} case study`}
          >
            {allProjects.map((p, i) => {
              const src = cover(p);
              if (p.video) return <video key={p.id} src={p.video} poster={src ?? undefined} muted playsInline loop preload="none" data-on={i === active} />;
              return src ? <Image key={p.id} src={src} alt="" fill sizes="44vw" data-on={i === active} /> : null;
            })}
          </TransitionLink>

          <ol className="w-index mono" aria-hidden>
            {allProjects.map((p, i) => (
              <li key={p.id} data-on={i === active}>
                {pad(i + 1)}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
