import { contrastRatio, isHexColor, readableTextOn } from "./contrast";
import { DARK_PALETTE, LIGHT_PALETTE } from "./palette";
import type { WidgetTheme } from "./theme-css";
import { accentOn } from "./theme-css";

const VISIBLE_RING = 3;

/**
 * The accent as inline variables, for React components that take any CSS color
 * and live in the page. With "auto" the surface is not known, so a color only
 * makes the focus ring when it shows on both.
 */
export const accentStyle = (
  theme: WidgetTheme,
  color?: string | null
): Record<`--${string}`, string> => {
  if (!color) {
    return {};
  }
  if (!isHexColor(color)) {
    return { "--rf-action": color, "--rf-action-text": readableTextOn(color) };
  }
  const solid = {
    "--rf-action": color,
    "--rf-action-text": readableTextOn(color),
  };
  if (theme !== "auto") {
    const accent = accentOn(
      theme === "dark" ? DARK_PALETTE : LIGHT_PALETTE,
      color
    );
    return { ...solid, "--rf-edge": accent.edge, "--rf-ring": accent.ring };
  }
  const isVisible = [LIGHT_PALETTE, DARK_PALETTE].every(
    ({ surface }) => contrastRatio(color, surface) >= VISIBLE_RING
  );
  return isVisible ? { ...solid, "--rf-ring": color } : solid;
};
