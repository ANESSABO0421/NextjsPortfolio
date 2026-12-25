import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { cover } from "@/lib/people";

/** The square around his face, in pixels of the cover photo. */
const face = { left: 134, top: -14, size: 376 };

/** The favicon: his face, cropped from the cover, on the colour the site opens with. */
export async function faceIcon(size: number, round: boolean) {
  const photo = await readFile(join(process.cwd(), "public", cover.src));
  const scale = size / face.size;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", borderRadius: round ? "50%" : 0, background: "#ffb52e" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn to a PNG, not a page */}
        <img alt="" src={`data:image/png;base64,${photo.toString("base64")}`} width={cover.width * scale} height={cover.height * scale} style={{ position: "absolute", left: -face.left * scale, top: -face.top * scale }} />
      </div>
    ),
    { width: size, height: size },
  );
}
