/**
 * The paperwork. Eight office forms, drawn with Canvas2D so they stay sharp at
 * any size: the WebGL storm samples them from an atlas and the "out of print"
 * cards draw them large. Kerala paperwork is bilingual, so these are too.
 *
 * Everything is laid out on a 1000 × 1414 sheet (A4) and scaled by the caller.
 * No real people: the name on every form is "Sample Student", as in the films.
 */

export const FORM_KINDS = [
  "admission",
  "receipt",
  "statement",
  "attendance",
  "leave",
  "salary",
  "transfer",
  "service",
] as const;
export type FormKind = (typeof FORM_KINDS)[number];

export interface FormFonts {
  text: string;
  wide: string;
  hand: string;
  malayalam: string;
}

type Ctx = CanvasRenderingContext2D;

const W = 1000;
const H = 1414;
const INK = "#2b1a7e";
const PEN = "#1c2fb8";
const RED = "#d4264d";

/** Font stacks as next/font registered them, readable from canvas. */
export function readFonts(): FormFonts {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim() || "sans-serif";
  return {
    text: read("--font-text"),
    wide: read("--font-wide"),
    hand: read("--font-hand"),
    malayalam: read("--font-malayalam"),
  };
}

export async function loadFormFonts(fonts: FormFonts) {
  await Promise.all([
    document.fonts.load(`500 40px ${fonts.text}`),
    document.fonts.load(`700 40px ${fonts.text}`),
    document.fonts.load(`400 40px ${fonts.wide}`),
    document.fonts.load(`400 40px ${fonts.hand}`),
    document.fonts.load(`600 40px ${fonts.malayalam}`, "അപേക്ഷ"),
  ]).catch(() => undefined);
}

