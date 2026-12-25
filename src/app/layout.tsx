import type { Metadata, Viewport } from "next";
import Header from "@/components/layout/header";
import SmoothScrollProvider from "@/components/providers/smooth-scroll-provider";
import TransitionProvider from "@/components/providers/transition-provider";
import { StampInk } from "@/components/ui/stamp";
import { cover } from "@/lib/people";
import { site } from "@/lib/site";
import { elements } from "@/lib/skills";
import { fontVariables } from "./fonts";
import "./globals.css";

const title = `${site.name}, full-stack developer`;
const description =
  "Anees Aboobacker is a full-stack developer in Kerala, India. He designs, builds and runs whole web and mobile products with React, Next.js, Node.js and MongoDB, from the database to the last button.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: title, template: `%s, ${site.name}` },
  description,
  applicationName: site.name,
  keywords: [
    site.name,
    "Full Stack Developer",
    "MERN Stack Developer",
    "React developer Kerala",
    "Node.js developer",
    "Next.js developer",
    "ERP developer",
    "HRMS developer",
    "SkiaFlow",
  ],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  alternates: { canonical: "/" },
  // Social images come from opengraph-image.tsx, here and in each route.
  openGraph: { type: "website", url: "/", siteName: site.name, title, description, locale: "en_US" },
  twitter: { card: "summary_large_image", title, description },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffb52e",
  colorScheme: "light",
};

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  description: site.shortSummary,
  url: site.url,
  image: `${site.url}${cover.src}`,
  email: `mailto:${site.email}`,
  address: { "@type": "PostalAddress", addressRegion: "Kerala", addressCountry: "IN" },
  worksFor: { "@type": "Organization", name: "XY-NEX Learning & Alans Academy" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "GEMS Arts & Science College, Ramapuram" },
  knowsLanguage: site.languages.map((language) => language.name),
  knowsAbout: elements.map((element) => element.name),
  sameAs: [site.socials.linkedin, site.socials.github],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
        <a href="#main" className="skip">
          Skip to content
        </a>
        <StampInk />
        <SmoothScrollProvider>
          <TransitionProvider>
            <Header />
            {children}
          </TransitionProvider>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
