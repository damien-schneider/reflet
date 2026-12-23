import { describe, expect, it } from "vitest";
import { closestInOrder } from "@/features/feedback/visit/closest-in-order";

const ORDER = ["a", "b", "c", "d"];
const without =
  (...gone: string[]) =>
  (item: string) =>
    !gone.includes(item);

describe("the closest item in an order", () => {
  it("is the item itself while it is there", () => {
    expect(closestInOrder(ORDER, "b", without())).toBe("b");
  });

  it("is the one that takes its place when it is gone", () => {
    expect(closestInOrder(ORDER, "b", without("b"))).toBe("c");
    expect(closestInOrder(ORDER, "b", without("b", "c"))).toBe("d");
  });

  it("is the one before when it was the last", () => {
    expect(closestInOrder(ORDER, "d", without("d"))).toBe("c");
    expect(closestInOrder(ORDER, "c", without("b", "c", "d"))).toBe("a");
  });

  it("is nothing when none is left", () => {
    expect(closestInOrder(ORDER, "a", without(...ORDER))).toBeUndefined();
  });

  it("does not guess for an item that was never in the order", () => {
    expect(closestInOrder(ORDER, "z", without("z"))).toBeUndefined();
  });
});
