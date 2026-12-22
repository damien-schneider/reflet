export type WidgetMode = "card" | "popup" | "trigger";
export type WidgetPosition = "bottom-left" | "bottom-right";
export type WidgetTheme = "auto" | "dark" | "light";

/** How the What’s new widget appears in a product. */
export interface WidgetLook {
  mode: WidgetMode;
  position: WidgetPosition;
  primaryColor: string;
  theme: WidgetTheme;
}

export const MODES = [
  {
    how: "Sits in the corner until somebody has read what is new.",
    label: "Card",
    value: "card",
  },
  {
    how: "Opens over the page when there is something new.",
    label: "Window",
    value: "popup",
  },
  {
    how: "Opens from a button of yours, with the number of new releases on it.",
    label: "Button",
    value: "trigger",
  },
] as const satisfies readonly {
  how: string;
  label: string;
  value: WidgetMode;
}[];

export const POSITIONS = [
  { label: "Bottom right", value: "bottom-right" },
  { label: "Bottom left", value: "bottom-left" },
] as const satisfies readonly { label: string; value: WidgetPosition }[];

export const THEMES = [
  { label: "Like the visitor’s device", value: "auto" },
  { label: "Always light", value: "light" },
  { label: "Always dark", value: "dark" },
] as const satisfies readonly { label: string; value: WidgetTheme }[];
