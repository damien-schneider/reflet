import { Heading } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import type { DocsPageEntry } from "@/components/docs/catalogue/docs-page-entry";
import { HeadingAnchor } from "@/components/heading-anchor";

interface AnchoredHeadingProps {
  children: ReactNode;
  id: string;
  level: 2 | 3;
}

function AnchoredHeading({ children, id, level }: AnchoredHeadingProps) {
  return (
    <Heading
      level={level}
      size={level === 2 ? "heading-3" : "heading-4"}
      weight="semibold"
    >
      <HeadingAnchor id={id}>{children}</HeadingAnchor>
    </Heading>
  );
}

interface DocsSectionProps<Page extends DocsPageEntry> {
  children: ReactNode;
  id: Page["sections"][number]["id"];
  page: Page;
}

/** A section the page lists in its catalogue entry, which also names it. */
export function DocsSection<Page extends DocsPageEntry>({
  children,
  id,
  page,
}: DocsSectionProps<Page>) {
  const section = page.sections.find((candidate) => candidate.id === id);
  return (
    <section className="flex min-w-0 scroll-mt-22 flex-col gap-4" id={id}>
      <AnchoredHeading id={id} level={section?.level ?? 2}>
        {section?.label}
      </AnchoredHeading>
      {children}
    </section>
  );
}

interface DocsSubsectionProps {
  children: ReactNode;
  id?: string;
  title: string;
}

/** A smaller step inside a section. The list of sections leaves it out. */
export function DocsSubsection({ children, id, title }: DocsSubsectionProps) {
  return (
    <div className="flex min-w-0 scroll-mt-22 flex-col gap-3 pt-3" id={id}>
      {id ? (
        <AnchoredHeading id={id} level={3}>
          {title}
        </AnchoredHeading>
      ) : (
        <Heading level={3} size="heading-4" weight="semibold">
          {title}
        </Heading>
      )}
      {children}
    </div>
  );
}
