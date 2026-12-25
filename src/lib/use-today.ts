"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** Today as a string, or "" while rendering on the server, where "today" is somebody else's. */
export function useToday() {
  return useSyncExternalStore(
    never,
    () => new Date().toDateString(),
    () => "",
  );
}
