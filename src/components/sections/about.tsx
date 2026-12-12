"use client";

import Image from "next/image";
import { education } from "@/lib/experience";
import { site } from "@/lib/site";
import Ribbon, { gutterWidth, route, stripeWidth } from "@/components/ui/ribbon";

const build = (w: number, h: number) => {
  const s = stripeWidth();
  const x = gutterWidth() + s / 2;
  const y = h - s * 1.1;
  return route([[x, -1], [x, y], [w + s, y]], s * 1.15);
};

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="about">
      <Ribbon build={build} start="top 85%" end="bottom 95%" />
      <div className="inner">
        <h2 id="about-title" className="display headline max-w-[13ch]">
          I turn office paperwork into software.
        </h2>
        <div className="grid2">
          <figure>
            <Image
              src={site.portraitCasual}
              alt={`${site.name} leaning against a wall in a brown shirt and cream trousers`}
              fill
              sizes="(max-width: 960px) 75vw, 36vw"
              className="object-cover object-[50%_30%]"
            />
          </figure>
          <div className="copy">
            <p className="lead">
              I’m a full stack developer from Kerala. I build ERPs, HR systems and real-time tools for institutions: the
              screens staff open every working day, the APIs behind them and the database underneath.
            </p>
            <p>
              Right now I own the Leave Management module of a multi-tenant HRMS at XY-NEX and Alans Academy, and I’m
              leading the refactor of its frontend and backend.
            </p>
            <p>
              I also run {site.studio.name}, a freelance studio I founded in {site.studio.founded}. It has shipped two
              client products so far, KrisCorp and Malappuram FC Ultras.
            </p>
            <dl className="facts">
              <dt>Studied</dt>
              <dd>
                {education.degree}, {education.university}
              </dd>
              <dt>Speaks</dt>
              <dd>{site.languages.map((language) => language.name).join(", ")}</dd>
              <dt>Based in</dt>
              <dd>{site.region}</dd>
            </dl>
            <p className="mt-3">
              <a href={site.resume} download={site.resumeFileName} className="btn">
                Download résumé
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