/** Repeatable randomness, so a form looks the same every time it is drawn. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Sheet {
  constructor(
    readonly c: Ctx,
    readonly f: FormFonts,
    readonly rnd: () => number,
  ) {}

  text(value: string, x: number, y: number, size: number, options: { font?: keyof FormFonts; weight?: number; align?: CanvasTextAlign; color?: string; max?: number } = {}) {
    const { font = "text", weight = font === "wide" || font === "hand" ? 400 : 500, align = "left", color = INK, max } = options;
    this.c.font = `${weight} ${size}px ${this.f[font]}`;
    this.c.fillStyle = color;
    this.c.textAlign = align;
    this.c.textBaseline = "alphabetic";
    if (max) this.c.fillText(value, x, y, max);
    else this.c.fillText(value, x, y);
  }

  /** Handwriting, never quite straight. */
  pen(value: string, x: number, y: number, size = 58, align: CanvasTextAlign = "left") {
    this.c.save();
    this.c.translate(x, y);
    this.c.rotate((this.rnd() - 0.6) * 0.03);
    this.text(value, 0, 0, size, { font: "hand", color: PEN, align });
    this.c.lineWidth = size * 0.022;
    this.c.strokeStyle = PEN;
    this.c.strokeText(value, 0, 0);
    this.c.restore();
  }

  line(x1: number, y1: number, x2: number, y2: number, width = 2, color = INK, dash: number[] = []) {
    this.c.save();
    this.c.beginPath();
    this.c.setLineDash(dash);
    this.c.moveTo(x1, y1);
    this.c.lineTo(x2, y2);
    this.c.lineWidth = width;
    this.c.strokeStyle = color;
    this.c.stroke();
    this.c.restore();
  }

  box(x: number, y: number, w: number, h: number, width = 2, color = INK) {
    this.c.lineWidth = width;
    this.c.strokeStyle = color;
    this.c.strokeRect(x, y, w, h);
  }

  fill(x: number, y: number, w: number, h: number, color: string) {
    this.c.fillStyle = color;
    this.c.fillRect(x, y, w, h);
  }

  /** A labelled dotted line, filled in by hand when `value` is given. */
  field(label: string, x: number, y: number, w: number, value = "") {
    this.text(label, x, y, 26);
    this.c.font = `500 26px ${this.f.text}`;
    const start = x + this.c.measureText(label).width + 14;
    this.line(start, y + 4, x + w, y + 4, 2, INK, [3, 7]);
    if (value) this.pen(value, start + 10, y - 2);
  }

  signature(x: number, y: number, w = 170) {
    const { c, rnd } = this;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.moveTo(0, 0);
    let px = 0;
    for (let i = 0; i < 6; i++) {
      const nx = px + w / 6;
      c.bezierCurveTo(px + 6, -70 * rnd() - 10, nx - 14, 46 * rnd(), nx, -26 * rnd());
      px = nx;
    }
    c.moveTo(-14, 12);
    c.quadraticCurveTo(w * 0.5, -6, w + 26, 6);
    c.lineWidth = 3.4;
    c.lineCap = "round";
    c.strokeStyle = PEN;
    c.stroke();
    c.restore();
  }

  /** A rubber stamp: worn, tilted, never fully inked. */
  stamp(x: number, y: number, angle: number, lines: string[], shape: "round" | "box" = "box", color = INK) {
    const { c, rnd } = this;
    const size = 460;
    const layer = document.createElement("canvas");
    layer.width = layer.height = size;
    const l = layer.getContext("2d");
    if (!l) return;
    l.translate(size / 2, size / 2);
    l.strokeStyle = l.fillStyle = color;
    l.textAlign = "center";
    l.textBaseline = "middle";
    if (shape === "round") {
      l.lineWidth = 9;
      l.beginPath();
      l.arc(0, 0, 168, 0, 7);
      l.stroke();
      l.lineWidth = 4;
      l.beginPath();
      l.arc(0, 0, 112, 0, 7);
      l.stroke();
      const ring = lines[0];
      l.font = `700 34px ${this.f.text}`;
      for (let i = 0; i < ring.length; i++) {
        l.save();
        l.rotate((i / ring.length) * Math.PI * 2 - Math.PI / 2);
        l.fillText(ring[i], 0, -140);
        l.restore();
      }
      l.font = `400 46px ${this.f.wide}`;
      l.fillText(lines[1] ?? "", 0, 4, 200);
    } else {
      l.font = `400 74px ${this.f.wide}`;
      const w = Math.max(...lines.map((t) => l.measureText(t).width)) + 60;
      const h = lines.length * 74 + 44;
      l.lineWidth = 9;
      l.strokeRect(-w / 2, -h / 2, w, h);
      lines.forEach((t, i) => l.fillText(t, 0, (i - (lines.length - 1) / 2) * 74 + 4));
    }
    // Wear: bite small specks out of the ink.
    l.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 900; i++) {
      l.globalAlpha = rnd() * 0.8;
      l.fillRect((rnd() - 0.5) * size, (rnd() - 0.5) * size, 1 + rnd() * 5, 1 + rnd() * 5);
    }
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.globalAlpha = 0.86;
    c.drawImage(layer, -size / 2, -size / 2);
    c.restore();
  }

  hole(x: number, y: number, r: number) {
    const { c } = this;
    c.save();
    c.globalCompositeOperation = "destination-out";
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.restore();
  }

  title(malayalam: string, english: string, y = 150, size = 66) {
    this.text(malayalam, W / 2, y - 66, 42, { font: "malayalam", weight: 600, align: "center" });
    this.text(english, W / 2, y + 4, size, { font: "wide", align: "center", max: 860 });
  }
}

