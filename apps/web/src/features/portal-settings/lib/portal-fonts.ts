import localFont from "next/font/local";

/** Loads when a portal that uses it is on screen, and never before. */
export const interLatin = localFont({
  display: "swap",
  preload: false,
  src: "../../../../fonts/inter/Inter-Latin.woff2",
  weight: "100 900",
});

/** Comes after the Latin file in a font stack, for the letters that one lacks. */
export const interLatinExt = localFont({
  display: "swap",
  preload: false,
  src: "../../../../fonts/inter/Inter-LatinExt.woff2",
  weight: "100 900",
});
