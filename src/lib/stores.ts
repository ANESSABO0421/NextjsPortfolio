import type Lenis from "lenis";

// The one Lenis instance, readable from event handlers without React state.
let lenis: Lenis | null = null;

export const setLenis = (instance: Lenis | null) => {
  lenis = instance;
};
export const getLenis = () => lenis;
