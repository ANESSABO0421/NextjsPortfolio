"use client";

import { useEffect, useRef, useState } from "react";
import { onShape, getShape } from "@/lib/particle-bus";

const labels: Record<string, string> = {
  name: "~/",
  galaxy: "~/about",
  git: "~/experience",
  code: "~/stack",
  hello: "~/contact",
};

/** A small fixed readout: which chapter you're in and how far down the page. */
export default function Hud() {
  const [shape, setShapeLabel] = useState(getShape());
  const pctRef = useRef<HTMLSpanElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => onShape(setShapeLabel), []);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      if (pctRef.current) pctRef.current.textContent = String(Math.round(p * 100)).padStart(3, "0");
      if (rootRef.current) rootRef.current.dataset.on = String(window.scrollY > window.innerHeight * 0.6 && p < 0.96);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const label = shape.startsWith("project:") ? "02 — Work" : (labels[shape] ?? "");

  return (
    <div ref={rootRef} className="hud mono" aria-hidden data-on="false">
      <span>{label}</span>
      <span>
        <span ref={pctRef}>000</span>%
      </span>
    </div>
  );
}