const draw: Record<FormKind, (s: Sheet) => void> = {
  admission(s) {
    s.title("അപേക്ഷാ ഫോറം", "Admission form", 168, 74);
    s.line(70, 212, 930, 212, 6);
    s.line(70, 224, 930, 224, 2);
    s.box(716, 262, 214, 264, 3);
    s.text("Paste", 823, 380, 30, { align: "center" });
    s.text("photo here", 823, 418, 30, { align: "center" });
    s.text("Name of student, in block letters", 70, 292, 28);
    const name = "SAMPLE STUDENT";
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 12; i++) {
        const x = 70 + i * 52;
        const y = 312 + row * 74;
        s.box(x, y, 52, 60, 2);
        const letter = row === 0 ? name.slice(0, 12)[i] : row === 1 ? name.slice(12)[i] : "";
        if (letter?.trim()) s.pen(letter, x + 26, y + 48, 58, "center");
      }
    s.field("Father’s name", 70, 606, 860, "Sample Father");
    s.field("Address", 70, 676, 860, "Malappuram, Kerala");
    s.line(70, 748, 930, 748, 2, INK, [3, 7]);
    s.field("Date of birth", 70, 818, 410, "12.06.2005");
    s.field("Phone", 520, 818, 410, "98xxx xxx12");
    s.text("Course applied for", 70, 906, 30, { weight: 700 });
    ["B.A.", "B.Com.", "B.Sc.", "B.C.A.", "Diploma", "Other"].forEach((label, i) => {
      const x = 70 + (i % 3) * 290;
      const y = 936 + Math.floor(i / 3) * 66;
      s.box(x, y, 40, 40, 3);
      s.text(label, x + 58, y + 31, 30);
      if (i === 1) s.pen("✓", x + 2, y + 38, 70);
    });
    s.text("Attach copies of", 70, 1124, 30, { weight: 700 });
    s.text("mark list, transfer certificate, ID proof and two photos", 70, 1166, 28);
    s.signature(130, 1290);
    s.line(70, 1318, 400, 1318, 2);
    s.text("Signature of student", 70, 1352, 26);
    s.line(600, 1318, 930, 1318, 2);
    s.text("For office use", 600, 1352, 26);
    s.stamp(764, 1216, -0.16, ["Received"]);
    s.hole(34, 520, 15);
    s.hole(34, 894, 15);
  },

  receipt(s) {
    for (let half = 0; half < 2; half++) {
      const y = half * 707;
      s.box(52, y + 48, 896, 610, 4);
      s.box(62, y + 58, 876, 590, 1.5);
      s.text("രസീത്", 92, y + 128, 46, { font: "malayalam", weight: 600 });
      s.text("Receipt", 92, y + 204, 78, { font: "wide" });
      s.text(half ? "Office copy" : "Student copy", 908, y + 116, 28, { align: "right" });
      s.text("No. 004127", 908, y + 176, 52, { align: "right", weight: 700, color: RED });
      s.field("Date", 640, y + 252, 268, "17.8.26");
      s.field("Received from", 92, y + 326, 816, "Sample Student");
      s.field("the sum of rupees", 92, y + 402, 816, "Twenty thousand only");
      s.field("towards", 92, y + 478, 560, "Course fee");
      s.box(92, y + 530, 330, 88, 4);
      s.text("₹", 116, y + 592, 54, { weight: 700 });
      s.pen("20,000/-", 176, y + 598, 78);
      s.signature(690, y + 586, 190);
      s.text("Cashier", 740, y + 632, 26);
    }
    s.line(0, 707, W, 707, 3, INK, [14, 12]);
    s.stamp(560, 562, -0.14, ["Paid"]);
  },

  statement(s) {
    s.text("Account statement", 100, 128, 54, { font: "wide" });
    s.text("ബാങ്ക് സ്റ്റേറ്റ്മെന്റ്", 100, 184, 34, { font: "malayalam", weight: 600 });
    s.text("Page 1 of 14", 900, 184, 28, { align: "right" });
    s.fill(82, 226, 836, 52, INK);
    const cols: [string, number, CanvasTextAlign][] = [["Date", 100, "left"], ["Particulars", 232, "left"], ["Debit", 598, "right"], ["Credit", 744, "right"], ["Balance", 902, "right"]];
    cols.forEach(([label, x, align]) => s.text(label, x, 262, 26, { align, weight: 700, color: "#fff" }));
    let balance = 184250;
    for (let i = 0; i < 26; i++) {
      const y = 278 + i * 41;
      if (i % 2 === 0) s.fill(82, y, 836, 41, "#cfe9d6");
      const matched = i === 6 || i === 15;
      const credit = s.rnd() > 0.45 || matched;
      const amount = Math.round((s.rnd() * 240 + 5) * 100);
      balance += credit ? amount : -Math.min(amount, balance * 0.4);
      const ty = y + 29;
      s.text(`${String(1 + i).padStart(2, "0")}-08`, 100, ty, 24);
      s.text(`UPI ${Math.floor(6e11 + s.rnd() * 3e11)}`, 232, ty, 24);
      s.text(Math.floor(amount).toLocaleString("en-IN"), credit ? 744 : 598, ty, 24, { align: "right" });
      s.text(Math.floor(balance).toLocaleString("en-IN"), 902, ty, 24, { align: "right" });
      if (matched) {
        s.c.save();
        s.c.beginPath();
        s.c.ellipse(666, y + 20, 104, 27, -0.03, 0, 7);
        s.c.lineWidth = 4;
        s.c.strokeStyle = PEN;
        s.c.stroke();
        s.c.restore();
      }
    }
    s.pen("which student?", 520, 1382, 62);
    for (let i = 0; i < 18; i++) {
      s.hole(34, 40 + i * 78.5, 13);
      s.hole(966, 40 + i * 78.5, 13);
    }
    s.line(64, 0, 64, H, 1.5, INK, [4, 8]);
    s.line(936, 0, 936, H, 1.5, INK, [4, 8]);
  },

  attendance(s) {
    s.title("ഹാജർ പുസ്തകം", "Attendance register", 148, 64);
    s.field("Department", 60, 222, 420, "Accounts");
    s.field("Month", 540, 222, 400, "August");
    const x0 = 262;
    const y0 = 262;
    const cell = 22.6;
    const rowH = 39;
    for (let r = 0; r <= 28; r++) s.line(40, y0 + r * rowH, 962, y0 + r * rowH, r < 2 ? 3 : 1.2, r < 2 ? INK : "#7d73b8");
    for (let d = 0; d <= 31; d++) s.line(x0 + d * cell, y0, x0 + d * cell, y0 + 28 * rowH, 1.2, "#7d73b8");
    s.line(96, y0, 96, y0 + 28 * rowH, 3, RED);
    s.line(x0, y0, x0, y0 + 28 * rowH, 3, RED);
    for (let d = 1; d <= 31; d++) s.text(String(d), x0 + (d - 0.5) * cell, y0 + 27, 15, { align: "center", weight: 700 });
    for (let r = 1; r < 28; r++) {
      const y = y0 + r * rowH + 29;
      s.text(String(r), 68, y - 2, 20, { align: "center" });
      s.c.save();
      s.c.beginPath();
      let px = 108;
      s.c.moveTo(px, y - 8);
      const end = 180 + s.rnd() * 66;
      while (px < end) {
        s.c.quadraticCurveTo(px + 4, y - 26 * s.rnd() - 4, px + 9, y - 6 * s.rnd());
        px += 9;
      }
      s.c.lineWidth = 2.4;
      s.c.strokeStyle = PEN;
      s.c.stroke();
      s.c.restore();
      for (let d = 1; d <= 31; d++) {
        if (d % 7 === 2) {
          if (r === 1) s.fill(x0 + (d - 1) * cell, y0 + rowH, cell, 27 * rowH, "rgba(212,38,77,.14)");
          continue;
        }
        if (d > 24 && r > 3) continue;
        const absent = s.rnd() > 0.93;
        s.text(absent ? "A" : "P", x0 + (d - 0.5) * cell, y - 3, 20, { align: "center", weight: 700, color: absent ? RED : PEN });
      }
    }
  },

  leave(s) {
    s.title("അവധി അപേക്ഷ", "Leave application", 172, 74);
    s.line(70, 218, 930, 218, 6);
    s.field("Name", 70, 306, 860, "Sample Employee");
    s.field("Department", 70, 384, 500, "Sales");
    s.field("Staff no.", 610, 384, 320, "0421");
    s.field("Leave from", 70, 462, 410, "17 Aug");
    s.field("to", 520, 462, 410, "19 Aug");
    s.field("Number of days", 70, 540, 410, "2½");
    s.text("Reason", 70, 628, 26);
    ["Cousin’s wedding in", "Kozhikode. Will finish the", "ledger before going."].forEach((line, i) => {
      s.line(190, 632 + i * 74, 930, 632 + i * 74, 2, INK, [3, 7]);
      s.pen(line, 204, 624 + i * 74, 64);
    });
    s.signature(680, 884, 200);
    s.text("Signature of applicant", 660, 926, 26);
    const desks = ["Department head", "HR", "Admin"];
    desks.forEach((label, i) => {
      const x = 70 + i * 290;
      s.box(x, 976, 280, 268, 3);
      s.text(label, x + 18, 1016, 28, { weight: 700 });
      if (i < 2) s.signature(x + 50, 1180, 160);
      s.line(x + 18, 1206, x + 262, 1206, 1.5, INK, [3, 7]);
      s.text("Sign and date", x + 18, 1232, 20);
    });
    s.text("Submit in triplicate. Keep the pink copy.", 70, 1336, 30);
    s.stamp(500, 1108, -0.22, ["Pending"], "box", RED);
    s.hole(34, 520, 15);
    s.hole(34, 894, 15);
  },

  salary(s) {
    s.title("ശമ്പള സ്ലിപ്പ്", "Salary slip", 172, 80);
    s.text("For the month of August 2026", W / 2, 232, 32, { align: "center" });
    s.field("Name", 70, 326, 500, "Sample Employee");
    s.field("Staff no.", 610, 326, 320, "0421");
    s.field("Days worked", 70, 400, 500, "24½ of 27");
    s.field("Bank", 610, 400, 320, "SBI");
    s.box(70, 450, 860, 560, 4);
    s.line(500, 450, 500, 1010, 3);
    s.fill(70, 450, 860, 62, INK);
    s.text("Earnings", 92, 494, 34, { weight: 700, color: "#fff" });
    s.text("Deductions", 522, 494, 34, { weight: 700, color: "#fff" });
    const rows: [string, string, string, string][] = [
      ["Basic pay", "12,000", "Leave without pay", "923"],
      ["Allowance", "1,500", "Advance", "1,000"],
      ["Travel", "800", "Late marks", "150"],
      ["Overtime", "640", "", ""],
      ["Studio hours", "2,400", "", ""],
    ];
    rows.forEach(([a, b, c, d], i) => {
      const y = 578 + i * 74;
      s.text(a, 92, y, 32);
      s.pen(b, 478, y + 4, 60, "right");
      s.text(c, 522, y, 32);
      if (d) s.pen(d, 908, y + 4, 60, "right");
      s.line(70, y + 24, 930, y + 24, 1.2, "#7d73b8");
    });
    s.text("Total", 92, 976, 34, { weight: 700 });
    s.pen("17,340", 478, 980, 64, "right");
    s.text("Total", 522, 976, 34, { weight: 700 });
    s.pen("2,073", 908, 980, 64, "right");
    s.fill(70, 1046, 860, 108, "#d8d2f4");
    s.text("Net pay", 100, 1116, 48, { font: "wide" });
    s.pen("₹ 15,267", 900, 1124, 92, "right");
    s.signature(640, 1290, 200);
    s.line(600, 1318, 930, 1318, 2);
    s.text("Accountant", 600, 1352, 26);
    s.stamp(400, 1236, 0.12, ["ACCOUNTS OFFICE • VERIFIED • ", "Aug 26"], "round");
  },

  transfer(s) {
    s.box(36, 36, 928, 1342, 12);
    s.box(58, 58, 884, 1298, 2.5);
    for (const [x, y] of [[58, 58], [942, 58], [58, 1356], [942, 1356]]) {
      s.c.fillStyle = INK;
      s.c.beginPath();
      s.c.arc(x, y, 20, 0, 7);
      s.c.fill();
    }
    s.title("വിടുതൽ സർട്ടിഫിക്കറ്റ്", "Transfer certificate", 190, 64);
    s.text("No. 0317", 100, 262, 36, { weight: 700, color: RED });
    s.field("Date", 620, 262, 280, "4.11.25");
    const rows: [string, string][] = [
      ["1. Name of student", "Sample Student"],
      ["2. Admission no.", "2214"],
      ["3. Date of birth", "12.06.2005"],
      ["4. Class on leaving", "III B.Sc."],
      ["5. Date of admission", "01.07.2022"],
      ["6. Date of leaving", "31.03.2025"],
      ["7. Fees paid up to", "March 2025"],
      ["8. Conduct", "Good"],
      ["9. Reason", "Course completed"],
    ];
    rows.forEach(([label, value], i) => s.field(label, 100, 358 + i * 80, 800, value));
    s.text("Certified that the above entries are taken from the", 100, 1088, 28);
    s.text("admission register, copied by hand, and checked twice.", 100, 1126, 28);
    s.signature(660, 1262, 190);
    s.text("Principal", 700, 1312, 30);
    s.stamp(270, 1232, -0.1, ["OFFICE OF THE PRINCIPAL • ", "Seal"], "round");
  },

  service(s) {
    s.box(48, 48, 904, 1318, 5);
    s.box(76, 76, 848, 1262, 2);
    s.c.save();
    s.c.translate(W / 2, 226);
    s.c.strokeStyle = INK;
    s.c.lineWidth = 7;
    for (let i = 0; i < 8; i++) {
      s.c.rotate(Math.PI / 4);
      s.c.beginPath();
      s.c.moveTo(0, -24);
      s.c.lineTo(0, -62);
      s.c.stroke();
    }
    s.c.beginPath();
    s.c.arc(0, 0, 76, 0, 7);
    s.c.stroke();
    s.c.restore();
    s.text("സേവന സർട്ടിഫിക്കറ്റ്", W / 2, 388, 44, { font: "malayalam", weight: 600, align: "center" });
    s.text("Certificate", W / 2, 484, 96, { font: "wide", align: "center" });
    s.text("of service", W / 2, 572, 96, { font: "wide", align: "center" });
    s.text("This is to certify that", W / 2, 680, 34, { align: "center" });
    s.line(200, 772, 800, 772, 2, INK, [3, 7]);
    s.pen("Sample Volunteer", W / 2, 760, 86, "center");
    s.text("has completed", W / 2, 842, 34, { align: "center" });
    s.line(330, 930, 670, 930, 2, INK, [3, 7]);
    s.pen("240 hours", W / 2, 918, 86, "center");
    s.text("of community service with the unit.", W / 2, 1000, 34, { align: "center" });
    s.signature(180, 1232, 180);
    s.text("Programme officer", 160, 1286, 28);
    s.stamp(720, 1190, 0.14, ["SERVICE UNIT • KERALA • ", "2026"], "round");
  },
};

