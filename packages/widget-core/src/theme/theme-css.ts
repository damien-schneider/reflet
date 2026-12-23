import { contrastRatio, isHexColor, readableTextOn } from "./contrast";
import type { Palette } from "./palette";
import { DARK_PALETTE, LIGHT_PALETTE } from "./palette";

export type WidgetTheme = "auto" | "dark" | "light";

const VISIBLE_RING = 3;
const VISIBLE_EDGE = 1.6;

export interface Accent {
  action: string;
  actionText: string;
  /** Around a button whose color is too close to the widget's to be seen. */
  edge: string;
  ring: string;
}

/**
 * Where a workspace's own color goes: solid buttons and the focus ring, with
 * text that stays readable on it. Everything else keeps the neutral ink, so a
 * pale or a loud brand never costs legibility.
 */
export const accentOn = (palette: Palette, color?: string | null): Accent => {
  if (!isHexColor(color)) {
    return {
      action: palette.action,
      actionText: palette.actionText,
      edge: "transparent",
      ring: palette.action,
    };
  }
  const contrast = contrastRatio(color, palette.surface);
  return {
    action: color,
    actionText: readableTextOn(color),
    edge: contrast < VISIBLE_EDGE ? palette.faint : "transparent",
    ring: contrast < VISIBLE_RING ? palette.action : color,
  };
};

const CAPITAL = /[A-Z]/g;

const variableName = (key: string): string =>
  `--rf-${key.replace(CAPITAL, (letter) => `-${letter.toLowerCase()}`)}`;

const declarations = (palette: Palette, color?: string | null): string => {
  const values = { ...palette, ...accentOn(palette, color) };
  return [
    // Important, because the host resets itself with an important `all`.
    `color-scheme:${palette === DARK_PALETTE ? "dark" : "light"}!important`,
    ...Object.entries(values).map(
      ([key, value]) => `${variableName(key)}:${value}`
    ),
  ].join(";");
};

interface ThemeOptions {
  color?: string | null;
  /** What carries the variables. */
  selector?: string;
  theme: WidgetTheme;
}

/** The colors as CSS variables. "auto" follows the visitor's system as it changes. */
export const themeCss = ({
  color,
  selector = ":host",
  theme,
}: ThemeOptions): string => {
  const block = (palette: Palette) =>
    `${selector}{${declarations(palette, color)}}`;
  if (theme !== "auto") {
    return block(theme === "dark" ? DARK_PALETTE : LIGHT_PALETTE);
  }
  return `${block(LIGHT_PALETTE)}@media (prefers-color-scheme:dark){${block(DARK_PALETTE)}}`;
};
