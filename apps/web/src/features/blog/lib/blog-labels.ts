/** In the order the filters show them. */
export const BLOG_CATEGORY_IDS = [
  "guide",
  "best-practices",
  "tutorial",
  "case-study",
  "comparison",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORY_IDS)[number];

export const BLOG_CATEGORIES = {
  "best-practices": { name: "Best practices", plural: "Best practices" },
  "case-study": { name: "Case study", plural: "Case studies" },
  comparison: { name: "Comparison", plural: "Comparisons" },
  guide: { name: "Guide", plural: "Guides" },
  tutorial: { name: "Tutorial", plural: "Tutorials" },
} as const satisfies Record<BlogCategory, { name: string; plural: string }>;

export const categoryHref = (category: BlogCategory) =>
  `/blog?category=${category}`;

/** What a link may carry in `?category=`. */
export const readCategory = (value: string | null): BlogCategory | null =>
  BLOG_CATEGORY_IDS.find((id) => id === value) ?? null;

/** A post has a day, not a time: the same day for every reader. */
export const formatPostDate = (day: string, month: "long" | "short" = "long") =>
  new Date(day).toLocaleDateString("en-US", {
    day: "numeric",
    month,
    timeZone: "UTC",
    year: "numeric",
  });
