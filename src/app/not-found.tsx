import type { Metadata } from "next";
import TransitionLink from "@/components/ui/transition-link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-[100svh] flex-col justify-end bg-[var(--yellow)] px-[var(--gutter)] pb-16 pt-28">
      <h1 className="display headline max-w-[12ch]">This bus doesn’t stop here.</h1>
      <p className="lead mt-6">The page has moved or never existed.</p>
      <p className="mt-8 flex flex-wrap gap-x-7 gap-y-4">
        <TransitionLink href="/" label="Home" className="link">Go to the home page</TransitionLink>
        <TransitionLink href="/#works" label="Work" className="link">See the work</TransitionLink>
      </p>
    </main>
  );
}
