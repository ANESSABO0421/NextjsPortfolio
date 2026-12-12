import { ImageResponse } from "next/og";
import { OG_COLORS as C, OG_SIZE, OgStripe, ogFonts } from "@/lib/og";
import { getProject, projectIds } from "@/lib/projects";
import { site } from "@/lib/site";

export const alt = `Case study by ${site.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

// Rendered once per case study at build time rather than on each request.
export function generateStaticParams() {
  return projectIds.map((id) => ({ id }));
}

export default async function OpengraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProject(id);
  const fonts = await ogFonts();
  if (!project) return new ImageResponse(<div style={{ width: "100%", height: "100%", background: C.sky }} />, size);

  // Anek ExtraBold averages about 0.56em per character.
  const titleSize = Math.min(230, Math.floor(1096 / (project.listTitle.length * 0.56)));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: C.sky, color: C.ink, fontFamily: "Anek" }}>
        <OgStripe top={300} />
        <div style={{ position: "absolute", left: 52, bottom: 340, display: "flex", fontSize: titleSize, fontWeight: 800, lineHeight: 0.9, letterSpacing: -titleSize * 0.035 }}>
          {project.listTitle}
        </div>
        <div style={{ position: "absolute", left: 56, top: 420, width: 1080, display: "flex", fontSize: 32, lineHeight: 1.25, fontWeight: 500 }}>
          {project.summary}
        </div>
        <div style={{ position: "absolute", left: 56, bottom: 26, display: "flex", fontSize: 28, fontWeight: 800 }}>{site.name}</div>
      </div>
    ),
    { ...size, fonts }
  );
}
