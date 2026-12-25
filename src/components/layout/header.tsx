"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import TransitionLink from "@/components/ui/transition-link";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { navigation, site } from "@/lib/site";
import { getLenis } from "@/lib/stores";
import css from "./header.module.css";

export default function Header() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [top, setTop] = useState(true);
  const menu = useRef<HTMLDialogElement>(null);

  // Out of the way while reading down, back as soon as you head up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setTop(y < 24);
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 24);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Sticky things further down make room for the bar while it is showing.
  useEffect(() => {
    document.documentElement.style.setProperty("--bar-now", hidden || top ? "0px" : "var(--bar)");
  }, [hidden, top]);

  const open = () => {
    const dialog = menu.current;
    if (!dialog) return;
    dialog.showModal();
    getLenis()?.stop();
    if (prefersReducedMotion()) return;
    gsap.fromTo(dialog.querySelectorAll("li"), { yPercent: 130, rotate: 5 }, { yPercent: 0, rotate: 0, duration: 0.7, ease: "lay", stagger: 0.055 });
  };
  const close = () => {
    menu.current?.close();
    getLenis()?.start();
  };

  return (
    <header className={css.bar} data-hidden={hidden} data-place={top ? "top" : "page"}>
      <TransitionLink href="/" turn="lift" className={css.name} aria-label={`${site.name}, home`}>
        {site.name}
      </TransitionLink>
      <nav aria-label="Main" className={css.nav}>
        {navigation.map((item) => (
          <TransitionLink key={item.href} href={item.href} turn={item.href.startsWith("/#") ? "lift" : "lay"} aria-current={pathname === item.href ? "page" : undefined}>
            {item.label}
          </TransitionLink>
        ))}
      </nav>
      <button type="button" className={css.open} aria-haspopup="dialog" onClick={open}>
        Menu
      </button>
      <dialog ref={menu} className={css.menu} aria-label="Menu" data-lenis-prevent onClose={() => getLenis()?.start()}>
        <div className={css.top}>
          <span>{site.name}</span>
          <button type="button" onClick={close}>
            Close
          </button>
        </div>
        <ul className={css.cards}>
          {navigation.map((item) => (
            <li key={item.href}>
              <TransitionLink href={item.href} turn={item.href.startsWith("/#") ? "lift" : "lay"} className="shout" onClick={close}>
                {item.label}
              </TransitionLink>
            </li>
          ))}
        </ul>
      </dialog>
    </header>
  );
}
