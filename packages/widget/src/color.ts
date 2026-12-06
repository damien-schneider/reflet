const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const LINEAR_THRESHOLD = 0.040_45;

function linearChannel(value: number): number {
  const channel = value / 255;
  return channel <= LINEAR_THRESHOLD
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

/**
 * Black or white, whichever reads better on `background` (WCAG contrast).
 * Falls back to white for anything that is not a hex color.
 */
export function readableTextOn(background: string): "#000000" | "#ffffff" {
  if (!HEX_COLOR.test(background)) {
    return "#ffffff";
  }
  const digits = background.slice(1);
  const hex =
    digits.length === 3
      ? [...digits].map((digit) => digit + digit).join("")
      : digits.slice(0, 6);
  const [red, green, blue] = [0, 2, 4].map((start) =>
    linearChannel(Number.parseInt(hex.slice(start, start + 2), 16))
  );
  const luminance =
    0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  const contrastWithBlack = (luminance + 0.05) / 0.05;
  return contrastWithBlack > contrastWithWhite ? "#000000" : "#ffffff";
}
