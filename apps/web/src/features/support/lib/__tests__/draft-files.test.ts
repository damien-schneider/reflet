import { describe, expect, it } from "vitest";
import {
  needsNewUpload,
  selectFiles,
} from "@/features/support/lib/draft-files";

const file = (name: string, type: string, size = 10) => {
  const made = new File(["x"], name, { type });
  Object.defineProperty(made, "size", { value: size });
  return made;
};

const PDF = file("invoice.pdf", "application/pdf");

describe("selectFiles", () => {
  it("takes what the server takes", () => {
    expect(selectFiles([PDF, file("a.png", "image/png")], 0)).toEqual({
      accepted: [PDF, expect.any(File)],
      problem: null,
    });
  });

  it("keeps the good files and says why others stayed out", () => {
    const zip = file("logs.zip", "application/zip");
    expect(selectFiles([PDF, zip], 0)).toEqual({
      accepted: [PDF],
      problem: "Attach PNG, JPEG, WebP, GIF or PDF files.",
    });
    const huge = file("scan.pdf", "application/pdf", 11 * 1024 * 1024);
    expect(selectFiles([PDF, huge], 0).problem).toBe(
      "Files can be up to 10 MB each."
    );
  });

  it("stops at ten files, counting the ones already there", () => {
    const { accepted, problem } = selectFiles([PDF, PDF, PDF], 8);
    expect(accepted).toHaveLength(2);
    expect(problem).toBe("Attach up to 10 files to a message.");
  });
});

it("uploads again what failed or waited too long", () => {
  const minutes = (count: number) => count * 60 * 1000;
  expect(needsNewUpload({ startedAt: 0, state: "ready" }, minutes(5))).toBe(
    false
  );
  expect(needsNewUpload({ startedAt: 0, state: "ready" }, minutes(26))).toBe(
    true
  );
  expect(needsNewUpload({ startedAt: 0, state: "failed" }, 0)).toBe(true);
});
