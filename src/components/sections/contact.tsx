"use client";

import { site } from "@/lib/site";
import CopyEmail from "@/components/ui/copy-email";
import Ribbon, { gutterWidth, route, stripeWidth } from "@/components/ui/ribbon";
import TransitionLink from "@/components/ui/transition-link";

const build = (w: number, h: number) => {
  const s = stripeWidth();
  const x = w - gutterWidth() - s / 2;
  const y = h - s * 1.9;
  return route([[x, -1], [x, y], [-s, y]], s * 1.15);
};

export default function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="end">
      <div className="relative pb-[clamp(11rem,22vw,22rem)]">
        <Ribbon build={build} start="top 80%" end="bottom bottom" />
        <div className="wrap inner !pr-[calc(var(--gutter)+var(--stripe)+1.5rem)]">
          <h2 id="contact-title" className="display headline max-w-[11ch]">
            Still doing it on paper?
          </h2>
          <p className="lead mt-7 max-w-[34ch]">
            Tell me what your office does by hand. I’ll tell you what it would take to build.
          </p>
          <p className="mt-9">
            <TransitionLink href="/contact" label="Contact" className="btn">
              Write to me
            </TransitionLink>
          </p>
          <p className="mail mt-[clamp(3rem,6vw,6rem)]">
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </p>
          <div className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            <CopyEmail />
            <a className="link" href={site.phoneHref}>{site.phone}</a>
            <a className="link" href={site.socials.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a className="link" href={site.socials.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
        </div>
      </div>
      <footer className="wrap">
        <p lang="ml" className="ml text-[clamp(2rem,4vw,4rem)] !leading-none">
          നന്ദി
        </p>
        <p>Thanks for riding along. © 2026 {site.name}</p>
      </footer>
    </section>
  );
}
