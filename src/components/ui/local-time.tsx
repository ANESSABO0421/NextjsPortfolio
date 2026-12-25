"use client";

import { useClock } from "@/lib/use-clock";

/** ", where it is 14:05", once the clock is known. */
export default function LocalTime() {
  const time = useClock();
  return time ? <>, where it is {time}</> : null;
}
