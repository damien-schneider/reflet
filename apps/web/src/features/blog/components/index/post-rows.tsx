import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import {
  BLOG_CATEGORIES,
  formatPostDate,
} from "@/features/blog/lib/blog-labels";
import type { BlogPost } from "@/lib/blog";

function PostRow({ meta, slug }: BlogPost) {
  return (
    <li>
      <Link
        className="group/post hover:bg-hover focus-visible:outline-ring ease-standard flex items-start gap-4 rounded-2xl px-4 py-4.5 transition-colors duration-(--duration-fast) focus-visible:outline-2"
        href={`/blog/${slug}`}
      >
        <article className="flex min-w-0 flex-1 flex-col gap-x-10 gap-y-2 md:flex-row">
          <div className="flex shrink-0 gap-x-3 gap-y-1 md:w-45 md:flex-col">
            <Text as="p" size="caption" tone="muted">
              <time className="tabular-nums" dateTime={meta.date}>
                {formatPostDate(meta.date, "short")}
              </time>
            </Text>
            <Text as="p" size="caption" tone="success" weight="medium">
              {BLOG_CATEGORIES[meta.category].name}
            </Text>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Heading
              className="text-pretty"
              level={3}
              size="heading-4"
              weight="semibold"
            >
              {meta.title}
            </Heading>
            <Text as="p" className="text-pretty" size="label" tone="muted">
              {meta.description}
            </Text>
          </div>
        </article>
        <ArrowRight
          aria-hidden="true"
          className="text-muted-foreground ease-standard mt-1 size-4 shrink-0 transition-transform duration-(--duration-fast) group-hover/post:translate-x-0.5 motion-reduce:transition-none"
        />
      </Link>
    </li>
  );
}

interface PostRowsProps {
  posts: readonly BlogPost[];
  /** What these posts have in common. */
  title: string;
}

/** Posts one under the other. The whole row is the link. */
export function PostRows({ posts, title }: PostRowsProps) {
  if (posts.length === 0) {
    return null;
  }
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex">
        <Text size="caption" tone="muted" weight="medium">
          {title}
        </Text>
      </h2>
      <ul className="-mx-4 flex flex-col gap-1">
        {posts.map((post) => (
          <PostRow key={post.slug} {...post} />
        ))}
      </ul>
    </section>
  );
}
