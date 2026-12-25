/**
 * The two cut-outs of him. The numbers are fractions of each picture, measured
 * once, so the layouts can put his arms, shoulder or shoe exactly where they
 * need them. Swap a picture and these are the only things to measure again.
 */
export const cover = {
  src: "/people/cover.png",
  width: 720,
  height: 1664,
  alt: "Anees Aboobacker, smiling, in a green shirt with his arms crossed",
  /** The upright line he stands around. */
  middle: 0.47,
  /** Lower edge of his forearms: y = lowest − curve · (x − middle)². */
  arms: { lowest: 0.5832, curve: 0.0952, middle: 0.501 },
  /** Where the top edge of a screen goes, so that his arms lie over it. */
  rest: 0.561,
} as const;

export const lean = {
  src: "/people/lean.png",
  width: 720,
  height: 1896,
} as const;
