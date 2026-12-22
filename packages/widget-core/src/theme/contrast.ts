const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const LINEAR_THRESHOLD = 0.040_45;
const WHITE = "#ffffff";
const BLACK = "#000000";

export const isHexColor = (color: string | null | undefined): color is string =>
  typeof color === "string" && HEX_COLOR.test(color);

const linearChannel = (value: number): number => {
  const channel = value / 255;
  return channel <= LINEAR_THRESHOLD
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
};

const luminance = (color: string): number => {
  const digits = color.slice(1);
  const hex =
    digits.length === 3
      ? [...digits].map((digit) => digit + digit).join("")
      : digits;
  const channel = (start: number) =>
    linearChannel(Number.parseInt(hex.slice(start, start + 2), 16));
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
};

/** The WCAG ratio, from 1 (the same color) to 21. Both colors are hex. */
export const contrastRatio = (a: string, b: string): number => {
  const [darker = 0, lighter = 0] = [luminance(a), luminance(b)].sort(
    (first, second) => first - second
  );
  return (lighter + 0.05) / (darker + 0.05);
};

/** Black or white, whichever reads better on `background`. White when it is not a hex color. */
export const readableTextOn = (background: string): string =>
  isHexColor(background) &&
  contrastRatio(background, BLACK) > contrastRatio(background, WHITE)
    ? BLACK
    : WHITE;
