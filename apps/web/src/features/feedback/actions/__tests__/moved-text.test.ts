import { describe, expect, it } from "vitest";
import { movedText } from "@/features/feedback/actions/moved-text";

const shipped = { name: "Shipped" };
const sofia = { name: "Sofia Klein" };

describe("the toast after a move", () => {
  it("only says where to when nobody hears about it", () => {
    expect(movedText(shipped, [null])).toBe("Moved to Shipped");
    expect(movedText(shipped, [null, null])).toBe(
      "2 requests moved to Shipped"
    );
  });

  it("names who hears", () => {
    expect(movedText(shipped, [sofia])).toBe(
      "Moved to Shipped. Sofia Klein gets a notification."
    );
    expect(movedText(shipped, [{ name: null }])).toBe(
      "Moved to Shipped. The author gets a notification."
    );
    expect(movedText(shipped, [sofia, { name: null }, null])).toBe(
      "3 requests moved to Shipped. 2 people get a notification."
    );
  });
});
