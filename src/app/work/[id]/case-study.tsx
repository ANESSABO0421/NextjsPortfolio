import type { CSSProperties } from "react";
import CaseFilm from "@/components/project/case-film";
import css from "@/components/project/case.module.css";
import LeaveDesk from "@/components/project/leave-desk";
import Modules from "@/components/project/modules";
import NextProject from "@/components/project/next-project";
import PaperStory from "@/components/project/paper-story";
import Replaced from "@/components/project/replaced";
import type { ProjectDetail } from "@/lib/projects";
import { replacedBy } from "@/lib/replaced";
import { ems, widest } from "@/lib/type-fit";

export default function CaseStudy({ project }: { project: ProjectDetail }) {
  const replaced = replacedBy(project.id);
  const facts = [
    ["What it is", project.kind],
    ["My part", project.role],
    ["Team", project.team],
    ["Where and when", `${project.place}, ${project.year}`],
  ];

  return (
    <main id="main" tabIndex={-1} className={css.page} style={{ "--stock": project.stock, "--fit": ems(project.name), "--fit-word": widest(project.lines ?? [project.name]) } as CSSProperties}>
      <header className={css.hero}>
        <h1 className={`${css.title} shout`}>{project.name}</h1>
        <CaseFilm project={project} />
      </header>

      <section className={css.story} aria-label="Overview">
        <p>{project.about}</p>
        <dl className={css.facts}>
          {facts.map(([term, detail]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
          {project.link && (
            <a className="button" href={project.link.href} target="_blank" rel="noopener noreferrer">
              {project.link.label}
            </a>
          )}
        </dl>
      </section>

      {project.figures && (
        <dl className={css.figures}>
          {project.figures.map((figure) => (
            <div key={figure.label}>
              <dt>{figure.label}</dt>
              <dd className="shout">{figure.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {project.paper && <PaperStory id={project.id} lines={project.paper} />}

      <section className={css.built} aria-labelledby="built" style={project.paper ? { paddingTop: "clamp(4rem, 15svh, 9rem)" } : undefined}>
        <h2 id="built" className="shout">
          What I built.
        </h2>
        <ul>
          {project.built.map((item) => (
            <li key={item}>
              <p>{item}</p>
            </li>
          ))}
        </ul>
      </section>

      {replaced.length > 1 && <Replaced items={replaced} />}

      {project.modules && (
        <section className={css.modules} aria-labelledby="modules">
          <h2 id="modules" className="shout">
            Inside {project.name}.
          </h2>
          <Modules modules={project.modules} />
        </section>
      )}

      {project.id === "obsera" && <LeaveDesk />}

      {project.people && (
        <section className={css.people} aria-labelledby="people">
          <h2 id="people" className="shout">
            Who uses it.
          </h2>
          <dl>
            {project.people.map((person) => (
              <div key={person.role}>
                <dt>{person.role}</dt>
                <dd>{person.scope}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className={css.stack} aria-labelledby="stack">
        <h2 id="stack">Built with</h2>
        <p className="shout">{project.stack.join(", ")}.</p>
      </section>

      <NextProject project={project.next} />
    </main>
  );
}
