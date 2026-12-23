import { readFileSync } from "node:fs";
import { OG_COLORS } from "@app/api/og/og-theme";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color-utils";

/** WCAG 2.2: 1.4.3 for text, 1.4.11 for what shows where a control is. */
const TEXT = 4.5;
const CONTROL = 3;

const THEME = readFileSync("src/styles/reflet-theme.css", "utf8");
const TOKEN = /--([\w-]+):\s*([^;]+);/g;
const ALPHA = /\/ ([\d.]+)\)/;

type Tokens = Record<string, string>;

/** The declarations of the first rule whose selector ends with `selector`. */
const rule = (selector: string): Tokens => {
  const start = THEME.indexOf(`${selector} {`);
  const body = THEME.slice(start, THEME.indexOf("\n}", start));
  return Object.fromEntries(
    [...body.matchAll(TOKEN)].map(([, name = "", value = ""]) => [name, value])
  );
};

const LIGHT = rule(':root[data-theme="reflet"] [data-skin]');
const DARK = {
  ...LIGHT,
  ...rule(':root[data-theme="reflet"] .dark[data-skin][data-skin]'),
};
const THEMES: Record<string, Tokens> = {
  dark: DARK,
  graphite: { ...DARK, ...rule('[data-surface="graphite"]') },
  ink: { ...DARK, ...rule('[data-surface="ink"]') },
  light: LIGHT,
};

const channels = (hex: string): number[] =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));

/** What a translucent tone makes of the surface under it. */
const tinted = (tokens: Tokens, surface: string, tint: string): string => {
  const ground = tokens[surface] ?? "";
  const alpha = Number(ALPHA.exec(tokens[tint] ?? "")?.[1] ?? 0);
  const tone = (tokens.tone ?? "").split(" ").map(Number);
  const mixed = channels(ground).map((channel, index) =>
    Math.round((tone[index] ?? 0) * alpha + channel * (1 - alpha))
  );
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
};

const ratio = (
  tokens: Tokens,
  name: string,
  [surface, tint]: readonly [string, string]
) => contrastRatio(tokens[name] ?? "", tinted(tokens, surface, tint));

const TINTS = ["none", "well", "hover", "pill", "selected"];
const on = (surface: string, tints: readonly string[] = TINTS) =>
  tints.map((tint) => [surface, tint] as const);

const PAGE = [...on("background"), ...on("card", ["none", "well", "hover"])];
const APP = [...on("background"), ...on("card"), ...on("side")];

const GROUNDS: Record<string, readonly (readonly [string, string])[]> = {
  dark: [...APP, ...on("popover", ["none", "well", "hover", "pill"])],
  graphite: PAGE,
  ink: PAGE,
  light: APP,
};

const TEXT_TOKENS = ["foreground", "prose", "muted-foreground"];

describe.each(Object.entries(THEMES))("the %s theme", (name, tokens) => {
  const grounds = GROUNDS[name] ?? [];

  it.each(TEXT_TOKENS)("keeps %s readable on every surface", (token) => {
    const worst = Math.min(
      ...grounds.map((ground) => ratio(tokens, token, ground))
    );
    expect(worst).toBeGreaterThanOrEqual(TEXT);
  });

  it("shows where a switch or a checkbox is on every surface", () => {
    const worst = Math.min(
      ...grounds.map((ground) => ratio(tokens, "control-boundary", ground))
    );
    expect(worst).toBeGreaterThanOrEqual(CONTROL);
  });
});

/** Bars and dots that carry a number, on the page and on their own track. */
describe.each(["dark", "light"])("the marks of the %s theme", (name) => {
  const tokens = THEMES[name] ?? {};
  const grounds = [
    ...on("background", ["none", "pill"]),
    ...on("card", ["none"]),
  ];

  it.each(["mark-neutral", "mark-slow", "mark-soft"])("shows %s", (token) => {
    const color = tokens[token] === "var(--slow)" ? "slow" : token;
    const worst = Math.min(
      ...grounds.map((ground) => ratio(tokens, color, ground))
    );
    expect(worst).toBeGreaterThanOrEqual(CONTROL);
  });
});

/** Emails, images and widgets cannot read our CSS, so they write it out. */
describe("the copies of the theme", () => {
  const EMAIL = readFileSync(
    "../../packages/email/src/layout/styles.ts",
    "utf8"
  );
  const WIDGET = readFileSync(
    "../../packages/widget-core/src/theme/palette.ts",
    "utf8"
  );
  const muted = [LIGHT, DARK].map((tokens) => tokens["muted-foreground"] ?? "");

  it("writes secondary text in the color of the theme", () => {
    expect(OG_COLORS.muted).toBe(muted[0]);
    for (const color of muted) {
      expect(EMAIL.toLowerCase()).toContain(color);
      expect(WIDGET).toContain(`muted: "${color}"`);
    }
  });
});
