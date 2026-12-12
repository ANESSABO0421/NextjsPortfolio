import Image from "next/image";
import type { ProjectEntry } from "@/lib/projects";
import PreviewVideo from "@/components/ui/preview-video";

// The Obsera recording shows staff names beside salaries, so the home page
// uses a still cropped to the totals instead.
const STILL_ONLY: Record<string, string> = { obsera: "/posters/obsera-summary.jpg" };

/** What a project shows on the home page: its recording, a still, or its name. */
export default function ProjectMedia({
  project,
  active,
  pos,
}: {
  project: ProjectEntry;
  active?: boolean;
  pos?: "past" | "on" | "next";
}) {
  const still = STILL_ONLY[project.id];
  return (
    <div className={`media ${project.device === "phone" ? "phone" : ""}`} data-pos={pos}>
      {still ? (
        <Image src={still} alt={`${project.listTitle} payroll totals`} fill sizes="(max-width: 1024px) 92vw, 48vw" />
      ) : project.video ? (
        <PreviewVideo
          src={project.video}
          poster={project.poster}
          active={active}
          label={`${project.listTitle} screen recording`}
        />
      ) : (
        <div className="flex h-full items-end bg-[var(--green)] p-[6%]">
          <span className="display text-[clamp(2rem,4.4vw,5rem)]">
            Chat, payments and certificates for an NSS unit
          </span>
        </div>
      )}
    </div>
  );
}
