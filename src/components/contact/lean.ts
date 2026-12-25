import { gsap } from "@/lib/gsap";

type Find = (selector: string) => Element[];

/** Standing a little too straight, the moment before he leans back. */
export const UPRIGHT = -7;

/** He falls back against the k, and the k takes the weight. */
export function leanBack(timeline: gsap.core.Timeline, find: Find, at: number) {
  const [him, k] = [find("[data-him]"), find("[data-k]")];
  return timeline
    .to(him, { rotation: 0.8, duration: 0.3, ease: "power2.in" }, at)
    .to(k, { rotation: 4.5, duration: 0.12, ease: "power2.out" }, at + 0.27)
    .to(him, { rotation: 0, duration: 0.8, ease: "elastic.out(1, 0.5)" }, at + 0.32)
    .to(k, { rotation: 0, duration: 1.2, ease: "elastic.out(1, 0.36)" }, at + 0.39);
}

/** Somebody pushed the k. */
export function push(find: Find) {
  const [him, k] = [find("[data-him]"), find("[data-k]")];
  gsap
    .timeline({ defaults: { overwrite: "auto" } })
    .to(k, { rotation: 9, duration: 0.16, ease: "power2.out" }, 0)
    .to(him, { rotation: 6, duration: 0.22, ease: "power2.in" }, 0.04)
    .to(k, { rotation: 0, duration: 1.3, ease: "elastic.out(1, 0.34)" }, 0.24)
    .to(him, { rotation: 0, duration: 1.1, ease: "elastic.out(1, 0.42)" }, 0.28);
}
