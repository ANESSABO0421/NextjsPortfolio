"use client";

import { useState } from "react";
import Film from "@/components/ui/film";
import type { Project } from "@/lib/projects";
import css from "./case.module.css";

/** The loop at the top of a project page. One press swaps it for the whole film. */
export default function CaseFilm({ project }: { project: Project }) {
  const [full, setFull] = useState(false);
  return (
    <div className={css.film} data-hero-film>
      {full ? (
        <video src={project.film.src} controls autoPlay playsInline aria-label={`${project.name}, the full film`} />
      ) : (
        <>
          <Film id={project.id} name={project.name} active sizes="95vw" preload />
          <button type="button" className={`button ${css.play}`} onClick={() => setFull(true)}>
            {project.film.sound ? "Play the film with sound" : "Play the full film"}
          </button>
        </>
      )}
    </div>
  );
}
