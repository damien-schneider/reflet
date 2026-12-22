import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DARK_GROUND, LIGHT_GROUND } from "@/lib/color-utils";
import { shorten } from "./og-theme";

describe("shorten", () => {
  it("leaves a text that fits alone", () => {
    expect(shorten("Start for free.", 20)).toBe("Start for free.");
  });

  it("keeps the whole sentences that fit", () => {
    expect(shorten("Start for free. Pro adds your own domain.", 30)).toBe(
      "Start for free."
    );
  });

  it("stops between two words when the first sentence is too long", () => {
    expect(shorten("Emails to the people who asked", 24)).toBe(
      "Emails to the people…"
    );
  });

  it("cuts one endless word", () => {
    expect(shorten("Donaudampfschiff", 8)).toBe("Donauda…");
  });
});

it("draws on the same page color as the theme", () => {
  const theme = readFileSync("src/styles/reflet-theme.css", "utf8");
  expect(theme).toContain(`--background: ${LIGHT_GROUND};`);
  expect(theme).toContain(`--background: ${DARK_GROUND};`);
});
