import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import {
  ContentsMenu,
  OnThisPage,
} from "@/components/docs/page/table-of-contents";
import { JsonLd } from "@/components/json-ld";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { PostHead } from "@/features/blog/components/article/post-head";
import { PostRows } from "@/features/blog/components/index/post-rows";
import { formatPostDate } from "@/features/blog/lib/blog-labels";
import { postSections } from "@/features/blog/lib/post-sections";
import { relatedPosts } from "@/features/blog/lib/related-posts";
import { getAllBlogPosts } from "@/lib/blog";
import type { BlogPostMeta } from "@/lib/blog-sources";
import { readBlogSource } from "@/lib/blog-sources";
import { getBlogPostJsonLd, getBreadcrumbJsonLd } from "@/lib/seo-json-ld";

/** With fewer sections the post is short enough to see at once. */
const MIN_SECTIONS_FOR_CONTENTS = 3;

interface BlogPostLayoutProps {
  children: ReactNode;
  meta: BlogPostMeta;
  slug: string;
}

function PostJsonLd({ meta, slug }: Omit<BlogPostLayoutProps, "children">) {
  return (
    <>
      <JsonLd
        data={getBlogPostJsonLd({
          author: meta.author,
          competitorName: meta.competitor,
          dateModified: meta.updated,
          datePublished: meta.date,
          description: meta.description,
          ogImage: meta.ogImage,
          slug,
          tags: meta.tags,
          title: meta.title,
        })}
      />
      <JsonLd
        data={getBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: meta.title, path: `/blog/${slug}` },
        ])}
      />
    </>
  );
}

/** Other products change after we write about them. */
function ComparisonNote({ meta }: { meta: BlogPostMeta }) {
  if (!meta.competitor) {
    return null;
  }
  return (
    <Text as="p" className="mt-10 text-pretty" size="label" tone="muted">
      {`The prices and features of ${meta.competitor} are as we knew them on ${formatPostDate(meta.updated ?? meta.date)}. They change, so check its site before you decide.`}
    </Text>
  );
}

export async function BlogPostLayout({
  children,
  meta,
  slug,
}: BlogPostLayoutProps) {
  const sections = postSections(readBlogSource(slug));
  const hasContents = sections.length >= MIN_SECTIONS_FOR_CONTENTS;
  const related = relatedPosts(await getAllBlogPosts(), { meta, slug });
  return (
    <MarketingContainer className="flex flex-col gap-12 pt-14 pb-24 lg:pt-24 lg:pb-30">
      <PostJsonLd meta={meta} slug={slug} />
      <article className="flex flex-col gap-10 lg:gap-14">
        <PostHead meta={meta} />
        <div className="flex justify-between gap-16">
          <div className="flex max-w-[43rem] min-w-0 flex-1 flex-col gap-8">
            {hasContents ? <ContentsMenu sections={sections} /> : null}
            <div
              className="[&_strong]:text-foreground [&_strong]:font-medium [&>:first-child]:mt-0"
              data-scale="portal"
            >
              {children}
              <ComparisonNote meta={meta} />
            </div>
          </div>
          {hasContents ? <OnThisPage sections={sections} /> : null}
        </div>
      </article>
      <div className="max-w-[60rem] pt-8">
        <PostRows posts={related} title="Keep reading" />
      </div>
    </MarketingContainer>
  );
}
