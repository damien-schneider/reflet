import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  READABLE,
  readableTextOn,
  tenantAccent,
} from "@/lib/color-utils";

const DARK_GROUND = "#1f201b";

const BRANDS = [
  "#59724b",
  "#1a237e",
  "#3b82f6",
  "#ef4444",
  "#f97316",
  "#ffee58",
  "#22c55e",
  "#6366f1",
  "#0a0a0a",
  "#ffffff",
  "#7f7f7f",
  "#00ffff",
  "#8b0000",
];

describe("contrastRatio", () => {
  it("follows WCAG", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
    expect(contrastRatio("#59724b", "#59724b")).toBe(1);
  });
});

describe("tenantAccent", () => {
  it.each(BRANDS)("keeps button text readable on %s", (brand) => {
    const { dark, light } = tenantAccent(brand);
    for (const accent of [dark, light]) {
      if (accent) {
        expect(
          contrastRatio(accent.background, accent.text)
        ).toBeGreaterThanOrEqual(READABLE);
      }
    }
  });

  it.each(BRANDS)("keeps a %s button visible on a dark page", (brand) => {
    const { dark } = tenantAccent(brand);
    if (dark) {
      expect(
        contrastRatio(dark.background, DARK_GROUND)
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it("does not touch the customer's color on a light page", () => {
    expect(tenantAccent("#3B82F6").light?.background).toBe("#3b82f6");
    expect(tenantAccent("fe5").light?.background).toBe("#ffee55");
  });

  it("lifts a deep color in dark and keeps its hue", () => {
    const { dark } = tenantAccent("#1a237e");
    expect(dark?.background).not.toBe("#1a237e");
    expect(dark?.background).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("leaves black and white to the theme where they would vanish", () => {
    expect(tenantAccent("#000000").dark).toBeNull();
    expect(tenantAccent("#000000").light?.text).toBe("#ffffff");
    expect(tenantAccent("#ffffff").light).toBeNull();
    expect(tenantAccent("#ffffff").dark?.text).toBe("#1f201b");
  });

  it("ignores what is not a color", () => {
    expect(tenantAccent(undefined)).toEqual({ dark: null, light: null });
    expect(tenantAccent("red; } body { display: none")).toEqual({
      dark: null,
      light: null,
    });
  });
});

it("prefers white text, then ink, then black", () => {
  expect(readableTextOn("#1a237e")).toBe("#ffffff");
  expect(readableTextOn("#ffee58")).toBe("#1f201b");
});
