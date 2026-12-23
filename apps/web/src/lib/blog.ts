import type { BlogPostMeta } from "@/lib/blog-sources";
import { getBlogSlugs, readBlogMeta, readBlogSource } from "@/lib/blog-sources";

export interface BlogPost {
  meta: BlogPostMeta;
  slug: string;
}

/** Every post, the newest first. */
export const getAllBlogPosts = (): BlogPost[] =>
  getBlogSlugs()
    .map((slug) => ({ meta: readBlogMeta(readBlogSource(slug)), slug }))
    .toSorted(
      (a, b) =>
        b.meta.date.localeCompare(a.meta.date) || a.slug.localeCompare(b.slug)
    );
