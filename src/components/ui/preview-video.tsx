"use client";

import { useEffect, useRef, useState } from "react";
import { isTouchDevice } from "@/lib/gsap";

interface PreviewVideoProps {
  src: string;
  /** A real frame from the recording — shown until (or instead of) playback. */
  poster?: string;
  /** Described for screen readers — these previews are decorative. */
  label: string;
  className?: string;
  /**
   * Set false to hold a clip that is on screen but not the chosen one.
   */
  active?: boolean;
}

function shouldStayStill() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData === true
  );
}

/**
 * Project screen-recording player. It plays only while it is on screen (and
 * active, when that is controlled), and downloads nothing before then. A copy
 * hidden by CSS never intersects, so it never loads. Reduced-motion and
 * Save-Data users get the poster frame.
 */
export default function PreviewVideo({ src, poster, label, className = "", active = true }: PreviewVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [inView, setInView] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const playing = inView && active;

  // Browsers fetch every poster up front, even for hidden players, so it is
  // only attached once the player is displayed and close to the screen.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "900px 0px" }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || shouldStayStill()) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && active) setLoaded(true);
      },
      // Phones play one at a time: only the clip crossing the middle of the screen.
      { rootMargin: isTouchDevice() ? "-45% 0px -45% 0px" : "120px 0px" }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [active]);

  // `loaded` is a dependency because src only exists after that re-render.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (playing && loaded) void video.play().catch(() => {});
    else video.pause();
  }, [playing, loaded]);

  return (
    <video
      ref={videoRef}
      src={loaded ? src : undefined}
      poster={near && poster ? `/_next/image?url=${encodeURIComponent(poster)}&w=1080&q=75` : undefined}
      aria-label={label}
      muted
      loop
      playsInline
      disablePictureInPicture
      preload={loaded ? "metadata" : "none"}
      className={className}
    />
  );
}
