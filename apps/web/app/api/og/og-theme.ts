/** The light theme of `reflet-theme.css`, for images drawn without CSS. */
export const OG_COLORS = {
  brand: "#59724b",
  brandText: "#4c6340",
  cream: "#f9f9e1",
  graphite: "#3c3c30",
  ground: "#f5f5f2",
  muted: "#6e6f67",
  prose: "#4a4b44",
  title: "#3c3c30",
} as const;

export const OG_SIZE = { height: 630, width: 1200 } as const;

export function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