/** Draws one form into the rectangle (x, y, w, h). Paper is white; tint it later. */
export function drawForm(ctx: Ctx, fonts: FormFonts, kind: FormKind, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(w / W, h / H);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  draw[kind](new Sheet(ctx, fonts, seeded(FORM_KINDS.indexOf(kind) * 97 + 11)));
  ctx.restore();
}

export const ATLAS = { columns: 4, rows: 2 };

/** All eight forms side by side, for the storm's shader. */
export function drawAtlas(fonts: FormFonts, cellWidth: number) {
  const cellHeight = Math.round(cellWidth * Math.SQRT2);
  const canvas = document.createElement("canvas");
  canvas.width = cellWidth * ATLAS.columns;
  canvas.height = cellHeight * ATLAS.rows;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    FORM_KINDS.forEach((kind, i) =>
      drawForm(ctx, fonts, kind, (i % ATLAS.columns) * cellWidth, Math.floor(i / ATLAS.columns) * cellHeight, cellWidth, cellHeight),
    );
  }
  return canvas;
}

/**
 * The sentence that the forty sheets spell out together, one poster over 40
 * pages. `visible` is the share of the wall on screen; the words stay inside it.
 */
export function drawMessage(fonts: FormFonts, lines: string[], width: number, height: number, visible: { x: number; y: number }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  const inset = Math.min(width * visible.x, height * visible.y) * 0.05;
  const left = (width * (1 - visible.x)) / 2 + inset;
  const roomX = width * visible.x - inset * 2;
  const roomY = height * visible.y - inset * 2;
  ctx.font = `400 100px ${fonts.wide}`;
  ctx.letterSpacing = "-4px";
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  const size = Math.min((100 * roomX) / widest, roomY / (lines.length * 0.93));
  ctx.font = `400 ${size}px ${fonts.wide}`;
  ctx.letterSpacing = `${-0.04 * size}px`;
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";
  const leading = size * 0.93;
  const top = (height - leading * lines.length) / 2 + size * 0.78;
  lines.forEach((line, i) => ctx.fillText(line, left, top + i * leading));
  return canvas;
}
