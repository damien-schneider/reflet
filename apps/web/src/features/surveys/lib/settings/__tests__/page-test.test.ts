import { describe, expect, it } from "vitest";
import { testPage } from "@/features/surveys/lib/settings/page-test";

describe("testPage", () => {
  it.each([
    ["https://acme.com/pricing", "match"],
    ["https://acme.com/blog", "miss"],
    ["acme.com/pricing", "unclear"],
  ])("says whether the survey shows on %s", (address, outcome) => {
    expect(testPage("/pricing", address)?.outcome).toBe(outcome);
  });

  it("says nothing before an address is typed", () => {
    expect(testPage("/pricing", "  ")).toBeNull();
  });
});
