/**
 * The one place that names a widget color. Values are those of
 * apps/web/src/styles/reflet-theme.css, written out because a widget runs on a
 * page that has none of our stylesheets.
 */
export interface Palette {
  action: string;
  actionText: string;
  /** The widget itself. Everything else is measured against it. */
  body: string;
  error: string;
  faint: string;
  hover: string;
  ink: string;
  line: string;
  muted: string;
  ochre: string;
  olive: string;
  oliveText: string;
  onOlive: string;
  pill: string;
  selected: string;
  shadow: string;
  surface: string;
  title: string;
  well: string;
}

export const LIGHT_PALETTE: Palette = {
  action: "#3c3c30",
  actionText: "#f9f9e1",
  body: "#4a4b44",
  error: "#a8432f",
  faint: "#a3a49c",
  hover: "rgb(98 84 27 / .06)",
  ink: "#2c2d27",
  line: "rgb(98 84 27 / .13)",
  muted: "#61625a",
  ochre: "#8c6a1c",
  olive: "#59724b",
  oliveText: "#4c6340",
  onOlive: "#f9f9e1",
  pill: "rgb(98 84 27 / .09)",
  selected: "rgb(98 84 27 / .115)",
  shadow: "0 0 1px rgb(44 45 39 / .16),0 12px 40px rgb(31 29 20 / .15)",
  surface: "#ffffff",
  title: "#3c3c30",
  well: "rgb(98 84 27 / .07)",
};

export const DARK_PALETTE: Palette = {
  action: "#f9f9e1",
  actionText: "#2c2d27",
  body: "#cdccc0",
  error: "#e89782",
  faint: "#73746a",
  hover: "rgb(255 252 228 / .06)",
  ink: "#ecebe0",
  line: "rgb(255 252 228 / .11)",
  muted: "#b4b5a8",
  ochre: "#d6ad5c",
  olive: "#8aa67a",
  oliveText: "#a9c398",
  onOlive: "#1f201b",
  pill: "rgb(255 252 228 / .09)",
  selected: "rgb(255 252 228 / .12)",
  shadow: "0 0 0 1px rgb(255 252 228 / .07),0 12px 40px rgb(0 0 0 / .45)",
  surface: "#292a24",
  title: "#f6f5e6",
  well: "rgb(255 252 228 / .055)",
};
