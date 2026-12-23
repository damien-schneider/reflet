"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Rss } from "@phosphor-icons/react";
import { useSearchParams } from "next/navigation";
import { CategoryFilter } from "@/features/blog/components/index/category-filter";
import { ComparedCard } from "@/features/blog/components/index/compared-card";
import { FeaturedPost } from "@/features/blog/components/index/featured-post";
import { PostRows } from "@/features/blog/components/index/post-rows";
import type { BlogCategory } from "@/features/blog/lib/blog-labels";
import { BLOG_CATEGORIES, readCategory } from "@/features/blog/lib/blog-labels";
import type { BlogPost } from "@/lib/blog";
import { BASE_URL } from "@/lib/seo-config";

interface BlogPostsProps {
  posts: readonly BlogPost[];
}

function EveryPost({ posts }: BlogPostsProps) {
  const compared = posts.filter(({ meta }) => meta.category === "comparison");
  const others = posts.filter(({ meta }) => meta.category !== "comparison");
  const featured = others.find(({ meta }) => meta.featured) ?? others[0];
  return (
    <div className="flex flex-col gap-14">
      {featured ? <FeaturedPost {...featured} /> : null}
      <div className="grid items-start gap-16 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <PostRows
          posts={others.filter(({ slug }) => slug !== featured?.slug)}
          title="Recent guides"
        />
        <ComparedCard posts={compared} />
      </div>
    </div>
  );
}

interface BlogListProps extends BlogPostsProps {
  category: BlogCategory | null;
}

/** The posts, with the way to see one kind only. */
export function BlogList({ category, posts }: BlogListProps) {
  if (posts.length === 0) {
    return (
      <Text as="p" tone="muted">
        No posts yet.
      </Text>
    );
  }
  return (
    <div className="flex flex-col gap-12">
      <div className="flex items-center justify-between gap-6">
        <CategoryFilter category={category} posts={posts} />
        <ButtonLink
          className="-me-2 min-h-8 shrink-0 self-start pointer-coarse:min-h-11"
          render={
            <a href={`${BASE_URL}/feed.xml`}>
              <Rss aria-hidden="true" />
              RSS
            </a>
          }
          size="sm"
          variant="quiet"
        />
      </div>
      {category ? (
        <PostRows
          posts={posts.filter(({ meta }) => meta.category === category)}
          title={BLOG_CATEGORIES[category].plural}
        />
      ) : (
        <EveryPost posts={posts} />
      )}
    </div>
  );
}

/** The list, filtered by the address. */
export function BlogIndex({ posts }: BlogPostsProps) {
  const category = readCategory(useSearchParams().get("category"));
  return <BlogList category={category} posts={posts} />;
}
