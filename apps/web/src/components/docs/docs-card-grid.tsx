import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

interface DocsCard {
  description: string;
  href: string;
  title: string;
}

interface DocsCardGridProps {
  /** Heading level of each card title, so it nests under the surrounding heading. */
  headingLevel: "h2" | "h3";
  items: readonly DocsCard[];
}

function DocsCardGrid({ headingLevel: Heading, items }: DocsCardGridProps) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            className="group border-border bg-card hover:border-foreground/20 flex h-full flex-col gap-1 rounded-xl border p-5"
            href={item.href}
          >
            <Heading className="text-foreground text-heading-4 flex items-center justify-between gap-2 font-semibold">
              {item.title}
              <ArrowRight
                aria-hidden
                className="text-muted-foreground group-hover:text-foreground size-4 shrink-0"
              />
            </Heading>
            <p className="text-body text-muted-foreground">
              {item.description}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export type { DocsCard };
export { DocsCardGrid };
