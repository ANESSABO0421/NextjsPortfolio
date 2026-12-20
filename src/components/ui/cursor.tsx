"use client";

import { useEffect, useRef } from "react";
import { gsap, hasFinePointer } from "@/lib/gsap";

/**
 * A ring that trails the pointer and a dot that sticks to it, both in
 * difference blend so they read on any background. Over links the ring
 * opens; over anything with data-cursor="…" it fills and shows the word.
 */
export default function Cursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot || !hasFinePointer()) return;
    document.documentElement.classList.add("has-cursor");
    const rx = gsap.quickTo(ring, "x", { duration: 0.55, ease: "power3.out" });
    const ry = gsap.quickTo(ring, "y", { duration: 0.55, ease: "power3.out" });
    const dx = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power3.out" });
    const dy = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power3.out" });
    const label = ring.querySelector("span")!;

    const move = (e: PointerEvent) => {
      rx(e.clientX);
      ry(e.clientY);
      dx(e.clientX);
      dy(e.clientY);
      ring.dataset.visible = "true";
    };
    const over = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>("a, button, label, summary, input, textarea, [data-cursor]");
      const word = target?.dataset.cursor ?? "";
      ring.dataset.state = word ? "label" : target ? "hover" : "";
      if (word) label.textContent = word;
    };
    const down = () => (ring.dataset.down = "true");
    const up = () => delete ring.dataset.down;
    const out = () => (ring.dataset.visible = "false");
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerleave", out);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", out);
    };
  }, []);

  return (
    <>
      <div ref={ringRef} aria-hidden className="cur-ring" data-visible="false">
        <span />
      </div>
      <div ref={dotRef} aria-hidden className="cur-dot" />
    </>
  );
}
