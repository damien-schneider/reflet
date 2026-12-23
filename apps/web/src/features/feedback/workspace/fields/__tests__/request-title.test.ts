import { describe, expect, it } from "vitest";
import {
  titleProblem,
  titleTooLong,
} from "@/features/feedback/workspace/fields/request-title";

describe("the title of a request", () => {
  it("says something", () => {
    expect(titleProblem("   ")).toBe("Say in a few words what people need.");
    expect(titleProblem("Dark mode")).toBeNull();
  });

  it("fits, without the spaces around it", () => {
    expect(titleProblem("a".repeat(103))).toBe(
      "The title is 3 characters too long."
    );
    expect(titleProblem(` ${"a".repeat(100)} `)).toBeNull();
  });

  it("is not missing yet while nothing is typed", () => {
    expect(titleTooLong("")).toBeNull();
  });
});
