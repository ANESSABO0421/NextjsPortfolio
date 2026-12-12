"use client";

import Image from "next/image";
import { Plus } from "lucide-react";
import { projectDetails, type ProjectDetail } from "@/lib/projects";
import PreviewVideo from "@/components/ui/preview-video";
import Ribbon, { stripeWidth } from "@/components/ui/ribbon";
import TransitionLink from "@/components/ui/transition-link";

// Each case study is painted in one of the three liveries, in turn.
const grounds = [
  { ground: "var(--sky)", on: "var(--ink)", livery: "maroon" },
  { ground: "var(--maroon)", on: "var(--white)", livery: "sky" },
  { ground: "var(--yellow)", on: "var(--ink)", livery: "maroon" },
] as const;
const paint = (index: number) => grounds[(index - 1) % grounds.length];

const across = (w: number, h: number) => `M${-stripeWidth()} ${h * 0.5}L${w + stripeWidth()} ${h * 0.5}`;

export default function CaseStudy({ project }: { project: ProjectDetail }) {
  const look = paint(project.index);
  const next = projectDetails[project.nextId];
  const nextLook = paint(next.index);
  const phone = project.device === "phone";

  return (
    <main id="main" style={{ ["--ground" as string]: look.ground, ["--on" as string]: look.on }}>
      <style>{`:root{--header:${look.on}}`}</style>
      <header className="case-hero">
        <div className="wrap">
          <h1 className="case-title display" style={{
              ["--len" as string]: project.listTitle.length,
              ["--word" as string]: Math.max(...project.listTitle.split(" ").map((word) => word.length)),
            }}>
            {project.listTitle}
          </h1>
          <div className="case-meta">
            <p className="lead max-w-[38ch]">{project.summary}</p>
            <dl className="facts !mt-0">
              <dt>What</dt>
              <dd>{project.category}</dd>
              {project.role && (
                <>
                  <dt>My part</dt>
                  <dd>{project.role}</dd>
                </>
              )}
              <dt>Team</dt>
              <dd>{project.credits.replace(/^Development: /, "").replace(" — ", ", ")}</dd>
              <dt>Year</dt>
              <dd>{project.year}</dd>
              {project.liveUrl && (
                <>
                  <dt>{project.liveLabel === "Source" ? "Code" : "Live"}</dt>
                  <dd>
                    <a className="link" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                      {project.liveLabel === "Source" ? "View on GitHub" : "Visit the site"}
                    </a>
                  </dd>
                </>
              )}
            </dl>
          </div>
        </div>
        <div className="case-media wrap">
          <Ribbon build={across} livery={look.livery} draw="load" delay={0.3} duration={1.3} ease="power2.inOut" />
          {project.video && (
            <div className={`frame ${phone ? "phone" : ""}`}>
              <PreviewVideo src={project.video} poster={project.poster} label={`${project.listTitle} screen recording`} />
            </div>
          )}
          {!project.video && project.poster && (
            <div className="frame">
              <Image src={project.poster} alt="" width={1280} height={720} />
            </div>
          )}
          {!project.video && !project.poster && <div className="h-[clamp(8rem,16vw,15rem)]" />}
        </div>
      </header>

      <div className="case-body">
        <div className="wrap">
          <section className="split">
            <h2 className="display">What it is</h2>
            <p className="lead max-w-[56ch]">{project.about}</p>
          </section>
          <section className="split">
            <h2 className="display">What I built</h2>
            <ul className="points">
              {project.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
          {project.modules && (
            <section className="split">
              <h2 className="display">Inside it</h2>
              <div>
                {project.modules.map((item, i) => (
                  <details key={item.title} className="mod" open={i === 0}>
                    <summary>
                      {item.title}
                      <Plus aria-hidden strokeWidth={3} />
                    </summary>
                    <div>
                      <p>{item.description}</p>
                      {item.points && (
                        <ul className="points">
                          {item.points.map((point) => (
                            <li key={point}>{point}</li>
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
            <section className="split">
              <h2 className="display">Who uses it</h2>
              <dl className="grid gap-x-12 gap-y-7 sm:grid-cols-2">
                {project.rolesMatrix.map((item) => (
                  <div key={item.role}>
                    <dt className="text-[1.2em] font-bold">{item.role}</dt>
                    <dd>{item.scope}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <section className="split">
            <h2 className="display">Built with</h2>
            <p className="lead max-w-[52ch] font-semibold">{project.stack.join(", ")}</p>
          </section>
        </div>
      </div>

      <TransitionLink
        href={`/work/${next.id}`}
        label={next.listTitle}
        className="next wrap"
        style={{ ["--ground" as string]: nextLook.ground, ["--on" as string]: nextLook.on }}
      >
        <span className="lead font-bold">Next stop</span>
        <strong className="display">{next.listTitle}</strong>
      </TransitionLink>
    </main>
  );
}
