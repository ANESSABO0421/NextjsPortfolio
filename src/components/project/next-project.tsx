"use client";

import { useRef, type CSSProperties } from "react";
import Film from "@/components/ui/film";
import TransitionLink from "@/components/ui/transition-link";
import type { Project } from "@/lib/projects";
import { ems, widest } from "@/lib/type-fit";
import { useInView } from "@/lib/use-in-view";
import css from "./case.module.css";

export default function NextProject({ project }: { project: Project }) {
  const film = useRef<HTMLDivElement>(null);
  const near = useInView(film, "60% 0px");
  return (
    <TransitionLink
      href={`/work/${project.id}`}
      className={css.next}
      film={() => film.current}
      style={{ "--stock": project.stock, "--fit": ems(project.name), "--fit-word": widest(project.lines ?? [project.name]) } as CSSProperties}
    >
      <span className="lead">Next project</span>
      <h2 className="shout">{project.name}</h2>
      <div ref={film} className={css.nextFilm}>
        <Film id={project.id} name={project.name} active={near} near={near} sizes="95vw" />
      </div>
    </TransitionLink>
  );
}
