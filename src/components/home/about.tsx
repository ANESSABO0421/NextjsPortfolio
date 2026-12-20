"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { site } from "@/lib/site";
import { allProjects } from "@/lib/projects";
import { roles } from "@/lib/experience";
import { useShape } from "@/components/home/use-shape";

// *Starred* words are set in the italic serif.
const statement =
  "Hey, I'm Anees. Full-stack dev from Kerala. Most of what I build replaces spreadsheets, paper forms and WhatsApp groups: admissions, payroll, attendance, leave. I write the *schema,* the API and the UI, and I stick around when it breaks in *production.*";

const stats = [
  { value: allProjects.length, suffix: "", label: "projects shipped" },
  { value: roles.length, suffix: "", label: "roles at companies & studios" },
  { value: 6000, suffix: "+", label: "refactor lines of legacy React" },
  { value: 6, suffix: "", label: "dashboards role-based, in prod" },
];

function words() {
  let italic = false;
  return statement.split(" ").map((raw, i) => {
    if (raw.startsWith("*")) italic = true;
    const node = (
      <span key={i} className={`aw${italic ? " serif" : ""}`}>
        {raw.replace(/\*/g, "")}{" "}
      </span>
    );
    if (raw.replace(/[.,:]$/, "").endsWith("*")) italic = false;
    return node;
  });
}

export default function About() {
  const ref = useRef<HTMLElement>(null);
  useShape(ref, "galaxy");

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(ref);
      gsap.fromTo(
        q(".aw"),
        { opacity: 0.12 },
        { opacity: 1, stagger: 0.08, ease: "none", scrollTrigger: { trigger: q(".a-say")[0], start: "top 75%", end: "bottom 45%", scrub: true } },
      );
      q(".a-stat strong").forEach((el) => {
        const node = el as HTMLElement;
        const target = Number(node.dataset.value);
        const tally = { v: 0 };
        gsap.to(tally, {
          v: target,
          duration: 2,
          ease: "power3.out",
          onUpdate: () => {
            node.textContent = Math.round(tally.v).toLocaleString("en-US");
          },
          scrollTrigger: { trigger: node, start: "top 88%", once: true },
        });
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="about" className="sec a-sec">
      <p className="label mono">{"// 01 about"}</p>
      <p className="a-cmd mono"><b>$</b> cat about.md</p>
      <p className="a-say">{words()}</p>
      <div className="ed a-term">
        <div className="ed-bar mono">
          <span className="ed-dots" aria-hidden><i /><i /><i /></span>
          <span className="ed-tab">zsh</span>
          <span className="ed-path dim">~/anees</span>
        </div>
        <div className="a-fetch mono">
          <p className="a-prompt"><b>$</b> neofetch --short</p>
          <div className="a-fetch-grid">
            <pre className="a-logo" aria-hidden>{`   ___
  /   \\
 | </> |
  \\___/
   | |
  /___\\`}</pre>
            <dl className="a-stats">
              <div className="a-row"><dt>user</dt><dd>anees@kerala</dd></div>
              <div className="a-row"><dt>role</dt><dd>full-stack · MERN</dd></div>
              {stats.map((stat) => (
                <div key={stat.label} className="a-row a-stat">
                  <dt>{stat.label.split(" ")[0]}</dt>
                  <dd>
                    <strong data-value={stat.value}>{stat.value.toLocaleString("en-US")}</strong>
                    {stat.suffix && <span className="acc">{stat.suffix}</span>}{" "}
                    <span className="dim">{stat.label.split(" ").slice(1).join(" ")}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="a-prompt"><b>$</b> ls ~/links</p>
          <div className="a-links">
            <a href={site.resume} download={site.resumeFileName} data-cursor="Get">resume.pdf</a>
            <a href={site.socials.linkedin} target="_blank" rel="noopener noreferrer">linkedin↗</a>
            <a href={site.socials.github} target="_blank" rel="noopener noreferrer">github↗</a>
            <span className="pl-caret" aria-hidden>▍</span>
          </div>
        </div>
      </div>
    </section>
  );
}
