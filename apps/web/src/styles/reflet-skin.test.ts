import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string): string => readFileSync(path, "utf8");

const THEME = read("src/styles/reflet-theme.css");
const FIELDS = read("src/styles/reflet-skin-fields.css");
const POPUPS = read("src/styles/reflet-skin-popups.css");
const EDITORS = read("src/components/ui/tiptap/styles.css");

const COARSE = "@media (pointer: coarse)";
const AT_LEAST_16 = /font-size: max\([\d.]+rem, var\(--text-input-min\)\);/;

/** From the first `start` to the end of its rule. */
const ruleOf = (css: string, start: string): string => {
  const from = css.indexOf(start);
  return from < 0 ? "" : css.slice(from, css.indexOf("}", from));
};

const sourcesIn = (folder: string): string[] =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".tsx"))
    .map((entry) => join(entry.parentPath, entry.name));

describe("the skin on a touch screen", () => {
  it("types at 16px or more, so iOS does not zoom the page in", () => {
    const coarse = THEME.slice(THEME.lastIndexOf(COARSE));
    expect(coarse).toContain("--text-input-min: 16px;");
  });

  it("keeps the search line of every picker at that size", () => {
    const line = ruleOf(FIELDS, '"command"][data-slot="input-wrapper"]');
    expect(line).toContain("--text-body: var(--text-input-min);");
  });

  it.each([
    ["the editor of a page", ".tiptap-markdown-editor {"],
    ["the description of a request", ".tiptap-minimal-editor {"],
  ])("keeps %s at that size", (_, start) => {
    expect(ruleOf(EDITORS, start)).toMatch(AT_LEAST_16);
  });

  it("gives every row of a menu the height of a thumb, in one place", () => {
    expect(ruleOf(POPUPS, COARSE)).toContain(
      "--cui-popup-item-min-height: var(--touch-target);"
    );
    const byHand = ["app", "src"]
      .flatMap(sourcesIn)
      .filter((path) => read(path).includes("--cui-popup-item-min-height"));
    expect(byHand).toEqual([]);
  });
});
