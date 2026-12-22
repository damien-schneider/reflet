import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import {
  interLatin,
  interLatinExt,
} from "@/features/portal-settings/lib/portal-fonts";
import type { Accent } from "@/lib/color-utils";
import { tenantAccent } from "@/lib/color-utils";

export type PortalAppearance = PublicOrganization["portal"];
export type PortalFont = PortalAppearance["font"];

export const PORTAL_FONTS = [
  { label: "Instrument Sans", value: "instrument_sans" },
  { label: "Inter", value: "inter" },
  { label: "System", value: "system" },
  { label: "Serif", value: "serif" },
  { label: "Mono", value: "mono" },
] as const satisfies readonly { label: string; value: PortalFont }[];

const FONT_FAMILY: Record<PortalFont, string> = {
  instrument_sans:
    "var(--font-instrument-sans), ui-sans-serif, system-ui, sans-serif",
  inter: `${interLatin.style.fontFamily}, ${interLatinExt.style.fontFamily}, ui-sans-serif, system-ui, sans-serif`,
  mono: "var(--font-geist-mono), ui-monospace, SFMono-Regular, monospace",
  serif: 'ui-serif, Georgia, "Times New Roman", serif',
  system: "ui-sans-serif, system-ui, sans-serif",
};

/** What lies behind the header of a portal. An image comes on top, as a background. */
export const COVER_CLASS: Record<PortalAppearance["cover"], string> = {
  cream:
    "bg-[color-mix(in_oklab,var(--cream)_60%,var(--background))] dark:bg-[color-mix(in_oklab,var(--cream)_18%,var(--background))]",
  image: "bg-hover bg-cover bg-center",
  none: "",
  pill: "bg-pill",
};

/** The theme's own corners, in pixels, at the default setting. */
const DEFAULT_CORNERS = 14;
const RADIUS_TOKENS = {
  "--radius": 12,
  "--radius-2xl": 24,
  "--radius-control": 12,
  "--radius-field": 12,
  "--radius-lg": 12,
  "--radius-md": 10,
  "--radius-panel": 16,
  "--radius-popup-item": 8,
  "--radius-scene": 24,
  "--radius-sm": 8,
  "--radius-xl": 16,
} as const;

const cornerVars = (corners: number): CssVars =>
  Object.fromEntries(
    Object.entries(RADIUS_TOKENS).map(([token, pixels]) => [
      token,
      `${(pixels * corners) / DEFAULT_CORNERS}px`,
    ])
  );

/** What the button color field holds until a workspace picks its own. */
export const PORTAL_BUTTON_COLOR = "#3c3c30";

type CssVars = Record<`--${string}`, string>;

/** Moves the tokens every shared control reads, so nothing else has to know. */
const accentVars = (accent: Accent | null): CssVars =>
  accent
    ? {
        "--highlight": `color-mix(in oklab, ${accent.background} 16%, var(--background))`,
        "--primary": accent.background,
        "--primary-foreground": accent.text,
      }
    : {};

/**
 * What a portal's settings mean in CSS. `--portal-spacing` is the gap between
 * and inside rows; everything else moves a token the shared components read.
 */
export const portalLookVars = ({
  portal,
}: Pick<PublicOrganization, "portal">): CssVars => {
  const fontFamily = FONT_FAMILY[portal.font];
  return {
    ...cornerVars(portal.corners),
    "--font-display": fontFamily,
    "--font-sans": fontFamily,
    "--portal-spacing": `${portal.spacing}px`,
  };
};

const rule = (selector: string, vars: CssVars): string =>
  `${selector}{${Object.entries(vars)
    .map(([token, value]) => `${token}:${value}`)
    .join(";")}}`;

/** Outweighs the theme, which sets the same tokens on the same element. */
const ROOT = ':root:root[data-theme="reflet"][data-skin]';

/**
 * The look of one portal, for the whole document: menus and dialogs open
 * outside the page and have to wear it too. Every value is either ours or a
 * parsed number or color, so nothing a workspace typed ends up in the sheet.
 */
export const portalLookCss = (
  org: Pick<PublicOrganization, "portal" | "primaryColor">
): string => {
  const { dark, light } = tenantAccent(org.primaryColor);
  return [
    rule(ROOT, portalLookVars(org)),
    rule(`${ROOT}:not(.dark)`, accentVars(light)),
    rule(`${ROOT}.dark`, accentVars(dark)),
  ].join("");
};
