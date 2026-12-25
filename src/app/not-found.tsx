import type { Metadata } from "next";
import TransitionLink from "@/components/ui/transition-link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main
      id="main"
      tabIndex={-1}
      style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "flex-start", gap: "1.6rem", minHeight: "100svh", padding: "calc(var(--bar) + 2rem) var(--gutter) clamp(2rem, 7svh, 4.5rem)", background: "var(--canary)" }}
    >
      <h1 className="shout" style={{ fontSize: "min(15vw, 32svh)", lineHeight: 0.86 }}>
        Nothing here.
      </h1>
      <p className="lead">This page has moved, or it never existed.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.8rem" }}>
        <TransitionLink href="/" turn="lift" className="button">
          Go to the home page
        </TransitionLink>
        <TransitionLink href="/#work" turn="lift" className="button plain">
          See my work
        </TransitionLink>
      </div>
    </main>
  );
}
