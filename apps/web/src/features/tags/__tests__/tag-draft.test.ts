import { describe, expect, it } from "vitest";
import { tag } from "@/features/feedback/testing/requests";
import { draftOf, freeColor, nameProblem } from "@/features/tags/tag-draft";

describe("a new tag", () => {
  it("takes a color nobody uses yet", () => {
    const used = freeColor([]);
    expect(used).not.toBe("gray");
    expect(freeColor([{ ...tag("t1", "Reports"), color: used }])).not.toBe(
      used
    );
  });

  it("starts empty and visible to everyone", () => {
    expect(draftOf(null, [])).toMatchObject({
      description: "",
      isPublic: true,
      name: "",
    });
  });
});

describe("a tag that is changed", () => {
  it("starts as it is, with who sees it", () => {
    const reports = { ...tag("t1", "Reports"), description: "Charts, exports" };
    expect(draftOf(reports, [reports])).toMatchObject({
      color: "blue",
      description: "Charts, exports",
      name: "Reports",
    });
  });
});

describe("the name of a tag", () => {
  const others = [tag("t1", "Reports")];

  it("has to be there and to be its own", () => {
    expect(nameProblem("  ", others)).toBe("Give the tag a name.");
    expect(nameProblem(" reports", others)).toBe(
      "There is a tag with this name already."
    );
    expect(nameProblem("Billing", others)).toBeNull();
  });
});
