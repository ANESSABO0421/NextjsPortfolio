"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import { getLenis } from "@/lib/stores";

/** "lay" puts the new page on top of the pile; "lift" takes the top one away. */
export type Turn = "lay" | "lift";

export interface NavigateOptions {
  turn?: Turn;
  /** Element on this page that becomes the next page's film. */
  film?: HTMLElement | null;
}

const TransitionContext = createContext<{ navigate: (href: string, options?: NavigateOptions) => void } | null>(null);

export function usePageTransition() {
  const context = useContext(TransitionContext);
  if (!context) throw new Error("usePageTransition must be used within <TransitionProvider>");
  return context;
}

/** Scrolls to a section on the current page: to its top edge, not to the heading that carries the id. */
export function scrollToHash(hash: string, immediate = false) {
  const named = hash.length > 1 ? document.querySelector<HTMLElement>(hash) : null;
  if (!named) return false;
  const target = named.closest("section") ?? named;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(target, immediate ? { immediate: true, force: true } : { duration: 1.4, force: true });
  else target.scrollIntoView({ behavior: immediate || prefersReducedMotion() ? "auto" : "smooth" });
  return true;
}

function jumpTo(y: number) {
  window.scrollTo(0, y);
  getLenis()?.scrollTo(y, { immediate: true, force: true });
}

const inView = (element: HTMLElement) => {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight && box.width > 0;
};
const projectOf = (path: string) => /^\/work\/([^/]+)/.exec(path)?.[1];

/**
 * Route changes, drawn as sheets of paper with the View Transitions API.
 * Links go through `navigate`; the back and forward buttons are caught here so
 * they turn pages too, and land where the visitor left off. Browsers without
 * the API, and visitors who prefer less motion, get a plain page change.
 */
export default function TransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const current = useRef(pathname);
  const pending = useRef<{ path: string; done: () => void } | null>(null);
  const busy = useRef(false);
  /** Where each page was left, and whether he was on screen there. */
  const memory = useRef(new Map<string, { y: number; him: boolean }>());

  // The provider's layout effect runs after the new page's own, so by now its
  // scroll animations exist and can be measured.
  useLayoutEffect(() => {
    current.current = pathname;
    if (pending.current?.path !== pathname) return;
    pending.current.done();
    pending.current = null;
  }, [pathname]);

  const turnPage = useCallback((url: URL, change: () => void, options: NavigateOptions & { restore?: boolean; plain?: boolean }) => {
    if (busy.current) return;
    busy.current = true;
    const root = document.documentElement;
    const from = current.current;
    const { turn = "lay" } = options;
    // He walks from one "Let's talk" to the other, if he is in sight at both ends.
    const him = document.querySelector<HTMLElement>("[data-carry]");
    const seen = !!him && inView(him);
    memory.current.set(from, { y: window.scrollY, him: seen });
    const walks = seen && (options.restore ? memory.current.get(url.pathname)?.him : url.pathname === "/contact");
    getLenis()?.stop();

    // One film may carry over: the one that was clicked, or the one on top of a
    // project page. Two elements must never share the name, so it is given out
    // here and taken back afterwards.
    const leaving = options.film ?? document.querySelector<HTMLElement>("[data-hero-film]");
    const carries = !!leaving && inView(leaving);
    let arriving: HTMLElement | null = null;
    let meeting: HTMLElement | null = null;
    const update = async () => {
      if (leaving) leaving.style.viewTransitionName = "";
      if (him) him.style.viewTransitionName = "";
      await new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 3600);
        pending.current = {
          path: url.pathname,
          done: () => {
            window.clearTimeout(timeout);
            resolve();
          },
        };
        change();
      });
      getLenis()?.resize();
      ScrollTrigger.clearScrollMemory();
      jumpTo(options.restore ? (memory.current.get(url.pathname)?.y ?? 0) : 0);
      ScrollTrigger.refresh();
      if (!options.restore && url.hash) scrollToHash(url.hash, true);
      ScrollTrigger.update();
      if (walks) {
        meeting = document.querySelector<HTMLElement>("[data-carry]");
        if (meeting) meeting.style.viewTransitionName = "him";
      }
      if (!carries) return;
      arriving = document.querySelector<HTMLElement>(projectOf(url.pathname) ? "[data-hero-film]" : `[data-film="${projectOf(from)}"]`);
      if (arriving && inView(arriving)) arriving.style.viewTransitionName = "film";
    };
    const finish = () => {
      if (arriving) arriving.style.viewTransitionName = "";
      if (meeting) meeting.style.viewTransitionName = "";
      delete root.dataset.turn;
      delete root.dataset.walks;
      getLenis()?.start();
      busy.current = false;
      document.getElementById("main")?.focus({ preventScroll: true });
    };

    if (options.plain || prefersReducedMotion() || !document.startViewTransition) {
      void update().then(finish);
      return;
    }
    root.dataset.turn = turn;
    // Tells the page he arrives on that he is already on his way.
    if (walks) root.dataset.walks = "true";
    if (carries) leaving.style.viewTransitionName = "film";
    if (walks) him.style.viewTransitionName = "him";
    const transition = document.startViewTransition(update);
    transition.finished.then(finish, finish);
    transition.ready.catch(() => undefined);
  }, []);

  const navigate = useCallback(
    (href: string, options: NavigateOptions = {}) => {
      const url = new URL(href, window.location.href);
      if (url.pathname === window.location.pathname) {
        if (!scrollToHash(url.hash)) {
          const lenis = getLenis();
          if (lenis) lenis.scrollTo(0, { duration: 1.4, force: true });
          else window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
        }
        return;
      }
      turnPage(url, () => router.push(url.pathname + url.search + url.hash, { scroll: false }), options);
    },
    [router, turnPage],
  );

  // Back and forward: hold the event, start the transition, then hand the event
  // to Next.js once the old page has been photographed.
  useEffect(() => {
    window.history.scrollRestoration = "manual";
    let passing = false;
    const onPop = (event: PopStateEvent) => {
      if (passing) return;
      const url = new URL(window.location.href);
      if (url.pathname === current.current || busy.current) return;
      event.stopImmediatePropagation();
      const { state } = event;
      turnPage(
        url,
        () => {
          passing = true;
          window.dispatchEvent(new PopStateEvent("popstate", { state }));
          passing = false;
        },
        { turn: projectOf(url.pathname) && !projectOf(current.current) ? "lay" : "lift", restore: true, plain: event.hasUAVisualTransition },
      );
    };
    window.addEventListener("popstate", onPop, { capture: true });
    return () => window.removeEventListener("popstate", onPop, { capture: true });
  }, [turnPage]);

  const value = useMemo(() => ({ navigate }), [navigate]);
  return <TransitionContext.Provider value={value}>{children}</TransitionContext.Provider>;
}
