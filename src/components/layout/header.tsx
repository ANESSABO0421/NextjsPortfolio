"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Menu from "@/components/layout/menu";
import TransitionLink from "@/components/ui/transition-link";
import { navigation, site } from "@/lib/site";

export default function Header() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);

  // Out of the way while reading down, back as soon as you scroll up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 120);
      setSolid(y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onDark = pathname === "/contact";

  return (
    <header
      className="header"
      data-hidden={hidden}
      data-solid={solid}
      style={{ color: solid ? undefined : onDark ? "var(--white)" : "var(--header, inherit)" }}
    >
      <TransitionLink href="/" label={site.firstName}>
        {site.name}
      </TransitionLink>
      <nav aria-label="Main">
        {navigation.map((item) => (
          <TransitionLink
            key={item.href}
            href={item.href}
            label={item.label}
            aria-current={pathname === item.href ? "page" : undefined}
          >
            {item.label}
          </TransitionLink>
        ))}
      </nav>
      <Menu />
    </header>
  );
}
