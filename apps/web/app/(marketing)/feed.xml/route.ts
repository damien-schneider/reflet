import { BLOG_CATEGORIES } from "@/features/blog/lib/blog-labels";
import { getAllBlogPosts } from "@/lib/blog";
import { SITE_NAME } from "@/lib/page-title";
import { BASE_URL } from "@/lib/seo-config";

/** The posts are files, so the feed is written once, when the site is built. */
export const dynamic = "force-static";

export async function GET() {
  const posts = await getAllBlogPosts();

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME} Blog</title>
    <link>${BASE_URL}/blog</link>
    <description>Guides, tutorials and comparisons about product feedback, from the people who make Reflet.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${BASE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
    ${posts
      .map(
        (post) => `
    <item>
      <title><![CDATA[${post.meta.title}]]></title>
      <link>${BASE_URL}/blog/${post.slug}</link>
      <guid isPermaLink="true">${BASE_URL}/blog/${post.slug}</guid>
      <description><![CDATA[${post.meta.description}]]></description>
      <pubDate>${new Date(post.meta.date).toUTCString()}</pubDate>
      <category>${BLOG_CATEGORIES[post.meta.category].name}</category>
    </item>`
      )
      .join("")}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}
