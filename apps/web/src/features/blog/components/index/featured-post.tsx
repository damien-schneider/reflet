import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { CaretRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import {
  BLOG_CATEGORIES,
  formatPostDate,
} from "@/features/blog/lib/blog-labels";
import type { BlogPost } from "@/lib/blog";

/** The one post to start with. */
export function FeaturedPost({ meta, slug }: BlogPost) {
  const category = BLOG_CATEGORIES[meta.category].name;
  return (
    <article>
      <Link
        className="group/featured bg-card focus-visible:outline-ring flex flex-col gap-x-14 gap-y-6 rounded-3xl p-6 focus-visible:outline-2 sm:p-10 lg:flex-row lg:items-end"
        href={`/blog/${slug}`}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-3.5">
          <div className="flex gap-3">
            <Text as="p" size="caption" tone="success" weight="medium">
              {category}
            </Text>
            <Text as="p" size="caption" tone="muted">
              <time className="tabular-nums" dateTime={meta.date}>
                {formatPostDate(meta.date)}
              </time>
            </Text>
          </div>
          <Heading level={2} size="heading-2" weight="semibold">
            <span className="text-balance">{meta.title}</span>
          </Heading>
          <div className="text-prose">
            <Text as="p" className="text-pretty" size="body-lg">
              {meta.description}
            </Text>
          </div>
        </div>
        <Text
          as="span"
          className="flex shrink-0 items-center gap-0.5"
          size="label"
          tone="muted"
          weight="medium"
        >
          {`Read the ${category.toLowerCase()}`}
          <CaretRight
            aria-hidden="true"
            className="ease-standard size-3.5 transition-transform duration-(--duration-fast) group-hover/featured:translate-x-0.5 motion-reduce:transition-none"
          />
        </Text>
      </Link>
    </article>
  );
}
