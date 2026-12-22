import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { BlogPost } from "@/lib/blog";

/** Every comparison, by the name of the other product. */
export function ComparedCard({ posts }: { posts: readonly BlogPost[] }) {
  if (posts.length === 0) {
    return null;
  }
  return (
    <section
      aria-labelledby="reflet-compared"
      className="bg-card flex flex-col gap-4 rounded-3xl p-7"
    >
      <Heading
        id="reflet-compared"
        level={2}
        size="heading-4"
        weight="semibold"
      >
        Reflet compared
      </Heading>
      <Text as="p" className="text-pretty" size="label" tone="muted">
        Honest side-by-sides with the tools teams switch from.
      </Text>
      <ul className="-mx-3 grid sm:grid-cols-2 lg:grid-cols-1">
        {posts.map(({ meta, slug }) => (
          <li key={slug}>
            <Link
              className="group/vs hover:bg-hover focus-visible:outline-ring ease-standard flex min-h-8 items-center justify-between gap-3 rounded-lg px-3 transition-colors duration-(--duration-fast) focus-visible:outline-2 pointer-coarse:min-h-11"
              href={`/blog/${slug}`}
            >
              <Text size="label">{`Reflet vs ${meta.competitor}`}</Text>
              <ArrowRight
                aria-hidden="true"
                className="text-muted-foreground size-3.5 shrink-0"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
