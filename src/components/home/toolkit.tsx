"use client";

import { useRef, type CSSProperties } from "react";
import type React from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { elements, type ElementGroup } from "@/lib/skills";
import SplitWords from "@/components/ui/split-words";
import { useShape } from "@/components/home/use-shape";
import { setShape } from "@/lib/particle-bus";

const groups: { id: ElementGroup; title: string }[] = [
  { id: "interface", title: "interface" },
  { id: "server", title: "Server" },
  { id: "data", title: "Data" },
  { id: "tooling", title: "Tooling" },
];

export default function Toolkit() {
  const ref = useRef<HTMLElement>(null);
  useShape(ref, "code");

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(ref);
      gsap.from(q(".big .sw-i"), { yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: ref.current, start: "top 70%", once: true } });
      gsap.from(q(".ed-ln"), { x: -16, autoAlpha: 0, duration: 0.6, ease: "expo.out", stagger: 0.02, scrollTrigger: { trigger: q(".t-ed")[0], start: "top 80%", once: true } });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="skills" className="sec t-sec">
      <div className="t-col">
        <p className="label mono">{"// 04 stack"}</p>
        <h2 className="big">
          <SplitWords text="What I use day to day" />
        </h2>
        <div className="ed t-ed">
          <div className="ed-bar mono">
            <span className="ed-dots" aria-hidden><i /><i /><i /></span>
            <span className="ed-tab">stack.ts</span>
            <span className="ed-path dim">src/lib/</span>
          </div>
          <div className="ed-body mono">
            {(() => {
              let ln = 0;
              const row = (content: React.ReactNode, key: string) => (
                <div key={key} className="ed-ln">
                  <span className="ed-no" aria-hidden>{++ln}</span>
                  <span className="ed-code">{content}</span>
                </div>
              );
              const out: React.ReactNode[] = [];
              out.push(row(<><span className="k">export const</span> <span className="v">stack</span> = {"{"}</>, "open"));
              for (const group of groups) {
                const items = elements.filter((el) => el.group === group.id);
                out.push(row(<>{"  "}<span className="p">{group.id}</span>: [</>, group.id));
                for (const tool of items) {
                  out.push(
                    <div key={tool.symbol} className="ed-ln ed-tool" style={{ "--tc": tool.color } as CSSProperties}>
                      <span className="ed-no" aria-hidden>{++ln}</span>
                      <button
                        type="button"
                        className="ed-code t-tool"
                        style={{ "--tc": tool.color } as CSSProperties}
                        onPointerEnter={() => setShape(`logo:${tool.symbol}`)}
                        onFocus={() => setShape(`logo:${tool.symbol}`)}
                        onClick={() => setShape(`logo:${tool.symbol}`)}
                        onPointerLeave={() => setShape("code")}
                        onBlur={() => setShape("code")}
                      >
                        {"    "}<span className="s">&quot;{tool.name}&quot;</span>,{" "}
                        <span className="c">{"// "}{tool.note.replace(/\.$/, "").toLowerCase()}</span>
                      </button>
                    </div>,
                  );
                }
                out.push(row(<>{"  "}],</>, `${group.id}-end`));
              }
              out.push(row(<>{"}"} <span className="k">as const</span>;</>, "close"));
              return out;
            })()}
          </div>
        </div>
      </div>
    </section>
  );
}
