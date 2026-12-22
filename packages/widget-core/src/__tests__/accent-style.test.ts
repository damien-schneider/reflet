import { describe, expect, it } from "vitest";
import { accentStyle } from "../theme/accent-style";

describe("the accent of a component that renders in the page", () => {
  it("says nothing without a color, so the shared one stays", () => {
    expect(accentStyle("light", undefined)).toEqual({});
  });

  it("keeps the text on a workspace color readable", () => {
    const pale = accentStyle("light", "#ffee88");
    const deep = accentStyle("light", "#1e3a5f");

    expect(pale["--rf-action"]).toBe("#ffee88");
    expect(pale["--rf-action-text"]).not.toBe(deep["--rf-action-text"]);
  });
});
