"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { education, monthIndex, monthName, roles } from "@/lib/experience";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { site } from "@/lib/site";
import { useToday } from "@/lib/use-today";
import css from "./experience.module.css";

const FIRST = monthIndex(roles[0].from);
/** Used until the visitor's own date is known. */
const LAST_EDIT = monthIndex([2026, 12]);
const tints = ["var(--sky)", "var(--mint)", "var(--canary)", "var(--pink)"];

/** Where he has worked, drawn to scale: one bar per job, along one timeline. */
export default function Experience() {
  const root = useRef<HTMLElement>(null);
  const today = useToday();
  const [open, setOpen] = useState(roles.length - 1);
  const now = useMemo(() => {
    if (!today) return LAST_EDIT;
    const date = new Date(today);
    return Math.max(LAST_EDIT, monthIndex([date.getFullYear(), date.getMonth() + 1]));
  }, [today]);
  const span = now - FIRST + 1;
  const share = (month: number) => (month - FIRST) / span;
  const years = Array.from({ length: span }, (_, i) => FIRST + i).filter((month, i) => i === 0 || month % 12 === 0);

  // Time passes: each bar grows from its first month to its last, in order.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const timeline = gsap.timeline({ scrollTrigger: { trigger: "[data-chart]", start: "top 74%", once: true } });
      gsap.utils.toArray<HTMLElement>("[data-bar]").forEach((bar) => {
        const from = Number(bar.dataset.from);
        const to = Number(bar.dataset.to);
        timeline.fromTo(bar, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: (to - from) * 2.2, ease: "power1.inOut", clearProps: "clipPath" }, from * 1.7);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className={css.section} aria-labelledby="experience">
      <h2 id="experience" className="shout head">
        Where I’ve worked.
      </h2>
      <div className={css.chart} data-chart>
        <div className={css.scale} aria-hidden>
          <span />
          <div className={css.years}>
            {years.map((month) => (
              <span key={month} style={{ "--at": share(month) } as CSSProperties}>
                {Math.floor(month / 12)}
              </span>
            ))}
          </div>
        </div>
        {roles.map((role, r) => {
          const from = share(monthIndex(role.from));
          const to = role.to ? share(monthIndex(role.to) + 1) : 1;
          const dates = `${monthName(role.from)} to ${role.to ? monthName(role.to) : "now"}`;
          const isOpen = open === r;
          return (
            <div key={role.id} className={css.entry}>
              <h3>
                <button type="button" className={css.row} aria-expanded={isOpen} aria-controls={`role-${role.id}`} onClick={() => setOpen(isOpen ? -1 : r)}>
                  <span className={css.who}>
                    <strong>{role.company}</strong>
                    {role.title}
                  </span>
                  <span className={css.track}>
                    <span className={css.bar} data-bar data-from={from} data-to={to} data-now={!role.to} style={{ "--from": from, "--to": to, "--tint": tints[r % tints.length] } as CSSProperties}>
                      <span>{dates}</span>
                    </span>
                  </span>
                </button>
              </h3>
              <div id={`role-${role.id}`} className={css.more} data-open={isOpen}>
                <div>
                  <div className={css.detail}>
                    <ul>
                      {role.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                    <p className="small">
                      {role.location}
                      <br />
                      {role.stack.join(", ")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <dl className={css.foot}>
          <div>
            <dt>Education</dt>
            <dd>
              {education.degree}, {education.school}. {education.university}, {education.period}.
            </dd>
          </div>
          <div>
            <dt>Languages</dt>
            <dd>{site.languages.map((language) => `${language.name} (${language.level.toLowerCase()})`).join(", ")}</dd>
          </div>
          <div>
            <dt>Résumé</dt>
            <dd>
              <a className="link" href={site.resume} download={site.resumeFileName}>
                Download the PDF
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
