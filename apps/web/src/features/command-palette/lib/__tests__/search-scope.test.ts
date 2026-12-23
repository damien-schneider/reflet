import { describe, expect, it } from "vitest";
import {
  narrowTo,
  parseSearch,
} from "@/features/command-palette/lib/search-scope";

describe("what somebody types", () => {
  it("is searched everywhere without a word before a colon", () => {
    expect(parseSearch("  dark mode ")).toEqual({
      scope: null,
      text: "dark mode",
    });
  });

  it.each([
    ["inbox: slack", "conversations"],
    ["Feedback:slack", "requests"],
    ["people:  slack", "people"],
    ["releases: slack", "releases"],
    ["pages: slack", "pages"],
  ])("%s narrows to %s", (query, scope) => {
    expect(parseSearch(query)).toEqual({ scope, text: "slack" });
  });

  it("keeps a colon that belongs to the words", () => {
    expect(parseSearch("error: timeout")).toEqual({
      scope: null,
      text: "error: timeout",
    });
  });

  it("reads back what the narrow row writes", () => {
    expect(parseSearch(narrowTo("requests", "slack"))).toEqual({
      scope: "requests",
      text: "slack",
    });
  });
});
