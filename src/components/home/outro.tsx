"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { navigation, site } from "@/lib/site";
import { useClock } from "@/lib/use-clock";
import { getLenis } from "@/lib/stores";
import TransitionLink from "@/components/ui/transition-link";
import Magnetic from "@/components/ui/magnetic";
import Scramble from "@/components/ui/scramble";
import { useShape } from "@/components/home/use-shape";

export default function Outro() {
  const ref = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const time = useClock();
  // HELLO holds while the stage fills the screen and dissolves as the footer arrives.
  useShape(stageRef, "hello", "top 55%", "bottom bottom");
  useShape(footRef, "dust", "top bottom", "bottom top");

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(ref);
      gsap.from(q(".o-ask .ln > span"), { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: q(".o-ask")[0], start: "top 85%", once: true } });
    },
    { scope: ref },
  );

  const toTop = () => {
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { duration: 2.2 });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer ref={ref} id="contact" className="o-sec">
      <div ref={stageRef} className="o-stage">
        <p className="label mono">{"// 05 contact"}</p>
        <h2 className="o-ask">
          <span className="ln"><span>Got something to build?</span></span>
          <span className="ln"><span className="serif acc">Send me the details.</span></span>
        </h2>
        <div className="o-row">
          <Magnetic strength={0.2}>
            <a className="o-mail" href={`mailto:${site.email}`} data-cursor="Write">
              {site.email}
            </a>
          </Magnetic>
          <Magnetic>
            <TransitionLink href="/contact" label="Contact" className="o-orb" data-cursor="Go">
              Start a<br />project
            </TransitionLink>
          </Magnetic>
        </div>
      </div>
      <div ref={footRef} className="o-foot">
        <div className="o-cols">
          <div>
            <p className="mono dim">Index</p>
            {navigation.map((item) => (
              <TransitionLink key={item.href} href={item.href} label={item.label}>
                <Scramble text={item.label} />
              </TransitionLink>
            ))}
          </div>
          <div>
            <p className="mono dim">Elsewhere</p>
            <a href={site.socials.linkedin} target="_blank" rel="noopener noreferrer"><Scramble text="LinkedIn" /></a>
            <a href={site.socials.github} target="_blank" rel="noopener noreferrer"><Scramble text="GitHub" /></a>
            <a href={site.resume} download={site.resumeFileName}><Scramble text="Résumé" /></a>
          </div>
          <div>
            <p className="mono dim">Direct</p>
            <a href={site.phoneHref}>{site.phone}</a>
            <span>{site.region}</span>
          </div>
          <div>
            <p className="mono dim">Local time</p>
            <span>{time ? `${time} IST` : "\u00a0"}</span>
            <span className="dim">{site.coordinates}</span>
          </div>
        </div>
        <div className="o-legal mono">
          <span>© {new Date().getFullYear()} {site.name}</span>
          <span>Built by me with Next.js, three.js &amp; GSAP</span>
          <button type="button" onClick={toTop}>
            <Scramble text="Back to top ↑" />
          </button>
        </div>
      </div>
    </footer>
  );
}
