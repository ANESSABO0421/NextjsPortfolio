import { loadFormFonts, readFonts } from "@/lib/paper/forms";
import { site } from "@/lib/site";

interface Slip {
  name: string;
  dates: string;
  total: string;
}

const INK = "#2b1a7e";
const PEN = "#1c2fb8";

/** Draws the approved slip, stamped and in triplicate, and saves it as a picture. */
export async function downloadSlip({ name, dates, total }: Slip) {
  const fonts = readFonts();
  await loadFormFonts(fonts);
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d");
  if (!c) return;

  c.fillStyle = "#190d55";
  c.fillRect(0, 0, 1080, 1350);
  const sheet = (angle: number, dx: number, dy: number, colour: string) => {
    c.save();
    c.translate(540 + dx, 675 + dy);
    c.rotate((angle * Math.PI) / 180);
    c.fillStyle = colour;
    c.fillRect(-430, -570, 860, 1140);
    c.restore();
  };
  sheet(6, 34, 18, "#ffdd3c");
  sheet(3, 16, 8, "#ff9ec4");

  c.save();
  c.translate(540, 675);
  c.rotate(-0.008);
  c.translate(-430, -570);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 860, 1140);
  const text = (value: string, x: number, y: number, font: string, colour = INK, align: CanvasTextAlign = "left", max?: number) => {
    c.font = font;
    c.fillStyle = colour;
    c.textAlign = align;
    c.fillText(value, x, y, max);
  };
  text("അവധി അപേക്ഷ", 64, 110, `600 38px ${fonts.malayalam}`);
  text("Leave application", 60, 186, `400 70px ${fonts.wide}`, INK, "left", 740);
  c.fillRect(64, 216, 732, 6);

  const field = (label: string, value: string, y: number) => {
    text(label, 64, y, `600 27px ${fonts.text}`);
    c.save();
    c.strokeStyle = INK;
    c.setLineDash([3, 8]);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(64, y + 86);
    c.lineTo(796, y + 86);
    c.stroke();
    c.restore();
    text(value, 72, y + 74, `400 74px ${fonts.hand}`, PEN, "left", 716);
  };
  field("Name", name, 290);
  field("Days wanted", dates, 420);
  field("In all", total, 550);

  const stamp = (value: string, x: number, y: number, size: number, angle: number) => {
    c.save();
    c.translate(x, y);
    c.rotate((angle * Math.PI) / 180);
    c.font = `400 ${size}px ${fonts.wide}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const w = c.measureText(value).width + size * 0.9;
    c.strokeStyle = c.fillStyle = INK;
    c.lineWidth = size * 0.11;
    c.strokeRect(-w / 2, -size * 0.85, w, size * 1.7);
    c.fillText(value, 0, size * 0.04);
    c.restore();
  };
  ["Department head", "HR", "Admin"].forEach((desk, i) => {
    const x = 64 + i * 244;
    c.lineWidth = 3;
    c.strokeStyle = INK;
    c.strokeRect(x, 706, 244, 190);
    text(desk, x + 16, 744, `600 24px ${fonts.text}`);
    stamp(["Seen", "In quota", "Signed"][i], x + 122, 824, 32, [-7, 5, -4][i]);
  });
  c.globalAlpha = 0.92;
  stamp("Approved", 430, 640, 104, -11);
  c.globalAlpha = 1;
  text(`Issued by the leave desk of ${site.name}`, 64, 1010, `600 28px ${fonts.text}`);
  text(site.url.replace("https://", ""), 64, 1052, `500 26px ${fonts.text}`);
  c.restore();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "leave-approved.png";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}
