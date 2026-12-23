interface Rgb {
  b: number;
  g: number;
  r: number;
}

/** One color for a button and the text that stays readable on it. */
export interface Accent {
  background: string;
  text: string;
}

/** `null` means the theme's own button color does it better. */
export interface TenantAccent {
  dark: Accent | null;
  light: Accent | null;
}

const HEX_PAIRS = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i;
const HEX_SHORT = /^#?([\da-f])([\da-f])([\da-f])$/i;

const WHITE = "#ffffff";
const BLACK = "#000000";
/** `--background` of the theme, for what cannot read CSS: images, the manifest. */
export const LIGHT_GROUND = "#f5f5f2";
export const DARK_GROUND = "#1f201b";

/** WCAG AA for text, and for the outline of a control. */
export const READABLE = 4.5;
const VISIBLE = 3;
/** A pale brand color may be soft on a light page, not lost on it. */
const NOTICEABLE = 1.15;
/** Channels this close together read as gray, near black or near white. */
const GRAY_SPREAD = 24;
const LIGHTEN_STEP = 0.04;

const parseHex = (hex: string): Rgb | null => {
  const short = HEX_SHORT.exec(hex.trim());
  const pairs = HEX_PAIRS.exec(hex.trim());
  const found = short ?? pairs;
  if (!found) {
    return null;
  }
  const [r = 0, g = 0, b = 0] = found
    .slice(1)
    .map((digits) =>
      Number.parseInt(digits.length === 1 ? digits + digits : digits, 16)
    );
  return { b, g, r };
};

const toHex = ({ b, g, r }: Rgb): string =>
  `#${[r, g, b]
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")}`;

/** The six-digit code of what a person typed, `undefined` when it is no color. */
export const toHexColor = (typed: string): string | undefined => {
  const color = parseHex(typed);
  return color ? toHex(color) : undefined;
};

const linear = (channel: number): number => {
  const value = channel / 255;
  return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const luminance = ({ b, g, r }: Rgb): number =>
  0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** WCAG contrast between two hex colors, from 1 to 21. */
export const contrastRatio = (first: string, second: string): number => {
  const a = parseHex(first);
  const b = parseHex(second);
  if (!(a && b)) {
    return 1;
  }
  const [low = 0, high = 0] = [luminance(a), luminance(b)].sort(
    (x, y) => x - y
  );
  return (high + 0.05) / (low + 0.05);
};

/** White, the theme's ink, or plain black: the first one people can read. */
export const readableTextOn = (background: string): string =>
  [WHITE, DARK_GROUND].find(
    (text) => contrastRatio(text, background) >= READABLE
  ) ?? BLACK;

const towardWhite = ({ b, g, r }: Rgb, amount: number): Rgb => ({
  b: b + (255 - b) * amount,
  g: g + (255 - g) * amount,
  r: r + (255 - r) * amount,
});

const isGray = ({ b, g, r }: Rgb): boolean =>
  Math.max(r, g, b) - Math.min(r, g, b) <= GRAY_SPREAD;

const accentOf = (background: string): Accent => ({
  background,
  text: readableTextOn(background),
});

const lightAccent = (color: Rgb): Accent | null => {
  const hex = toHex(color);
  const isLost = contrastRatio(hex, LIGHT_GROUND) < NOTICEABLE;
  return isLost && isGray(color) ? null : accentOf(hex);
};

/** A deep color is lightened until its button stands out from the dark page. */
const darkAccent = (color: Rgb): Accent | null => {
  if (contrastRatio(toHex(color), DARK_GROUND) >= VISIBLE) {
    return accentOf(toHex(color));
  }
  if (isGray(color)) {
    return null;
  }
  let amount = LIGHTEN_STEP;
  let hex = toHex(towardWhite(color, amount));
  while (contrastRatio(hex, DARK_GROUND) < VISIBLE && amount < 1) {
    amount += LIGHTEN_STEP;
    hex = toHex(towardWhite(color, amount));
  }
  return accentOf(hex);
};

/**
 * A customer's color as the main button of their portal. In light it is their
 * color as is; in dark it is lifted when it would sink into the page.
 */
export const tenantAccent = (color: string | undefined): TenantAccent => {
  const parsed = color ? parseHex(color) : null;
  return parsed
    ? { dark: darkAccent(parsed), light: lightAccent(parsed) }
    : { dark: null, light: null };
};
