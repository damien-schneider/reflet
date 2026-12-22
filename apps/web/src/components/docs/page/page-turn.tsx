import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { DocsPageEntry } from "@/components/docs/catalogue/docs-page-entry";
import { neighborsOf } from "@/components/docs/catalogue/navigation";

const LINK_CLASS =
  "group/turn hover:bg-hover focus-visible:outline-ring ease-standard flex min-w-0 flex-1 flex-col gap-0.5 rounded-xl px-4 py-3 transition-colors duration-(--duration-fast) focus-visible:outline-2";

function PreviousPage({ page }: { page: DocsPageEntry }) {
  return (
    <Link className={`${LINK_CLASS} -ms-4`} href={page.href} rel="prev">
      <Text size="label" tone="muted">
        Previous
      </Text>
      <Text className="flex items-center gap-2" weight="medium">
        <ArrowLeft
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
        {page.label}
      </Text>
    </Link>
  );
}

function NextPage({ page }: { page: DocsPageEntry }) {
  return (
    <Link
      className={`${LINK_CLASS} -me-4 items-end text-end`}
      href={page.href}
      rel="next"
    >
      <Text size="label" tone="muted">
        Next
      </Text>
      <Text className="flex items-center gap-2" weight="medium">
        {page.label}
        <ArrowRight
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
      </Text>
    </Link>
  );
}

/** The pages before and after, in the order of the menu. */
export function PageTurn({ href }: { href: string }) {
  const { next, previous } = neighborsOf(href);
  return (
    <nav
      aria-label="Previous and next page"
      className="flex gap-4 pt-4"
      data-copy="skip"
    >
      {previous ? (
        <PreviousPage page={previous} />
      ) : (
        <span className="flex-1" />
      )}
      {next ? <NextPage page={next} /> : <span className="flex-1" />}
    </nav>
  );
}
