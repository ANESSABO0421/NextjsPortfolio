/**
 * Letter widths of Special Gothic Expanded One, in ems, read from the font.
 * With them a word can be set to fill the page exactly, already on the server.
 */
const WIDTHS: Record<string, number> = {
  " ": 0.222, "-": 0.484, "'": 0.25, ".": 0.285, ",": 0.286, "?": 0.765,
  A: 0.9, B: 0.819, C: 0.902, D: 0.891, E: 0.763, F: 0.715, G: 0.939, H: 0.874, I: 0.316, J: 0.527, K: 0.816, L: 0.7, M: 1.199,
  N: 0.848, O: 0.912, P: 0.794, Q: 0.912, R: 0.813, S: 0.834, T: 0.796, U: 0.85, V: 0.905, W: 1.297, X: 0.901, Y: 0.954, Z: 0.831,
  a: 0.693, b: 0.781, c: 0.717, d: 0.781, e: 0.742, f: 0.562, g: 0.721, h: 0.722, i: 0.298, j: 0.298, k: 0.703, l: 0.298, m: 1.069,
  n: 0.722, o: 0.757, p: 0.781, q: 0.781, r: 0.514, s: 0.687, t: 0.569, u: 0.719, v: 0.715, w: 1.087, x: 0.647, y: 0.698, z: 0.666,
};
/** Same as .shout in globals.css. */
const TRACKING = -0.045;

/** How wide a line is, in ems of its own font size. */
export const ems = (text: string) => [...text].reduce((sum, letter) => sum + (WIDTHS[letter] ?? 0.75) + TRACKING, 0);

export const widest = (lines: string[]) => Math.max(...lines.map(ems));

/** Cuts a line between two letters, as near its middle as it gets. `offset` is how far off, in ems. */
export function halve(line: string) {
  const full = ems(line);
  let cut = 1;
  for (let i = 1; i < line.length; i++) if (Math.abs(ems(line.slice(0, i)) - full / 2) < Math.abs(ems(line.slice(0, cut)) - full / 2)) cut = i;
  return { left: line.slice(0, cut), right: line.slice(cut), offset: ems(line.slice(0, cut)) - full / 2 };
}
