import { TableOfContents } from "@ctrl-ui/react/ui/table-of-contents";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import type { DocsSectionEntry } from "@/components/docs/catalogue/docs-page-entry";

/** The list is part of the page, not a card on it. */
const PLAIN_LIST =
  "[--cui-table-of-contents-background:transparent] [--cui-table-of-contents-border-width:0px] [--cui-table-of-contents-item-active-foreground:var(--foreground)] [--cui-table-of-contents-item-font-size:var(--text-label)] [--cui-table-of-contents-item-root-font-weight:var(--font-weight-normal)] [--cui-table-of-contents-padding:0px] [--cui-table-of-contents-shadow:none]";

interface SectionsProps {
  sections: readonly DocsSectionEntry[];
}

/** Beside the text, where a wide screen has the room. */
export function OnThisPage({ sections }: SectionsProps) {
  return (
    <aside className="hidden w-52 shrink-0 min-[75rem]:block">
      <TableOfContents
        className={`top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto ${PLAIN_LIST}`}
        items={sections.map(({ id, label, level }) => ({
          href: `#${id}`,
          label,
          level,
        }))}
        label="On this page"
      />
    </aside>
  );
}

/** The same list above the text, folded, on everything narrower. */
export function ContentsMenu({ sections }: SectionsProps) {
  return (
    <details
      className="group/contents bg-well rounded-xl min-[75rem]:hidden"
      data-copy="skip"
    >
      <summary className="focus-visible:outline-ring flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl px-4 focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
        <Text size="label" weight="medium">
          On this page
        </Text>
        <CaretDown
          aria-hidden="true"
          className="text-muted-foreground ease-standard transition-transform duration-(--duration-fast) group-open/contents:rotate-180 motion-reduce:transition-none"
          size={16}
        />
      </summary>
      <nav aria-label="On this page">
        <ul className="flex flex-col px-2 pb-2">
          {sections.map(({ id, label, level }) => (
            <li key={id}>
              <a
                className="hover:bg-hover focus-visible:outline-ring flex min-h-11 items-center rounded-lg px-2 focus-visible:outline-2"
                href={`#${id}`}
              >
                <span className={level === 3 ? "ps-4" : undefined}>
                  <Text
                    size="label"
                    tone={level === 3 ? "muted" : "foreground"}
                  >
                    {label}
                  </Text>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
