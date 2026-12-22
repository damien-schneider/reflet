import { cn } from "@ctrl-ui/react/lib/cn";
import { TableOfContents } from "@ctrl-ui/react/ui/table-of-contents";
import { Heading, Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { CaretDown } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import type { LegalSection } from "@/features/marketing/legal/legal-section";
import { sectionId } from "@/features/marketing/legal/legal-section";

/** Lists and paragraphs, wherever they stand in a document. */
const PROSE_CLASS =
  "flex flex-col gap-4 [&_ul]:marker:text-muted-foreground [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:ps-5 [&>h3]:pt-3";

const DOCUMENTS = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/cookies", label: "Cookies" },
] as const;

type LegalPath = (typeof DOCUMENTS)[number]["href"];

function DocumentSwitch({ path }: { path: LegalPath }) {
  return (
    <nav aria-label="Legal documents">
      <ul className="flex gap-1">
        {DOCUMENTS.map(({ href, label }) => {
          const isCurrent = href === path;
          return (
            <li key={href}>
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "focus-visible:outline-ring ease-standard flex min-h-11 items-center rounded-lg px-3.5 transition-colors duration-(--duration-fast) focus-visible:outline-2 sm:min-h-9",
                  isCurrent ? "bg-pill" : "hover:bg-hover"
                )}
                href={href}
              >
                <Text
                  size="label"
                  tone={isCurrent ? "foreground" : "muted"}
                  weight="medium"
                >
                  {label}
                </Text>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ShortContents({ sections }: { sections: readonly LegalSection[] }) {
  return (
    <details className="group/contents bg-well rounded-xl lg:hidden">
      <summary className="focus-visible:outline-ring flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl px-4 focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
        <Text size="label" weight="medium">
          Contents
        </Text>
        <CaretDown
          aria-hidden="true"
          className="text-muted-foreground ease-standard transition-transform duration-(--duration-fast) group-open/contents:rotate-180 motion-reduce:transition-none"
          size={16}
        />
      </summary>
      <nav aria-label="Contents">
        <ul className="flex flex-col px-4 pb-3">
          {sections.map((section) => (
            <li className="flex min-h-11 items-center" key={section.title}>
              <Text size="label">
                <TextLink href={`#${sectionId(section)}`}>
                  {section.title}
                </TextLink>
              </Text>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}

function SectionBody({ section }: { section: LegalSection }) {
  return (
    <section className="scroll-mt-28" id={sectionId(section)}>
      <Heading level={2} size="heading-3" weight="semibold">
        {section.title}
      </Heading>
      <div className={cn("pt-4", PROSE_CLASS)}>{section.body}</div>
    </section>
  );
}

/** What is different from the version before. */
export interface LegalChanges {
  items: readonly string[];
  /** The effective date of the version before. */
  since: string;
}

function Changes({ changes }: { changes: LegalChanges }) {
  return (
    <div className={cn("bg-well rounded-xl p-5", PROSE_CLASS)}>
      <p>
        <strong>What changed since {changes.since}:</strong>
      </p>
      <ul>
        {changes.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

interface LegalDocumentProps {
  changes: LegalChanges;
  effectiveDate: string;
  intro: string;
  path: LegalPath;
  sections: readonly LegalSection[];
  title: string;
}

/** A document to read or to quote, with every section one click away. */
export function LegalDocument({
  changes,
  effectiveDate,
  intro,
  path,
  sections,
  title,
}: LegalDocumentProps) {
  return (
    <MarketingContainer className="grid gap-x-16 pt-10 pb-24 lg:grid-cols-[16.25rem_minmax(0,42.5rem)] lg:pt-20 lg:pb-32">
      <aside className="hidden lg:block">
        <TableOfContents
          className="top-28 max-h-[calc(100dvh-9rem)] overflow-y-auto [--cui-table-of-contents-background:transparent] [--cui-table-of-contents-border-width:0px] [--cui-table-of-contents-item-font-size:var(--text-label)] [--cui-table-of-contents-padding:0px] [--cui-table-of-contents-shadow:none]"
          items={sections.map((section) => ({
            href: `#${sectionId(section)}`,
            label: section.title,
          }))}
          label="On this page"
        />
      </aside>
      <article className="flex min-w-0 flex-col gap-10">
        <header className="flex flex-col gap-5">
          <div className="-ml-3.5">
            <DocumentSwitch path={path} />
          </div>
          <Heading
            className="[--text-heading-1:clamp(2.25rem,1.9rem+1.4vw,2.75rem)]"
            level={1}
            size="heading-1"
          >
            {title}
          </Heading>
          <Text size="label" tone="muted">
            Effective <time>{effectiveDate}</time>. Damien Schneider EI, France.
          </Text>
        </header>
        <ShortContents sections={sections} />
        <div className="text-prose">
          <Text
            as="div"
            className="flex flex-col gap-12 [--text-body-lg--line-height:1.6] [--text-body-lg:1rem]"
            size="body-lg"
          >
            <p>{intro}</p>
            <Changes changes={changes} />
            {sections.map((section) => (
              <SectionBody key={section.title} section={section} />
            ))}
          </Text>
        </div>
      </article>
    </MarketingContainer>
  );
}
