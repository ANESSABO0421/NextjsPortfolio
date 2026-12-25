"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent } from "react";
import { leanBack, push, UPRIGHT } from "@/components/contact/lean";
import LetsTalk from "@/components/contact/lets-talk";
import TransitionLink from "@/components/ui/transition-link";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { openMail, topics } from "@/lib/letter";
import { allProjects } from "@/lib/projects";
import css from "./contact.module.css";

/**
 * The end of the page is the start of a conversation: he speaks first, and the
 * visitor's reply is one sentence with two gaps in it. He answers as it is
 * filled in, so the bubble is also where the form says what happens next.
 */
export default function Contact() {
  const root = useRef<HTMLElement>(null);
  const bubble = useRef<HTMLParagraphElement>(null);
  const [name, setName] = useState("");
  const [topic, setTopic] = useState(0);
  const [opened, setOpened] = useState(false);
  const [bumped, setBumped] = useState(0);

  const who = name.trim();
  const sent = "Your mail app should be open now. Press send there and it’s with me.";
  const line = bumped
    ? "Hey, I’m leaning on that!"
    : opened
      ? sent
      : who
        ? `Hi ${who}! Your mail app will open with this already written.`
        : "What are you building? I read every message myself.";
  const mood = bumped ? "bumped" : opened ? "opened" : who ? "named" : "asking";

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const phrase = root.current!.querySelector<HTMLElement>("[data-phrase]")!;
      gsap.fromTo("[data-bands]", { "--fold": 1 }, { "--fold": 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "top top", scrub: true } });

      // The letters come up with the scroll, as a perfectly ordinary "Let's talk".
      gsap.from("[data-rise]", { yPercent: 125, ease: "power2.out", stagger: 0.07, scrollTrigger: { trigger: phrase, start: "top 78%", end: "top 24%", scrub: true } });

      const find = gsap.utils.selector(root);
      if (document.documentElement.dataset.walks) {
        // He is walking in from the contact page: just let him land.
        gsap.set("[data-him]", { rotation: UPRIGHT });
        leanBack(gsap.timeline({ delay: 0.75 }), find, 0);
        return;
      }
      // Then the l drops out, he comes up in its place, and falls back against the k.
      gsap.set(phrase, { "--open": 0 });
      gsap.set("[data-plain]", { autoAlpha: 1 });
      gsap.set("[data-him]", { yPercent: 106, rotation: UPRIGHT });
      gsap.set("[data-says]", { scale: 0 });
      const rest = 0.71 / Number(getComputedStyle(phrase).getPropertyValue("--wall"));
      if (rest < 1) gsap.set("[data-stem]", { scaleY: rest });
      const swap = gsap
        .timeline({ delay: 0.25, scrollTrigger: { trigger: phrase, start: "top 22%", once: true } })
        .to("[data-l]", { yPercent: 130, duration: 0.34, ease: "power3.in" })
        .to(phrase, { "--open": 1, duration: 0.8, ease: "lay" }, 0.26)
        .to("[data-stem]", { scaleY: 1, duration: 0.8, ease: "lay" }, 0.26)
        .to("[data-him]", { yPercent: 0, duration: 0.9, ease: "lay" }, 0.26);
      leanBack(swap, find, 0.86).to("[data-says]", { scale: 1, duration: 0.6, ease: "back.out(1.8)" }, 1.3);
    },
    { scope: root },
  );

  // A new line gets a small nod.
  const said = useRef(mood);
  useEffect(() => {
    if (said.current === mood) return;
    said.current = mood;
    if (!prefersReducedMotion() && bubble.current) gsap.fromTo(bubble.current, { scale: 0.9 }, { scale: 1, duration: 0.45, ease: "back.out(2.4)", overwrite: true });
  }, [mood]);

  // Push the thing he is leaning on and he notices.
  useEffect(() => {
    if (!bumped) return;
    const timer = window.setTimeout(() => setBumped(0), 2400);
    return () => window.clearTimeout(timer);
  }, [bumped]);
  const bump = (event: MouseEvent) => {
    if (!(event.target as HTMLElement).closest("[data-k]")) return;
    setBumped((n) => n + 1);
    if (!prefersReducedMotion()) push(gsap.utils.selector(root));
  };

  const edit = (change: () => void) => {
    change();
    setOpened(false);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const { label, need } = topics[topic];
    openMail(who ? `${label}, from ${who}` : label, `Hi Anees,\n\n${who ? `I’m ${who} and I need` : "I need"} ${need}.\n\n`);
    setOpened(true);
  };

  return (
    <section ref={root} className={css.contact} aria-labelledby="lets-talk">
      <div className={css.bands} data-bands aria-hidden>
        {allProjects.map((project) => (
          <i key={project.id} style={{ background: project.stock }} />
        ))}
      </div>
      <div className={css.poster} onClick={bump}>
        <LetsTalk id="lets-talk" />
        <p ref={bubble} className={css.says} data-says>
          {line}
        </p>
        <p role="status" className="sr-only">
          {opened && sent}
        </p>
      </div>
      <form className={css.reply} onSubmit={submit} autoComplete="on">
        <p>
          <label>
            Hi Anees, I’m{" "}
            <input name="name" autoComplete="given-name" aria-label="Your name" placeholder="your name" maxLength={40} value={name} style={{ "--n": name.length } as CSSProperties} onChange={(event) => edit(() => setName(event.target.value))} />
          </label>{" "}
          <label>
            and I need{" "}
            <select name="need" aria-label="What you need" value={topic} onChange={(event) => edit(() => setTopic(Number(event.target.value)))}>
              {topics.map(({ need }, i) => (
                <option key={need} value={i}>
                  {need}
                </option>
              ))}
            </select>
          </label>
        </p>
        <button type="submit" className="button">
          Open in my mail app
        </button>
      </form>
      <p className={css.note}>
        Nothing is sent until you press send in your own mail.{" "}
        <TransitionLink href="/contact" className="link">
          Write a longer message
        </TransitionLink>
      </p>
    </section>
  );
}
