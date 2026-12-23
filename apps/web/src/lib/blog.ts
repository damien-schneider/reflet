import type { BlogPostMeta } from "@/lib/blog-sources";
import { blogPostMetaSchema, getBlogSlugs } from "@/lib/blog-sources";

export interface BlogPost {
  meta: BlogPostMeta;
  slug: string;
}

async function getBlogPost(slug: string): Promise<BlogPost | null> {
  try {
    const { meta } = await import(
      `@app/(marketing)/blog/(posts)/${slug}/page.mdx`
    );
    const parsed = blogPostMetaSchema.safeParse(meta);
    return parsed.success ? { meta: parsed.data, slug } : null;
  } catch {
    return null;
  }
}

/** Every post, the newest first. */
export async function getAllBlogPosts(): Promise<BlogPost[]> {
  const posts = await Promise.all(getBlogSlugs().map(getBlogPost));
  return posts
    .filter((post) => post !== null)
    .toSorted(
      (a, b) =>
        b.meta.date.localeCompare(a.meta.date) || a.slug.localeCompare(b.slug)
    );
}
