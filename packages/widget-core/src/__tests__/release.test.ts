import { beforeEach, describe, expect, it } from "vitest";
import { countUnread, markSeen, readLastSeen } from "../release/read-state";
import type { Release } from "../release/release";
import { isReleaseList, renderRelease } from "../release/release";
import { firstImageOf, introOf, markdownToLines } from "../text/markdown";

const NOTES = `## What changed

![A dark dashboard](https://files.example.com/dark.png)

- **Dark mode** for the [dashboard](https://example.com)
- Faster \`exports\`

---
<script>alert(1)</script>`;

const release = (overrides: Partial<Release> = {}): Release => ({
  id: "r1",
  items: [],
  publishedAt: 1000,
  title: "Dark mode",
  ...overrides,
});

const show = (...args: Parameters<typeof renderRelease>): HTMLElement => {
  const root = document.createElement("div");
  root.innerHTML = renderRelease(...args).value;
  return root;
};

beforeEach(() => {
  localStorage.clear();
});

describe("release notes as words", () => {
  it("takes the first paragraph, without the headings around it", () => {
    expect(
      introOf(
        "## Reports\nYour report **arrives**\nevery [Monday](/m).\n\n## Fixed\n- Uploads"
      )
    ).toBe("Your report arrives every Monday.");
    expect(introOf(NOTES)).not.toContain("<");
  });

  it("takes the first list when there is no paragraph", () => {
    expect(introOf("## Fixed\n- Uploads\n- Filters")).toBe("Uploads\nFilters");
    expect(introOf("![x](https://files.example.com/a.png)")).toBe("");
  });

  it("can keep the paragraphs of what somebody wrote", () => {
    expect(markdownToLines("Hi **team**,\n\n\n\n- one\n- two  ")).toBe(
      "Hi team,\n\none\ntwo"
    );
  });

  it("finds the first picture, on the web only", () => {
    expect(firstImageOf(NOTES)).toBe("https://files.example.com/dark.png");
    expect(firstImageOf("![x](javascript:alert(1))")).toBeNull();
    expect(firstImageOf("No picture")).toBeNull();
  });
});

describe("a release", () => {
  it("shows its picture, its words and what it answers", () => {
    const root = show(
      release({
        description: NOTES,
        items: [{ id: "f1", title: "Follow the system theme" }],
        version: "2.0",
      }),
      { isNew: true, notesUrl: "https://www.reflet.app/acme/changelog" }
    );

    expect(root.querySelector("img")?.src).toBe(
      "https://files.example.com/dark.png"
    );
    expect(root.querySelector(".release-meta")?.textContent).toContain("New");
    expect(root.querySelector(".release-meta")?.textContent).toContain("2.0");
    expect(root.querySelector("li")?.textContent).toBe(
      "Follow the system theme"
    );
    expect(root.querySelector("a")?.textContent).toBe(
      "View release notes: Dark mode"
    );
  });

  it("stays small when a title is all there is", () => {
    const root = show(release({ publishedAt: undefined }), { isNew: false });

    expect(root.querySelector("img, .release-text, ul, a, button")).toBeNull();
    expect(root.querySelector("h3")?.textContent).toBe("Dark mode");
  });
});

describe("the unread mark", () => {
  it("counts what came out since the last look", () => {
    const releases = [release({ publishedAt: 2000 }), release()];
    expect(countUnread(releases, readLastSeen("key"))).toBe(2);

    markSeen("key", [release()]);
    expect(countUnread(releases, readLastSeen("key"))).toBe(1);

    markSeen("key", releases);
    expect(countUnread(releases, readLastSeen("key"))).toBe(0);
    expect(localStorage.getItem("reflet_changelog_seen_key")).toBe("2000");
  });

  it("does not bring old news back when a shorter list is seen", () => {
    markSeen("key", [release({ publishedAt: 2000 })]);
    markSeen("key", [release()]);

    expect(readLastSeen("key")).toBe(2000);
  });
});

describe("the answer of the API", () => {
  it("refuses what the templates cannot show", () => {
    expect(isReleaseList([release()])).toBe(true);
    expect(isReleaseList([{ ...release(), description: 3 }])).toBe(false);
    expect(isReleaseList({ error: "Down" })).toBe(false);
  });
});
