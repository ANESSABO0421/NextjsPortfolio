"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import TransitionLink from "@/components/ui/transition-link";
import { navigation, site } from "@/lib/site";

export default function Header() {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDialogElement>(null);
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

  const close = () => menuRef.current?.close();
  const onDark = pathname === "/contact";

  return (
    <>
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
        <button type="button" className="menu-btn" onClick={() => menuRef.current?.showModal()}>
          Menu
        </button>
      </header>

      <dialog ref={menuRef} className="menu" aria-label="Menu" data-lenis-prevent>
        <div className="flex h-[4.25rem] shrink-0 items-center justify-end text-lg font-bold">
          <button type="button" className="py-3" onClick={close}>
            Close
          </button>
        </div>
        <ul>
          {navigation.map((item) => (
            <li key={item.href}>
              <TransitionLink href={item.href} label={item.label} className="display" onClick={close}>
                {item.label}
              </TransitionLink>
            </li>
          ))}
        </ul>
        <a href={`mailto:${site.email}`} className="link mt-10">
          {site.email}
        </a>
      </dialog>
    </>
  );
}
