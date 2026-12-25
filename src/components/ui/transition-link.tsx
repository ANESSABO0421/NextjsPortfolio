"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { usePageTransition, type Turn } from "@/components/providers/transition-provider";

type TransitionLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  turn?: Turn;
  /** Finds the element that carries over to the next page, if there is one. */
  film?: () => HTMLElement | null | undefined;
};

/**
 * A Next <Link>, so it still prefetches, whose plain left-clicks turn the
 * page. Modified clicks and new-tab targets are left to the browser.
 */
export default function TransitionLink({ href, turn, film, onClick, target, ...rest }: TransitionLinkProps) {
  const { navigate } = usePageTransition();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (target && target !== "_self") return;
    event.preventDefault();
    navigate(href, { turn, film: film?.() });
  };

  return <Link href={href} target={target} onClick={handleClick} {...rest} />;
}
