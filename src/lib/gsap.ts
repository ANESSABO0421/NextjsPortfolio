import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

// Every client module imports GSAP through here, so plugins are registered
// exactly once no matter which component happens to load first.
if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger, CustomEase);
  // The same three curves everywhere: settle, turn, and land hard.
  CustomEase.create("lay", "0.16,1,0.3,1");
  CustomEase.create("turn", "0.7,0,0.2,1");
  CustomEase.create("stamp", "0.7,0,0.95,0.6");
  // Mobile URL bars resize the viewport while scrolling; re-measuring every
  // trigger on each of those resizes causes visible jumps.
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger, useGSAP };

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Phones and tablets: scrolling there is left entirely to the system. */
export function isTouchDevice() {
  return typeof window !== "undefined" && window.matchMedia("(hover: none) and (pointer: coarse)").matches;
}

export function hasFinePointer() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}
