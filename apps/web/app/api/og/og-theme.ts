import { LIGHT_GROUND } from "@/lib/color-utils";

/** The light theme of `reflet-theme.css`, for images drawn without CSS. */
export const OG_COLORS = {
  brand: "#59724b",
  brandText: "#4c6340",
  cream: "#f9f9e1",
  graphite: "#3c3c30",
  ground: LIGHT_GROUND,
  muted: "#61625a",
  prose: "#4a4b44",
  title: "#3c3c30",
} as const;

export const OG_SIZE = { height: 630, width: 1200 } as const;

/** Whole sentences while they fit, else whole words and an ellipsis. */
export function shorten(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  const sentences = text.slice(0, max).lastIndexOf(". ") + 1;
  if (sentences > 0) {
    return text.slice(0, sentences);
  }
  const start = text.slice(0, max);
  const lastSpace = start.lastIndexOf(" ");
  return `${start.slice(0, lastSpace > 0 ? lastSpace : max - 1).trimEnd()}…`;
}
