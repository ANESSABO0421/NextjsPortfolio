"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef } from "react";
import { roles } from "@/lib/experience";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { allProjects } from "@/lib/projects";
import { site } from "@/lib/site";
import { useInView } from "@/lib/use-in-view";
import css from "./about.module.css";

/** What he says, with a picture dropped in after some of the words. */
const saying: (string | { film: string } | "face")[] = [
  "I’m a full-stack developer",
  "face",
  "from Kerala. I design, build and run whole products,",
  { film: "obsera" },
  "from the database to the last button,",
  { film: "spendova" },
  "and I stick around when they break in production.",
];

const figures = [
  { value: allProjects.length, suffix: "", label: "products designed, built and shipped" },
  { value: roles.length, suffix: "", label: "teams, including my own studio, SkiaFlow" },
  { value: 6000, suffix: "+", label: "lines of old React taken apart and rebuilt" },
  { value: 15, suffix: "+", label: "production bugs found and fixed" },
];

/** One film out of the hero's 3 × 3 video, which the browser already has. */
function Tile({ id }: { id: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const index = allProjects.findIndex((project) => project.id === id);
  const near = useInView(video, "20% 0px");
  useEffect(() => {
    const v = video.current;
    if (!v || prefersReducedMotion()) return;
    if (near) void v.play().catch(() => undefined);
    else v.pause();
  }, [near]);
  return <video ref={video} src={near ? "/film/orbit.mp4" : undefined} poster="/film/orbit.webp" muted loop playsInline preload="none" style={{ left: `${(index % 3) * -100}%`, top: `calc(50% - ${(Math.floor(index / 3) * 2 + 1) * 0.5} * var(--tile))` }} />;
}

export default function About() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const say = root.current!.querySelector("[data-say]")!;
      const timeline = gsap.timeline({ scrollTrigger: { trigger: say, start: "top 78%", end: "bottom 46%", scrub: true } });
      // Word by word as you read down; the pictures open like an eye.
      say.querySelectorAll<HTMLElement>("[data-word], [data-pill]").forEach((part, i) => {
        if (part.dataset.pill !== undefined) timeline.fromTo(part, { width: 0, marginInline: 0 }, { width: "1.75em", marginInline: "0.06em", duration: 3, ease: "power2.out" }, i);
        else timeline.fromTo(part, { opacity: 0.5 }, { opacity: 1, duration: 1.6, ease: "none" }, i);
      });
      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((node) => {
        const tally = { value: 0 };
        const target = Number(node.dataset.count);
        gsap.to(tally, {
          value: target,
          duration: 1.5,
          ease: "power3.out",
          onUpdate: () => {
            node.textContent = Math.round(tally.value).toLocaleString("en-IN");
          },
          scrollTrigger: { trigger: node, start: "top 88%", once: true },
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="about" className={css.section} aria-label="About">
      <p className={`${css.say} shout`} data-say>
        {saying.map((part, i) => {
          if (part === "face")
            return (
              <Fragment key={i}>
                <span className={`${css.pill} ${css.face}`} data-pill aria-hidden>
                  <Image src={site.portraitCasual} alt="" width={480} height={640} sizes="12vw" style={{ objectPosition: "44% 22%", scale: "2.1", transformOrigin: "46% 24%" }} />
                </span>{" "}
              </Fragment>
            );
          if (typeof part === "object")
            return (
              <Fragment key={i}>
                <span className={css.pill} data-pill aria-hidden>
                  <Tile id={part.film} />
                </span>{" "}
              </Fragment>
            );
          return part.split(" ").map((word, w) => (
            <Fragment key={`${i}-${w}`}>
              <span data-word>{word}</span>{" "}
            </Fragment>
          ));
        })}
      </p>
      <dl className={css.figures}>
        {figures.map((figure) => (
          <div key={figure.label}>
            <dt>{figure.label}</dt>
            <dd className="shout">
              <span data-count={figure.value}>{figure.value.toLocaleString("en-IN")}</span>
              {figure.suffix}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
