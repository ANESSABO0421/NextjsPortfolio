"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Menu from "@/components/layout/menu";
import TransitionLink from "@/components/ui/transition-link";
import Magnetic from "@/components/ui/magnetic";
import Scramble from "@/components/ui/scramble";
import { navigation, site } from "@/lib/site";

export default function Header() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);

  // Out of the way while reading down, back as soon as you scroll up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 160);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="header hd" data-hidden={hidden}>
      <TransitionLink href="/" label={site.firstName} className="hd-logo" aria-label={`${site.name}, home`}>
        <b>anees</b>
        <em>@kerala:~$</em>
        <span className="hd-caret" aria-hidden />
      </TransitionLink>
      <nav aria-label="Main" className="hd-nav">
        {navigation
          .filter((item) => item.href !== "/contact")
          .map((item) => (
            <TransitionLink key={item.href} href={item.href} label={item.label}>
              <Scramble text={item.label.toLowerCase()} />
            </TransitionLink>
          ))}
      </nav>
      <Magnetic>
        <TransitionLink
          href="/contact"
          label="Contact"
          className="hd-talk"
          aria-current={pathname === "/contact" ? "page" : undefined}
        >
          <Scramble text="contact" />
        </TransitionLink>
      </Magnetic>
      <Menu />
    </header>
  );
}
