import { OG_SIZE, portraitCard } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = `Contact ${site.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return portraitCard({ lines: ["Anees", "Aboobacker"], subtitle: `Write to ${site.email}` });
}
