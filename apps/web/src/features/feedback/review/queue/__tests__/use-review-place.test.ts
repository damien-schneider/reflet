import { describe, expect, it } from "vitest";
import { placeAt } from "@/features/feedback/review/queue/use-review-place";

describe("the address of the review", () => {
  it("does not go back to a request that J already went past", () => {
    const afterTwoSteps = {
      askedId: "dark",
      sentIds: ["export", "wiki"],
      wantedId: "wiki",
    };
    const halfway = placeAt("export", afterTwoSteps);
    expect(halfway.wantedId).toBe("wiki");
    expect(placeAt("wiki", halfway)).toEqual({
      askedId: "wiki",
      sentIds: [],
      wantedId: "wiki",
    });
  });

  it("follows somebody who comes from another page", () => {
    const place = { askedId: "dark", sentIds: [], wantedId: "dark" };
    expect(placeAt("export", place).wantedId).toBe("export");
    expect(placeAt(null, place).wantedId).toBeNull();
  });
});
