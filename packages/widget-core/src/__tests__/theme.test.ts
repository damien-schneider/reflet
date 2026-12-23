import { describe, expect, it } from "vitest";
import { FIELDS_CSS } from "../theme/base-css";
import { contrastRatio, readableTextOn } from "../theme/contrast";
import { DARK_PALETTE, LIGHT_PALETTE } from "../theme/palette";
import { accentOn, themeCss } from "../theme/theme-css";

const READABLE = 4.5;
const VISIBLE = 3;

const BRANDS = [
  "#fff9c4",
  "#00ff66",
  "#ff0000",
  "#0b1d5b",
  "#101010",
  "#777777",
  "#fff",
];

describe.each([
  ["light", LIGHT_PALETTE],
  ["dark", DARK_PALETTE],
])("the %s palette", (_name, palette) => {
  it("keeps every text color readable on the widget", () => {
    for (const key of [
      "ink",
      "title",
      "body",
      "muted",
      "error",
      "ochre",
      "oliveText",
    ] as const) {
      expect(contrastRatio(palette[key], palette.surface)).toBeGreaterThan(
        READABLE
      );
    }
    expect(contrastRatio(palette.actionText, palette.action)).toBeGreaterThan(
      READABLE
    );
  });

  it.each(BRANDS)(
    "stays readable and visible with the brand color %s",
    (color) => {
      const accent = accentOn(palette, color);

      expect(accent.action).toBe(color);
      expect(contrastRatio(accent.actionText, color)).toBeGreaterThan(READABLE);
      expect(contrastRatio(accent.ring, palette.surface)).toBeGreaterThan(
        VISIBLE
      );
    }
  );
});

describe("a workspace color", () => {
  it("gets an edge when it would melt into the widget", () => {
    expect(accentOn(LIGHT_PALETTE, "#fff9c4").edge).not.toBe("transparent");
    expect(accentOn(DARK_PALETTE, "#59724b").edge).toBe("transparent");
    expect(accentOn(DARK_PALETTE, "#292a26").edge).not.toBe("transparent");
    expect(accentOn(LIGHT_PALETTE, "#0b1d5b").edge).toBe("transparent");
  });

  it("falls back to graphite when it is missing or not a color", () => {
    for (const color of [undefined, null, "", "red;}body{display:none"]) {
      expect(accentOn(LIGHT_PALETTE, color)).toMatchObject({
        action: "#3c3c30",
        actionText: "#f9f9e1",
      });
    }
  });

  it("picks black or white text by contrast", () => {
    expect(readableTextOn("#ffe04a")).toBe("#000000");
    expect(readableTextOn("#1b1b52")).toBe("#ffffff");
    expect(readableTextOn("rebeccapurple")).toBe("#ffffff");
  });
});

describe("the theme", () => {
  it("follows the visitor’s system only when asked to", () => {
    expect(themeCss({ theme: "auto" })).toContain("prefers-color-scheme:dark");
    expect(themeCss({ theme: "dark" })).not.toContain("@media");
    expect(themeCss({ theme: "dark" })).toContain("--rf-surface:#292a24");
    expect(themeCss({ theme: "light" })).toContain("--rf-olive-text:#4c6340");
  });
});

describe("the fields", () => {
  it("keep letters on touch that iOS does not zoom into, whatever a widget asks for", () => {
    expect(FIELDS_CSS).toContain(
      "@media (pointer:coarse){input,select,textarea{font-size:16px!important}}"
    );
  });
});
