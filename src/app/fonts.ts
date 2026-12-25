import { Anek_Malayalam, Reenie_Beanie, Special_Gothic, Special_Gothic_Expanded_One } from "next/font/google";

// Special Gothic is drawn from the metal gothics that set tickets, receipts and
// office forms for a century. The expanded cut shouts, the regular one talks.
export const wide = Special_Gothic_Expanded_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-wide",
  display: "swap",
  // Next has no metrics for this family; globals.css defines a matching stand-in.
  adjustFontFallback: false,
  fallback: ["Wide Stand-in", "Wide Stand-in Bold", "sans-serif"],
});

export const text = Special_Gothic({
  subsets: ["latin"],
  variable: "--font-text",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Text Stand-in", "sans-serif"],
});

// Ballpoint and Malayalam only appear on the paperwork, so neither is preloaded.
export const hand = Reenie_Beanie({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-hand",
  display: "swap",
  preload: false,
});

export const malayalam = Anek_Malayalam({
  subsets: ["malayalam"],
  variable: "--font-malayalam",
  display: "swap",
  preload: false,
});

export const fontVariables = [wide, text, hand, malayalam].map((font) => font.variable).join(" ");
