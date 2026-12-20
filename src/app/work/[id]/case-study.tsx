"use client";

import Image from "next/image";
import { useRef } from "react";
import { projectDetails, type ProjectDetail } from "@/lib/projects";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import PreviewVideo from "@/components/ui/preview-video";
import TransitionLink from "@/components/ui/transition-link";
import Magnetic from "@/components/ui/magnetic";

const pad = (n: number) => String(n).padStart(2, "0");
/** A stable, fake short commit hash for a line of text, so each row reads like `git log --oneline`. */
const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
};
// Spendova's frame exists on disk but is not listed in the project data.
const still = (p: ProjectDetail) => p.poster ?? (p.id === "spendova" ? "/posters/spendova.jpg" : undefined);

export default function CaseStudy({ project }: { project: ProjectDetail }) {
  const ref = useRef<HTMLElement>(null);
  const next = projectDetails[project.nextId];
  const phone = project.device === "phone";
  const poster = still(project);
  const nextPoster = still(next);
  const words = project.listTitle.split(" ");
  const longest = Math.max(...words.map((w) => w.length));
  const team = project.credits.replace(/^Development: /, "").replace(" — ", ", ");
  let chapter = 0;
  const label = (text: string) => (
    <p className="cs-label mono">
      {`// ${pad(++chapter)} ${text}`}
    </p>
  );

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(ref);
      gsap
        .timeline({ delay: 0.35 })
        .from(q(".cs-title .ch"), { yPercent: 115, rotate: 6, duration: 1.3, ease: "expo.out", stagger: 0.035 })
        .from(q(".cs-top > *, .cs-intro > *"), { y: 30, autoAlpha: 0, duration: 1, ease: "expo.out", stagger: 0.06 }, 0.4);

      // The film starts as a card and opens out to the full width as it scrolls in.
      if (!phone) {
        gsap.fromTo(
          q(".cs-frame"),
          { clipPath: "inset(6% 16% 6% 16% round 1.2rem)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0rem)",
            ease: "none",
            scrollTrigger: { trigger: q(".cs-media")[0], start: "top 85%", end: "top 10%", scrub: true },
          },
        );
        gsap.fromTo(q(".cs-frame > *"), { scale: 1.12 }, {
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: q(".cs-media")[0], start: "top 85%", end: "top 10%", scrub: true },
        });
      }

      gsap.fromTo(
        q(".cs-say .w"),
        { opacity: 0.14 },
        { opacity: 1, stagger: 0.05, ease: "none", scrollTrigger: { trigger: q(".cs-say")[0], start: "top 78%", end: "bottom 45%", scrub: true } },
      );
      for (const row of q(".cs-fact, .cs-row, .cs-mod, .cs-role")) {
        gsap.from(row, { y: 50, autoAlpha: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: row, start: "top 92%", once: true } });
      }
      gsap.to(q(".cs-marquee-track"), {
        xPercent: -50,
        ease: "none",
        scrollTrigger: { trigger: q(".cs-stack")[0], start: "top bottom", end: "bottom top", scrub: 0.6 },
      });
    },
    { scope: ref },
  );

  return (
    <main ref={ref} id="main" className="cs">
      <header className="cs-hero">
        <div className="cs-top mono">
          <span>
            <b className="acc">$</b> cat ./projects/{project.id}/README.md
          </span>
          <span>[{pad(project.index)}/{pad(project.total)}]</span>
        </div>

        <p className="cs-hash mono" aria-hidden>#</p>
        <h1
          className="cs-title"
          aria-label={project.listTitle}
          style={{ ["--len" as string]: project.listTitle.length, ["--word" as string]: longest }}
        >
          {words.map((word, w) => (
            <span key={w} className="cs-word" aria-hidden>
              {word.split("").map((ch, i) => (
                <span key={i} className="ch">
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </h1>

        <div className="cs-intro">
          <p className="cs-sum"><span className="cs-quote" aria-hidden>&gt; </span>{project.summary}</p>
          {project.liveUrl && (
            <Magnetic>
              <a className="pill solid" href={project.liveUrl} target="_blank" rel="noopener noreferrer" data-cursor="Open">
                {project.liveLabel === "Source" ? "View source ↗" : "Live site ↗"}
              </a>
            </Magnetic>
          )}
        </div>
      </header>

      <section className={`cs-media ${phone ? "is-phone" : ""}`} aria-label="Preview">
        <div className="cs-frame">
          {project.video ? (
            <PreviewVideo src={project.video} poster={poster} label={`${project.listTitle} film`} />
          ) : poster ? (
            <Image src={poster} alt={`${project.listTitle} screenshot`} width={1920} height={1080} sizes="100vw" />
          ) : null}
        </div>
      </section>

      <div className="cs-front mono">
        <p className="dim">---</p>
        <dl>
          <div className="cs-fact"><dt>type</dt><dd>{project.category.toLowerCase()}</dd></div>
          <div className="cs-fact"><dt>role</dt><dd>{(project.role ?? "Full-stack developer").toLowerCase()}</dd></div>
          <div className="cs-fact"><dt>team</dt><dd>{team}</dd></div>
          <div className="cs-fact"><dt>where</dt><dd>{project.locationYear}</dd></div>
          <div className="cs-fact"><dt>stack</dt><dd>[{project.stack.map((x) => x.toLowerCase()).join(", ")}]</dd></div>
        </dl>
        <p className="dim">---</p>
      </div>

      <section className="cs-sec">
        {label("overview")}
        <p className="cs-say">
          {project.about.split(" ").map((w, i) => (
            <span key={i} className="w">
              {w}{" "}
            </span>
          ))}
        </p>
      </section>

      <section className="cs-sec">
        {label("git log --oneline")}
        <ol className="cs-rows">
          {project.highlights.map((item, i) => (
            <li key={item} className="cs-row">
              <span className="cs-no mono">{hash(item)}</span>
              <p>
                <span className="cs-feat mono">{i === 0 ? "feat" : i % 3 === 2 ? "perf" : "feat"}:</span> {item}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {project.modules && (
        <section className="cs-sec">
          {label("modules")}
          <div className="cs-mods">
            {project.modules.map((m, i) => (
              <details key={m.title} className="cs-mod" open={i === 0}>
                <summary>
                  <span className="cs-no mono">{"▸"}</span>
                  <span className="cs-mod-t">
                    <span className="cs-dir mono">src/modules/</span>
                    {m.title}
                  </span>
                  <span className="cs-plus" aria-hidden />
                </summary>
                <div className="cs-mod-b">
                  <p>{m.description}</p>
                  {m.points && (
                    <ul>
                      {m.points.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      {project.rolesMatrix && (
        <section className="cs-sec">
          {label("user roles")}
          <dl className="cs-roles">
            {project.rolesMatrix.map((r) => (
              <div key={r.role} className="cs-role">
                <dt>
                  <span className="serif">{r.role}</span>
                  <span className="mono dim">{r.badge}</span>
                </dt>
                <dd>{r.scope}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="cs-stack" aria-label={`Built with ${project.stack.join(", ")}`}>
        <div className="cs-marquee" aria-hidden>
          <div className="cs-marquee-track">
            {[0, 1].map((k) => (
              <span key={k}>
                {project.stack.map((s) => (
                  <span key={s}>
                    {s}
                    <i>✦</i>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      </section>

      <TransitionLink href={`/work/${next.id}`} label={next.listTitle} className="cs-next" data-cursor="Next">
        {nextPoster && <Image className="cs-next-img" src={nextPoster} alt="" fill sizes="100vw" />}
        <span className="cs-next-k mono">next → {pad(next.index)}</span>
        <strong className="cs-next-t" style={{ ["--len" as string]: next.listTitle.length }}>{next.listTitle}</strong>
        <span className="cs-next-c mono">{next.category}</span>
      </TransitionLink>
    </main>
  );
}
