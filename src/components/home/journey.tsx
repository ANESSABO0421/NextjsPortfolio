"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { roles, education } from "@/lib/experience";
import SplitWords from "@/components/ui/split-words";
import { useShape } from "@/components/home/use-shape";

// Newest first: the current seats lead.
const ordered = [...roles].reverse();
/** A stable, made-up short hash so each role reads like a `git log` entry. */
const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
};

export default function Journey() {
  const ref = useRef<HTMLElement>(null);
  useShape(ref, "git");

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(ref);
      gsap.from(q(".big .sw-i"), { yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: ref.current, start: "top 70%", once: true } });
      q(".j-row").forEach((row) => {
        gsap.from(row, { y: 60, autoAlpha: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: row, start: "top 90%", once: true } });
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="experience" className="sec j-sec">
      <p className="label mono">{"// 03 experience"}</p>
      <h2 className="big">
        <SplitWords text="Where I've worked" />
      </h2>
      <p className="j-cmd mono">
        <b>$</b>{" "}git log --author=&quot;anees&quot;
      </p>
      <ol className="j-list mono">
        {ordered.map((role, i) => (
          <li key={role.id} className="j-row">
            <span className="j-dot" aria-hidden />
            <p className="j-commit">
              <span className="j-k">commit</span> <span className="j-hash">{hash(role.id + role.start)}</span>
              {i === 0 && <span className="j-ref"> (HEAD -&gt; main)</span>}
              {role.current && i !== 0 && <span className="j-ref"> (origin/{role.short.toLowerCase().replace(/\s+/g, "-")})</span>}
            </p>
            <p className="j-meta">
              <span className="j-k">Author:</span> Anees &lt;{role.title.toLowerCase()}&gt;
            </p>
            <p className="j-meta">
              <span className="j-k">Date:</span>{"   "}
              {role.start} → {role.current ? <span className="live">now</span> : role.end} · {role.location}
            </p>
            <h3 className="j-co">{role.company}</h3>
            <ul className="j-brief">
              {role.brief.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </li>
        ))}
        <li className="j-row j-root">
          <span className="j-dot" aria-hidden />
          <p className="j-commit">
            <span className="j-k">commit</span> <span className="j-hash">0000001</span>
            <span className="j-ref"> (tag: education)</span>
          </p>
          <p className="j-meta">
            <span className="j-k">Date:</span>{"   "}{education.period}
          </p>
          <p className="j-init">
            Initial commit: {education.degree}, {education.school}, {education.campus} · {education.university}
          </p>
        </li>
      </ol>
    </section>
  );
}
