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

const BLOG_DIR = path.join(process.cwd(), "app/(marketing)/blog/(posts)");
const META = /^export const meta = \{\n([\s\S]*?)^\};$/m;
const TEXT_FIELD = /^ {2}(\w+):\s+"((?:[^"\\]|\\.)*)",$/gm;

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

/** What a post says about itself in one line of text each, read without running it. */
export function readBlogMeta(source: string) {
  const fields = META.exec(source)?.[1] ?? "";
  return blogPostMetaSchema
    .partial({ tags: true })
    .parse(
      Object.fromEntries(
        Array.from(fields.matchAll(TEXT_FIELD), ([, name = "", value]) => [
          name,
          value,
        ])
      )
    );
}
