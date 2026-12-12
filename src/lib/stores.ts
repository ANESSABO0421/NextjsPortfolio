import type Lenis from "lenis";

// The one Lenis instance, readable from event handlers without React state.
let lenis: Lenis | null = null;

export const setLenis = (instance: Lenis | null) => {
  lenis = instance;
};
export const getLenis = () => lenis;

// Entrance animations wait for the preloader. Pages without one are done at once.
let introDone = false;
const waiting = new Set<() => void>();

export function markIntroDone() {
  introDone = true;
  waiting.forEach((callback) => callback());
  waiting.clear();
}

/** Runs `callback` when the preloader leaves, or now if it already has. */
export function whenIntroDone(callback: () => void) {
  if (introDone) {
    callback();
    return () => {};
  }
  waiting.add(callback);
  return () => {
    waiting.delete(callback);
  };
}
