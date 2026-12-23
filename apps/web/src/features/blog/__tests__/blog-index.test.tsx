import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BlogIndex } from "@/features/blog/components/index/blog-index";
import type { BlogPost } from "@/lib/blog";
import type { BlogPostMeta } from "@/lib/blog-sources";
import { BASE_URL } from "@/lib/seo-config";
import { visit } from "@/testing/fake-navigation";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const post = (slug: string, meta: Partial<BlogPostMeta>): BlogPost => ({
  meta: {
    author: "Damien Schneider",
    category: "guide",
    date: "2026-01-01",
    description: `About ${slug}`,
    readingTime: "2 min read",
    tags: [],
    title: slug,
    ...meta,
  },
  slug,
});

const POSTS = [
  post("newest-guide", { date: "2026-03-01" }),
  post("start-here", { date: "2026-02-01", featured: true }),
  post("a-tutorial", { category: "tutorial" }),
  post("reflet-vs-canny", { category: "comparison", competitor: "Canny" }),
  post("reflet-vs-fider", { category: "comparison", competitor: "Fider" }),
];

const titles = () =>
  screen.getAllByRole("article").map((article) => article.textContent);

beforeEach(() => visit("/blog"));

describe("the blog", () => {
  it("starts with the post we chose, and shows it once", () => {
    render(<BlogIndex posts={POSTS} />);
    expect(titles()[0]).toContain("start-here");
    expect(screen.getAllByText("start-here")).toHaveLength(1);
  });

  it("lists the comparisons by the name of the other product", () => {
    render(<BlogIndex posts={POSTS} />);
    const compared = screen.getByRole("region", { name: "Reflet compared" });
    expect(
      within(compared)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")])
    ).toEqual([
      ["Reflet vs Canny", "/blog/reflet-vs-canny"],
      ["Reflet vs Fider", "/blog/reflet-vs-fider"],
    ]);
  });

  it("counts each kind and leaves out the ones without a post", () => {
    render(<BlogIndex posts={POSTS} />);
    const kinds = screen.getByRole("navigation", { name: "Kinds of posts" });
    const names = within(kinds)
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(names).toEqual([
      "All 5",
      "Guides 2",
      "Tutorials 1",
      "Comparisons 2",
    ]);
  });

  it("shows one kind when the address asks for it", () => {
    visit("/blog?category=comparison");
    render(<BlogIndex posts={POSTS} />);
    expect(titles()).toHaveLength(2);
    expect(
      screen.getByRole("link", { current: true }).getAttribute("href")
    ).toBe("/blog?category=comparison");
  });

  it("opens the first post when none is chosen, and says so when there is none", () => {
    const { rerender } = render(<BlogIndex posts={POSTS.slice(0, 1)} />);
    expect(titles()).toHaveLength(1);
    expect(screen.queryByText("Recent guides")).toBeNull();
    expect(screen.queryByText("Reflet compared")).toBeNull();
    rerender(<BlogIndex posts={[]} />);
    expect(screen.getByText("No posts yet.")).toBeTruthy();
  });

  it("has a feed", () => {
    render(<BlogIndex posts={POSTS} />);
    expect(screen.getByRole("link", { name: "RSS" }).getAttribute("href")).toBe(
      `${BASE_URL}/feed.xml`
    );
  });
});
