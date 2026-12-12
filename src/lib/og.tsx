import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Shared by the generated Open Graph images. They render at build time on
// the Node.js runtime, so fonts and images are read straight from disk.

export const OG_SIZE = { width: 1200, height: 630 };

export const OG_COLORS = {
  sky: "#a6d4ef",
  maroon: "#7a1234",
  green: "#14704a",
  yellow: "#ffc72c",
  ink: "#101b2d",
  white: "#ffffff",
};

export async function ogFonts() {
  const dir = join(process.cwd(), "src/assets/fonts");
  const [bold, medium] = await Promise.all([
    readFile(join(dir, "Anek-ExtraBold.ttf")),
    readFile(join(dir, "Anek-Medium.ttf")),
  ]);
  return [
    { name: "Anek", data: bold, weight: 800 as const, style: "normal" as const },
    { name: "Anek", data: medium, weight: 500 as const, style: "normal" as const },
  ];
}

/** The livery stripe, straight across the card. */
export function OgStripe({ top }: { top: number }) {
  const C = OG_COLORS;
  return (
    <div style={{ position: "absolute", left: 0, top, width: OG_SIZE.width, height: 100, display: "flex", flexDirection: "column" }}>
      {[
        [C.maroon, 21],
        [C.white, 14],
        [C.green, 30],
        [C.white, 14],
        [C.maroon, 21],
      ].map(([background, height], i) => (
        <div key={i} style={{ background: background as string, height: height as number, width: "100%" }} />
      ))}
    </div>
  );
}

/** A file from /public as a data URI, for <img> inside ImageResponse. */
export async function publicImage(path: string) {
  const data = await readFile(join(process.cwd(), "public", path));
  const mime = path.endsWith(".png") ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${data.toString("base64")}`;
}

interface PortraitCardOptions {
  lines: [string, string];
  subtitle: string;
}

/** The site card: the hero, flattened. */
export async function portraitCard({ lines, subtitle }: PortraitCardOptions) {
  const [fonts, portrait] = await Promise.all([ogFonts(), publicImage("/anees-aboo3.png")]);
  const C = OG_COLORS;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: C.sky, color: C.ink, fontFamily: "Anek" }}>
        <OgStripe top={412} />
        {/* eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element -- rendered to a PNG by ImageResponse; each route exports its alt */}
        <img src={portrait} width={465} height={620} style={{ position: "absolute", right: 30, bottom: 0 }} />
        <div style={{ position: "absolute", left: 52, top: 40, display: "flex", flexDirection: "column", fontWeight: 800 }}>
          <div style={{ display: "flex", fontSize: 232, lineHeight: 0.86, letterSpacing: -9 }}>{lines[0]}</div>
          <div style={{ display: "flex", fontSize: 119, lineHeight: 0.95, letterSpacing: -4 }}>{lines[1]}</div>
        </div>
        <div style={{ position: "absolute", left: 56, bottom: 34, display: "flex", fontSize: 36, fontWeight: 500 }}>{subtitle}</div>
      </div>
    ),
    { ...OG_SIZE, fonts }
  );
}
