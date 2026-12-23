import { describe, expect, it } from "vitest";
import type { NextVersions } from "@/features/changelog/lib/editor/versions";
import { numberingOf } from "@/features/changelog/lib/editor/versions";

const VERSIONS: NextVersions = {
  autoVersioning: true,
  current: "4.1",
  defaultIncrement: "minor",
  major: "v5.0.0",
  minor: "v4.2.0",
  patch: "v4.1.1",
};

const versions = (
  fields: Partial<Pick<NextVersions, "autoVersioning" | "current">> = {}
): NextVersions => ({ ...VERSIONS, ...fields });

const numbersOf = (...input: Parameters<typeof numberingOf>) =>
  numberingOf(...input).steps.map(({ version }) => version);

describe("numberingOf", () => {
  it("writes the next version like the last one", () => {
    expect(numbersOf(versions(), undefined)).toEqual(["4.1.1", "4.2", "5.0"]);
    expect(numbersOf(versions({ current: "v4.1.0" }), undefined)).toEqual([
      "v4.1.1",
      "v4.2.0",
      "v5.0.0",
    ]);
  });

  it("starts with a v until there is a release to read it off", () => {
    expect(numberingOf(versions({ current: null }), undefined).prefix).toBe(
      "v"
    );
  });

  it("puts what the workspace chose before the number", () => {
    expect(numberingOf(versions(), "app-").suggested).toBe("app-4.2");
    expect(numberingOf(versions({ current: "v4.1.0" }), "").suggested).toBe(
      "4.2.0"
    );
  });

  it("suggests nothing when Reflet does not count", () => {
    expect(
      numberingOf(versions({ autoVersioning: false }), undefined).suggested
    ).toBe("");
    expect(numberingOf(undefined, undefined).suggested).toBe("");
  });
});
