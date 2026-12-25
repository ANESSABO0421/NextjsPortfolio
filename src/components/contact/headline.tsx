"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { leanBack, push, UPRIGHT } from "./lean";
import LetsTalk from "./lets-talk";

/** The phrase on top of the contact page. He leans back once the page has settled. */
export default function Headline({ className }: { className: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.set("[data-him]", { rotation: UPRIGHT });
      leanBack(gsap.timeline({ delay: 0.75 }), gsap.utils.selector(root), 0);
    },
    { scope: root },
  );
  return (
    <div
      ref={root}
      className={className}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("[data-k]") && !prefersReducedMotion()) push(gsap.utils.selector(root));
      }}
    >
      <LetsTalk as="h1" line />
    </div>
  );
}
