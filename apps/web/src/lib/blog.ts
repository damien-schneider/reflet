import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { BLOG_CATEGORY_IDS } from "@/features/blog/lib/blog-labels";

const DAY = z.iso.date();

export const blogPostMetaSchema = z.object({
  author: z.string().min(1),
  authorRole: z.string().optional(),
  category: z.enum(BLOG_CATEGORY_IDS),
  /** The other product, on a comparison. */
  competitor: z.string().optional(),
  date: DAY,
  description: z.string().min(1),
  featured: z.boolean().optional(),
  ogImage: z.string().optional(),
  readingTime: z.string().min(1),
  seoKeywords: z.array(z.string()).optional(),
  tags: z.array(z.string()),
  title: z.string().min(1),
  /** The day the text last changed in a way that matters. */
  updated: DAY.optional(),
});

export type BlogPostMeta = z.infer<typeof blogPostMetaSchema>;

export interface BlogPost {
  meta: BlogPostMeta;
  slug: string;
}

const BLOG_DIR = path.join(process.cwd(), "app/(marketing)/blog/(posts)");

export function getBlogSlugs(): string[] {
  if (!fs.existsSync(BLOG_DIR)) {
    return [];
  }
  return fs
    .readdirSync(BLOG_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name);
}

/** The Markdown of a post, as written. */
export const readBlogSource = (slug: string) =>
  fs.readFileSync(path.join(BLOG_DIR, slug, "page.mdx"), "utf8");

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
