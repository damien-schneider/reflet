import { describe, expect, it } from "vitest";
import { parseBlocks } from "@/components/written/blocks";
import { parseInline } from "@/components/written/inline";
import { isSafeHref } from "@/components/written/safe-href";

const text = (value: string) => ({ kind: "text", text: value });
const paragraph = (value: string) => ({ kind: "paragraph", text: value });

describe("parseBlocks", () => {
  it("reads a release the way the editor writes it", () => {
    const blocks = parseBlocks(
      [
        "# Dark mode",
        "",
        "Open Settings,",
        "then Appearance.",
        "",
        "- Light",
        "- Dark",
        "  - at night",
        "",
        "1. One",
        "2. Two",
        "",
        "> Finally",
        "",
        "---",
        "```ts",
        "# not a heading",
        "```",
      ].join("\n")
    );
    expect(blocks).toEqual([
      { kind: "heading", level: 1, text: "Dark mode" },
      paragraph("Open Settings,\nthen Appearance."),
      {
        isOrdered: false,
        items: [
          [paragraph("Light")],
          [
            paragraph("Dark"),
            {
              isOrdered: false,
              items: [[paragraph("at night")]],
              kind: "list",
              start: 1,
            },
          ],
        ],
        kind: "list",
        start: 1,
      },
      {
        isOrdered: true,
        items: [[paragraph("One")], [paragraph("Two")]],
        kind: "list",
        start: 1,
      },
      { blocks: [paragraph("Finally")], kind: "quote" },
      { kind: "rule" },
      { kind: "code", text: "# not a heading" },
    ]);
  });

  it("keeps a list with empty lines between its items in one piece", () => {
    expect(parseBlocks("3. a\n\n4. b\n\nAfter")).toEqual([
      {
        isOrdered: true,
        items: [[paragraph("a")], [paragraph("b")]],
        kind: "list",
        start: 3,
      },
      paragraph("After"),
    ]);
  });

  it("starts a list right under a sentence", () => {
    expect(parseBlocks("New:\n* a\n* b").map(({ kind }) => kind)).toEqual([
      "paragraph",
      "list",
    ]);
  });

  it("shows a video of ours, and no other HTML", () => {
    expect(
      parseBlocks('<video src="https://cdn.test/a.mp4" controls></video>')
    ).toEqual([{ kind: "video", src: "https://cdn.test/a.mp4" }]);
    expect(parseBlocks("<script>alert(1)</script>")).toEqual([
      paragraph("<script>alert(1)</script>"),
    ]);
  });

  it("gets to the end of anything", () => {
    for (const odd of [
      "```",
      "> ",
      "- ",
      "-",
      "#",
      "1.",
      "",
      "\n\n",
      "* * *a",
    ]) {
      expect(Array.isArray(parseBlocks(odd))).toBe(true);
    }
  });
});

describe("parseInline", () => {
  it("reads marks, also inside each other", () => {
    expect(parseInline("A **bold _and slanted_** ~~old~~ `x*y*`")).toEqual([
      text("A "),
      {
        children: [
          text("bold "),
          { children: [text("and slanted")], kind: "emphasis" },
        ],
        kind: "strong",
      },
      text(" "),
      { children: [text("old")], kind: "strike" },
      text(" "),
      { kind: "code", text: "x*y*" },
    ]);
  });

  it("leaves names with underscores and lone stars alone", () => {
    expect(parseInline("set user_first_name to 2 * 3 * 4")).toEqual([
      text("set user_first_name to 2 * 3 * 4"),
    ]);
  });

  it("turns addresses into links, without the full stop after them", () => {
    expect(parseInline("See https://acme.test/a_b.")).toEqual([
      text("See "),
      {
        children: [text("https://acme.test/a_b")],
        href: "https://acme.test/a_b",
        kind: "link",
      },
      text("."),
    ]);
  });

  it("follows no dangerous address", () => {
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(parseInline("[x](javascript:alert)")).toEqual([
      text("[x](javascript:alert)"),
    ]);
    expect(parseInline("![pic](data:image/svg+xml,x)")).toEqual([text("pic")]);
  });

  it("honours escapes and hard breaks", () => {
    expect(parseInline("\\*not bold\\*  \nnext\nsame line")).toEqual([
      text("*not bold*"),
      { kind: "break" },
      text("next same line"),
    ]);
  });
});
