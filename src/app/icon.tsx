import { faceIcon } from "@/lib/face-icon";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return faceIcon(size.width, true);
}
