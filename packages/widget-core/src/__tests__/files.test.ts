import { describe, expect, it } from "vitest";
import { addFiles } from "../dom/files";

const RULES = {
  kind: "a picture",
  most: 2,
  types: { "image/jpeg": "JPEG", "image/png": "PNG" },
};

const file = (name: string, type = "image/png", size = 1): File => {
  const made = new File(["x"], name, { type });
  Object.defineProperty(made, "size", { value: size });
  return made;
};

describe("addFiles", () => {
  it("keeps what can be sent and names what can’t", () => {
    const { error, files } = addFiles(
      [],
      [file("a.png"), file("b.txt", "text/plain")],
      RULES
    );
    expect(files.map(({ name }) => name)).toEqual(["a.png"]);
    expect(error).toBe("b.txt isn’t a picture. Use JPEG or PNG.");
  });

  it("refuses a file that is too large", () => {
    const large = file("huge.png", "image/png", 11 * 1024 * 1024);
    expect(addFiles([], [large], RULES)).toEqual({
      error: "huge.png is larger than 10 MB.",
      files: [],
    });
  });

  it("stops at the limit", () => {
    const { error, files } = addFiles(
      [file("a.png"), file("b.png")],
      [file("c.png")],
      RULES
    );
    expect(files).toHaveLength(2);
    expect(error).toBe("You can add up to 2 files.");
  });
});
