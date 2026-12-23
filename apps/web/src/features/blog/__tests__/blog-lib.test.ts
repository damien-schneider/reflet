import { describe, expect, it } from "vitest";
import {
  categoryHref,
  formatPostDate,
  readCategory,
} from "@/features/blog/lib/blog-labels";
import { minutesToRead, postSections } from "@/features/blog/lib/post-sections";
import {
  comparedFeatures,
  REFLET_FEATURES,
} from "@/features/blog/lib/reflet-features";
import { relatedPosts } from "@/features/blog/lib/related-posts";
import type { BlogPost } from "@/lib/blog";
import type { BlogPostMeta } from "@/lib/blog-sources";

const post = (slug: string, meta: Partial<BlogPostMeta> = {}): BlogPost => ({
  meta: {
    author: "Damien Schneider",
    category: "guide",
    date: "2026-01-01",
    description: "A post",
    readingTime: "2 min read",
    tags: [],
    title: slug,
    ...meta,
  },
  slug,
});

describe("the kinds of posts", () => {
  it("reads the kind that a link carries", () => {
    expect(readCategory("comparison")).toBe("comparison");
    expect(categoryHref("case-study")).toBe("/blog?category=case-study");
  });

  it("shows everything when the address has a kind we don’t know", () => {
    expect(readCategory("recipes")).toBeNull();
    expect(readCategory(null)).toBeNull();
  });

  it("shows the same day everywhere", () => {
    expect(formatPostDate("2026-02-05")).toBe("February 5, 2026");
    expect(formatPostDate("2026-02-05", "short")).toBe("Feb 5, 2026");
  });
});

describe("the sections of a post", () => {
  const source = [
    "Intro.",
    "## Why `Reflet`?",
    "```md",
    "## Not a section",
    "```",
    "### A detail",
    "## What’s next",
  ].join("\n");

  it("lists the headings with the ids they get on the page", () => {
    expect(postSections(source)).toEqual([
      { id: "why-reflet", label: "Why Reflet?" },
      { id: "whats-next", label: "What’s next" },
    ]);
  });

  it("counts the text, not the code above it", () => {
    const front =
      "export const meta = {};\n\nexport default function Layout({ children }) {\n  return children;\n}\n\n";
    expect(minutesToRead(front)).toBe(1);
    expect(minutesToRead(front + "word ".repeat(1100))).toBe(5);
  });
});

describe("what to read next", () => {
  const current = post("a");
  const posts = [
    current,
    post("b", { category: "tutorial" }),
    post("c"),
    post("d"),
    post("e", { category: "tutorial" }),
  ];

  it("starts with the same kind and never repeats the post itself", () => {
    expect(relatedPosts(posts, current).map(({ slug }) => slug)).toEqual([
      "c",
      "d",
      "b",
    ]);
  });
});

describe("a comparison", () => {
  it("keeps to the features the post has an answer for, in our order", () => {
    const rows = comparedFeatures({ jira: "yes", requests: "partial" });
    expect(rows.map(({ competitor, id }) => [id, competitor])).toEqual([
      ["requests", "partial"],
      ["jira", "yes"],
    ]);
  });

  it("does not claim what Reflet does not do", () => {
    const missing = REFLET_FEATURES.filter(({ reflet }) => reflet === "no");
    expect(missing.map(({ id }) => id)).toEqual(
      expect.arrayContaining(["jira", "sso", "knowledgeBase", "languages"])
    );
  });
});
