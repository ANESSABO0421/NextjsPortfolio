"use client";

import { useRef } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { education, roles } from "@/lib/experience";
import Ribbon, { route, stripeWidth } from "@/components/ui/ribbon";

const stops = [
  {
    id: "education",
    place: education.campus,
    ml: "രാമപുരം",
    title: education.degree,
    at: education.school,
    when: "2022 to 2025",
    points: [`Where it started. A computer science degree from ${education.university}.`],
  },
  ...roles.map((role) => ({
    id: role.id,
    place: role.station,
    ml: role.stationMl,
    title: role.title,
    at: role.company,
    when: role.current ? `Since ${role.start}` : `${role.start} to ${role.end}`,
    points: role.points,
  })),
];

/** Straight down through every stop, jogging sideways wherever one is offset. */
const build = (_w: number, h: number, host: HTMLElement) => {
  const s = stripeWidth();
  const box = host.getBoundingClientRect();
  const dots = Array.from(host.querySelectorAll<HTMLElement>(".dot")).map((dot) => {
    const r = dot.getBoundingClientRect();
    return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2] as const;
  });
  // The line starts at the first stop.
  const points: (readonly [number, number])[] = [[dots[0][0], dots[0][1] - s * 0.6]];
  for (let i = 1; i < dots.length; i++) {
    if (Math.abs(dots[i][0] - dots[i - 1][0]) < 2) continue;
    const y = dots[i][1] - s * 1.35;
    points.push([dots[i - 1][0], y], [dots[i][0], y]);
  }
  const last = dots[dots.length - 1];
  // Runs on past the last stop; the section clips it.
  points.push([last[0], h + 240]);
  return route(points, s * 0.75);
};

export default function Experience() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      ref.current?.querySelectorAll<HTMLElement>(".stop").forEach((stop) => {
        ScrollTrigger.create({
          trigger: stop,
          start: "top 62%",
          onEnter: () => (stop.dataset.on = "true"),
          onLeaveBack: () => (stop.dataset.on = "false"),
        });
      });
    },
    { scope: ref }
  );

  return (
    <section id="experience" ref={ref} aria-labelledby="route-title" className="route">
      <div className="wrap">
        <h2 id="route-title" className="display headline max-w-[12ch]">
          One road, five stops.
        </h2>
        <p className="lead mt-6 max-w-[34ch]">From a classroom in Ramapuram to an academy group in Kozhikode.</p>
      </div>
      <ol data-ribbon-host className="stops">
        <li aria-hidden className="contents">
          <Ribbon build={build} livery="sky" draw="follow" />
        </li>
        {stops.map((stop, i) => (
          <li key={stop.id} className={`stop ${i % 2 ? "shift" : ""}`}>
            <span aria-hidden className="dot" />
            <h3 className="place display">{stop.place}</h3>
            {stop.ml && (
              <p lang="ml" className="ml">
                {stop.ml}
              </p>
            )}
            <div className="detail">
              <div>
                <p className="text-[1.25em] font-bold leading-tight">{stop.title}</p>
                <p className="mt-1">{stop.at}</p>
                <p className="mt-1 text-[color:var(--sky)]">{stop.when}</p>
              </div>
              <ul>
                {stop.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
