"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import { loopOf, posterOf } from "@/lib/projects";

/** Where each loop had got to, so it carries on when the page turns. */
const clock = new Map<string, number>();

interface FilmProps {
  id: string;
  name: string;
  /** Playing, as opposed to waiting its turn. */
  active: boolean;
  /** Close enough to be worth downloading. */
  near?: boolean;
  sizes: string;
  preload?: boolean;
}

/**
 * A project's silent loop over its poster. Nothing is fetched until it is
 * near; visitors who prefer less motion, or save data, keep the poster.
 */
export default function Film({ id, name, active, near = true, sizes, preload }: FilmProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [allowed, setAllowed] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    const frame = requestAnimationFrame(() => setAllowed(!prefersReducedMotion() && !connection?.saveData));
    return () => cancelAnimationFrame(frame);
  }, []);

  const mounted = allowed && near;
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active) void v.play().catch(() => undefined);
    else v.pause();
  }, [active, mounted]);

  return (
    <>
      <Image src={posterOf(id)} alt={`${name}, a frame from its film`} fill sizes={sizes} preload={preload} style={{ objectFit: "cover" }} />
      {mounted && (
        <video
          ref={video}
          src={loopOf(id)}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
          onLoadedMetadata={(event) => (event.currentTarget.currentTime = clock.get(id) ?? 0)}
          onTimeUpdate={(event) => clock.set(id, event.currentTarget.currentTime)}
          onPlaying={() => setRunning(true)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: running ? 1 : 0 }}
        />
      )}
    </>
  );
}
