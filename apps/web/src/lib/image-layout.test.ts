import { describe, expect, it } from "vitest";
import { readImageLayout, withImageLayout } from "@/lib/image-layout";

const SRC = "https://cdn.example.com/a.png";

describe("how an image stands in a text", () => {
  it("travels in the address, which stays a normal one", () => {
    const address = withImageLayout(SRC, { align: "left", width: 250 });
    expect(address).toBe(`${SRC}#align=left&width=250`);
    expect(readImageLayout(address)).toEqual({
      align: "left",
      src: SRC,
      width: 250,
    });
  });

  it("adds nothing to an image nobody changed", () => {
    expect(withImageLayout(SRC, { align: "center", width: null })).toBe(SRC);
    expect(readImageLayout(SRC)).toEqual({
      align: "center",
      src: SRC,
      width: null,
    });
  });

  it("leaves a fragment alone that says something else", () => {
    const address = `${SRC}#page=2`;
    expect(readImageLayout(address)).toEqual({
      align: "center",
      src: address,
      width: null,
    });
  });

  it("ignores a side or a width that makes no sense", () => {
    expect(readImageLayout(`${SRC}#align=up&width=-4`)).toEqual({
      align: "center",
      src: SRC,
      width: null,
    });
  });
});
