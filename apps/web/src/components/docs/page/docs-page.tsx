import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import type { DocsPageEntry } from "@/components/docs/catalogue/docs-page-entry";
import { docsPageTitle } from "@/components/docs/catalogue/docs-page-entry";
import { CopyPageButton } from "@/components/docs/page/copy-page-button";
import { PageTurn } from "@/components/docs/page/page-turn";
import {
  ContentsMenu,
  OnThisPage,
} from "@/components/docs/page/table-of-contents";
import { DOCS_ARTICLE_ID } from "@/components/docs/shell/docs-landmarks";

/** With fewer sections the page is short enough to see at once. */
const MIN_SECTIONS_FOR_CONTENTS = 3;

interface DocsPageProps {
  children: ReactNode;
  page: DocsPageEntry;
}

export function DocsPage({ children, page }: DocsPageProps) {
  const hasContents = page.sections.length >= MIN_SECTIONS_FOR_CONTENTS;
  return (
    <div className="flex gap-12 px-5 pt-8 pb-20 sm:px-8 lg:px-16 lg:pt-12">
      <article
        className="flex max-w-3xl min-w-0 flex-1 flex-col gap-10"
        id={DOCS_ARTICLE_ID}
      >
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <Heading
              className="[--text-heading-1:clamp(1.875rem,1.7rem+0.7vw,2.25rem)]"
              level={1}
              size="heading-1"
              weight="semibold"
            >
              {docsPageTitle(page)}
            </Heading>
            <CopyPageButton />
          </div>
          <Text
            as="p"
            className="max-w-2xl text-pretty"
            size="body-lg"
            tone="muted"
          >
            {page.summary}
          </Text>
          {hasContents ? <ContentsMenu sections={page.sections} /> : null}
        </header>
        <div className="flex flex-col gap-14">{children}</div>
        <PageTurn href={page.href} />
      </article>
      {hasContents ? <OnThisPage sections={page.sections} /> : null}
    </div>
  );
}
