import type { Metadata } from "next";
import { getProject, projectIds } from "@/lib/projects";
import { site } from "@/lib/site";

// Every case study is known at build time; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return projectIds.map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const project = getProject(id);
  if (!project) return {};

  const title = `${project.name}, ${project.kind.charAt(0).toLowerCase()}${project.kind.slice(1)}`;
  const { description } = project;
  const images = [{ url: `/og/${id}.jpg`, width: 1200, height: 630, alt: `${project.name}, a case study by ${site.name}` }];

  return {
    title,
    description,
    alternates: { canonical: `/work/${id}` },
    openGraph: { type: "article", url: `/work/${id}`, siteName: site.name, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return children;
}
