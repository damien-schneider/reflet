import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PageToaster } from "@/components/state/page-toaster";

const DOCK = /#([\w-]+)/g;

const pages = readdirSync("src", { recursive: true, withFileTypes: true })
  .filter(({ name }) => name.endsWith(".tsx") && !name.includes(".test."))
  .map(({ name, parentPath }) => readFileSync(join(parentPath, name), "utf8"));

/** A dock that loses its id would lie under every toast again. */
it("keeps clear of docks that are there", () => {
  render(<PageToaster />);
  const { className } = screen.getByRole("region", { name: /Notifications/ });
  const docks = new Set(
    [...className.matchAll(DOCK)].map(([, id = ""]) => id).toSorted()
  );
  expect([...docks]).toEqual([
    "comment-dock",
    "cookie-question",
    "phone-bar",
    "reply-dock",
  ]);
  for (const id of docks) {
    expect(
      pages.some((page) => page.includes(`id="${id}"`)),
      id
    ).toBe(true);
  }
});
