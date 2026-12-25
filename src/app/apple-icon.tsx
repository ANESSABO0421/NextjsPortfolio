import { faceIcon } from "@/lib/face-icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return faceIcon(size.width, false);
}
