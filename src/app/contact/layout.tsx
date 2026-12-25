import type { Metadata } from "next";
import { site } from "@/lib/site";

const description = `Write to ${site.name}, a full-stack developer in Kerala, India, about a new project, a role, or a system that needs help.`;

export const metadata: Metadata = {
  title: "Contact",
  description,
  alternates: { canonical: "/contact" },
  openGraph: { title: `Contact ${site.name}`, description, url: "/contact" },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
