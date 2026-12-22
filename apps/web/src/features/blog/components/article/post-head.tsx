import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import {
  BLOG_CATEGORIES,
  categoryHref,
  formatPostDate,
} from "@/features/blog/lib/blog-labels";
import type { BlogPostMeta } from "@/lib/blog";

const CRUMB =
  "focus-visible:outline-ring rounded-sm hover:underline underline-offset-4 focus-visible:outline-2";

function Breadcrumb({ meta }: { meta: BlogPostMeta }) {
  return (
    <nav aria-label="Breadcrumb">
      <Text size="label" tone="success" weight="medium">
        <Link className={CRUMB} href="/blog">
          Blog
        </Link>
        <span aria-hidden="true"> / </span>
        <Link className={CRUMB} href={categoryHref(meta.category)}>
          {BLOG_CATEGORIES[meta.category].plural}
        </Link>
      </Text>
    </nav>
  );
}

function Byline({ meta }: { meta: BlogPostMeta }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
      <Text as="p" size="label" weight="medium">
        {meta.author}
        {meta.authorRole ? (
          <Text size="label" tone="muted">{`, ${meta.authorRole}`}</Text>
        ) : null}
      </Text>
      <Text as="p" size="label" tone="muted">
        <time className="tabular-nums" dateTime={meta.date}>
          {formatPostDate(meta.date)}
        </time>
      </Text>
      {meta.updated ? (
        <Text as="p" size="label" tone="muted">
          Updated{" "}
          <time className="tabular-nums" dateTime={meta.updated}>
            {formatPostDate(meta.updated)}
          </time>
        </Text>
      ) : null}
      <Text as="p" size="label" tone="muted">
        {meta.readingTime}
      </Text>
    </div>
  );
}

/** What the post is, who wrote it and when. */
export function PostHead({ meta }: { meta: BlogPostMeta }) {
  return (
    <header className="flex max-w-[52rem] flex-col gap-5">
      <Breadcrumb meta={meta} />
      <Heading
        className="text-balance [--text-heading-1:clamp(2.125rem,1.6rem+2.2vw,3.25rem)]"
        level={1}
        size="heading-1"
      >
        {meta.title}
      </Heading>
      <div className="text-prose max-w-[45rem]">
        <Text as="p" className="text-pretty" size="body-lg">
          {meta.description}
        </Text>
      </div>
      <Byline meta={meta} />
    </header>
  );
}
