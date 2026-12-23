import { describe, expect, it } from "vitest";
import { countOf, countText, wordFor } from "./count-words";

describe("the words for a count", () => {
  it("says one thing in the singular", () => {
    expect(countOf(1, "reply", "replies")).toBe("1 reply");
    expect(countOf(0, "reply", "replies")).toBe("0 replies");
    expect(countOf(2, "reply", "replies")).toBe("2 replies");
  });

  it("adds an s to a noun that takes one", () => {
    expect(countOf(1, "request")).toBe("1 request");
    expect(countOf(2, "request")).toBe("2 requests");
  });

  it("separates thousands", () => {
    expect(countText(12_345)).toBe("12,345");
    expect(countOf(1234, "vote")).toBe("1,234 votes");
  });

  it("says when there are more than were counted", () => {
    expect(countText({ count: 3000, isPartial: true })).toBe("3,000+");
    expect(countOf({ count: 3000, isPartial: true }, "person", "people")).toBe(
      "3,000+ people"
    );
    expect(countOf({ count: 1, isPartial: false }, "vote")).toBe("1 vote");
  });

  it("makes a verb agree with its count", () => {
    expect(wordFor(1, "gets", "get")).toBe("gets");
    expect(wordFor(0, "gets", "get")).toBe("get");
    expect(wordFor({ count: 7, isPartial: true }, "gets", "get")).toBe("get");
  });
});
