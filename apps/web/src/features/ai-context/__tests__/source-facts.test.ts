import { expect, it } from "vitest";
import type { AiSource } from "@/features/ai-context/lib/source-facts";
import {
  isReading,
  shortUrl,
  sourceUrl,
} from "@/features/ai-context/lib/source-facts";
import { toId } from "@/lib/convex-helpers";

const source = (edits: Partial<AiSource>): AiSource => ({
  _id: toId("websiteReferences", "source"),
  status: "success",
  url: "https://acme.com",
  ...edits,
});

it("makes a full address of what was typed", () => {
  expect(sourceUrl(" acme.com/docs ")).toBe("https://acme.com/docs");
  expect(sourceUrl("http://acme.com")).toBe("http://acme.com/");
});

it.each(["", "acme", "mailto:ada@acme.com", "javascript:alert(1)"])(
  "does not take %j for a page",
  (text) => {
    expect(sourceUrl(text)).toBeNull();
  }
);

it("shows an address without the parts that never change", () => {
  expect(shortUrl("https://www.acme.com/docs")).toBe("acme.com/docs");
});

it("knows when a page is still being read", () => {
  expect(isReading(source({ status: "fetching" }))).toBe(true);
  expect(isReading(source({ status: "success" }))).toBe(false);
});
