export interface WidgetColors {
  bg: string;
  bgSecondary: string;
  border: string;
  error: string;
  errorBg: string;
  hairline: string;
  onPrimary: string;
  onPrimaryOverlay: string;
  onPrimarySoft: string;
  primary: string;
  primaryHover: string;
  shadow: string;
  shadowSoft: string;
  success: string;
  text: string;
  textMuted: string;
}

const DEFAULT_STATUS_COLOR = "#6b7280";
export const DEFAULT_PRIMARY_COLOR = "#6366f1";

const CHIP_COLOR = /^(?:#(?:[0-9a-f]{3}|[0-9a-f]{6})|[a-z]+)$/i;

export function chipColor(color: string | undefined): string {
  return color && CHIP_COLOR.test(color) ? color : DEFAULT_STATUS_COLOR;
}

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

export function createWidgetColors(
  primaryColor: string,
  isDark: boolean
): WidgetColors {
  const onPrimary = readableTextOn(primaryColor);
  const onPrimaryRgb = onPrimary === "#ffffff" ? "255 255 255" : "0 0 0";
  return {
    bg: isDark ? "#1a1a2e" : "#ffffff",
    bgSecondary: isDark ? "#16213e" : "#f8fafc",
    border: isDark ? "#334155" : "#e2e8f0",
    error: "#ef4444",
    errorBg: isDark ? "rgb(239 68 68 / 10%)" : "#fef2f2",
    hairline: isDark ? "rgb(255 255 255 / 10%)" : "rgb(0 0 0 / 10%)",
    onPrimary,
    onPrimaryOverlay: `rgb(${onPrimaryRgb} / 12%)`,
    onPrimarySoft: `rgb(${onPrimaryRgb} / 30%)`,
    primary: primaryColor,
    primaryHover: adjustBrightness(primaryColor, isDark ? 20 : -10),
    shadow: isDark ? "rgb(0 0 0 / 45%)" : "rgb(0 0 0 / 15%)",
    shadowSoft: isDark ? "rgb(0 0 0 / 35%)" : "rgb(0 0 0 / 6%)",
    success: "#22c55e",
    text: isDark ? "#e2e8f0" : "#1e293b",
    textMuted: isDark ? "#94a3b8" : "#64748b",
  };
}

function clampColorChannel(value: number): number {
  if (value < 1) {
    return 0;
  }
  if (value > 255) {
    return 255;
  }
  return value;
}

export function adjustBrightness(hex: string, percent: number): string {
  const num = Number.parseInt(hex.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  // biome-ignore lint/suspicious/noBitwiseOperators: intentional for RGB extraction
  const R = clampColorChannel((num >> 16) + amt);
  // biome-ignore lint/suspicious/noBitwiseOperators: intentional for RGB extraction
  const G = clampColorChannel(((num >> 8) & 0x00_ff) + amt);
  // biome-ignore lint/suspicious/noBitwiseOperators: intentional for RGB extraction
  const B = clampColorChannel((num & 0x00_00_ff) + amt);

  return `#${(0x1_00_00_00 + R * 0x1_00_00 + G * 0x1_00 + B).toString(16).slice(1)}`;
}
