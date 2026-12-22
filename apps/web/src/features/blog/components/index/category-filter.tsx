import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import type { BlogCategory } from "@/features/blog/lib/blog-labels";
import {
  BLOG_CATEGORIES,
  BLOG_CATEGORY_IDS,
  categoryHref,
} from "@/features/blog/lib/blog-labels";
import type { BlogPost } from "@/lib/blog";

interface FilterLinkProps {
  active: boolean;
  count: number;
  href: string;
  label: string;
}

function FilterLink({ active, count, href, label }: FilterLinkProps) {
  return (
    <Link
      aria-current={active ? "true" : undefined}
      className="group/filter focus-visible:outline-ring flex min-h-8 items-center gap-1.5 rounded-sm focus-visible:outline-2 pointer-coarse:min-h-11"
      href={href}
      scroll={false}
    >
      <Text
        size="label"
        tone={active ? "foreground" : "muted"}
        weight={active ? "medium" : undefined}
      >
        <span className="group-hover/filter:text-foreground">{label}</span>
      </Text>{" "}
      <Text size="caption" tone="muted">
        <span className="tabular-nums">{count}</span>
      </Text>
    </Link>
  );
}

interface CategoryFilterProps {
  category: BlogCategory | null;
  posts: readonly BlogPost[];
}

/** One kind of post at a time. Each kind has its own address. */
export function CategoryFilter({ category, posts }: CategoryFilterProps) {
  const filters = BLOG_CATEGORY_IDS.map((id) => ({
    count: posts.filter(({ meta }) => meta.category === id).length,
    id,
  })).filter(({ count }) => count > 0);
  return (
    <nav
      aria-label="Kinds of posts"
      className="flex flex-wrap items-center gap-x-7"
    >
      <FilterLink
        active={category === null}
        count={posts.length}
        href="/blog"
        label="All"
      />
      {filters.map(({ count, id }) => (
        <FilterLink
          active={category === id}
          count={count}
          href={categoryHref(id)}
          key={id}
          label={BLOG_CATEGORIES[id].plural}
        />
      ))}
    </nav>
  );
}
