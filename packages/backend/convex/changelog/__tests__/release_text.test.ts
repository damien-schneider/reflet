import { describe, expect, test } from "vitest";
import { releaseExcerpt, releasePlainText } from "../release_text";

describe("release notes in emails and feeds", () => {
  test("markdown syntax does not leak into the plain text", () => {
    const notes = [
      "## New features",
      "",
      "- **Dark mode** for the [dashboard](https://reflet.app/d)",
      "- `snake_case` names keep their underscores",
      "1. Faster ~~slow~~ search",
      "",
      "> Thanks to everyone who voted!",
    ].join("\n");

    expect(releasePlainText(notes)).toBe(
      "New features Dark mode for the dashboard snake_case names keep their underscores Faster slow search Thanks to everyone who voted!"
    );
  });

  test("a long excerpt stops at a word and stays within the limit", () => {
    const excerpt = releaseExcerpt("Search is now much faster everywhere", 20);

    expect(excerpt).toBe("Search is now much…");
    expect(excerpt.length).toBeLessThanOrEqual(20);
  });
});
