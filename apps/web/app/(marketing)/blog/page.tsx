import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import {
  BlogIndex,
  BlogList,
} from "@/features/blog/components/index/blog-index";
import { PageHead } from "@/features/marketing/page/page-head";
import { getAllBlogPosts } from "@/lib/blog";
import { generatePageMetadata } from "@/lib/seo-config";

export const metadata: Metadata = generatePageMetadata({
  description:
    "Guides on collecting feedback, deciding what to build and telling people when it ships. Plus honest comparisons of Reflet with other tools.",
  keywords: [
    "product feedback",
    "feature request management",
    "public roadmap",
    "feedback tool comparison",
  ],
  path: "/blog",
  title: "Blog",
});

export default async function BlogIndexPage() {
  const posts = await getAllBlogPosts();
  return (
    <>
      <PageHead
        className="pb-8 lg:pb-10"
        kicker="Blog"
        title={[
          "Notes on listening to users and",
          "shipping what they ask for.",
        ]}
      />
      <MarketingContainer className="pb-24 lg:pb-30">
        <Suspense fallback={<BlogList category={null} posts={posts} />}>
          <BlogIndex posts={posts} />
        </Suspense>
      </MarketingContainer>
    </>
  );
}
