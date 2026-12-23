import type { DocsPageEntry } from "@/components/docs/catalogue/docs-page-entry";
import { docsPageTitle } from "@/components/docs/catalogue/docs-page-entry";
import type { DocsGroup } from "@/components/docs/catalogue/navigation";
import { DOCS_NAVIGATION } from "@/components/docs/catalogue/navigation";

export interface DocsHit {
  href: string;
  /** The group of a page, or the page of a section. */
  place: string;
  title: string;
}

interface Entry extends DocsHit {
  /** Everything a reader may type for it, in lower case. */
  text: string;
  /** A section only shows once something is typed. */
  type: "page" | "section";
}

const WORDS = /\s+/;
const MOST_HITS = 12;

const pageEntry = (group: DocsGroup, page: DocsPageEntry): Entry => ({
  href: page.href,
  place: group.title,
  text: `${page.label} ${docsPageTitle(page)} ${group.title} ${page.summary}`.toLowerCase(),
  title: page.label,
  type: "page",
});

const sectionEntries = (page: DocsPageEntry): Entry[] =>
  page.sections.map(({ id, label, terms = "" }) => ({
    href: `${page.href}#${id}`,
    place: docsPageTitle(page),
    text: `${label} ${terms} ${docsPageTitle(page)}`.toLowerCase(),
    title: label,
    type: "section",
  }));

const ENTRIES: readonly Entry[] = DOCS_NAVIGATION.flatMap((group) =>
  group.pages.flatMap((page) => [
    pageEntry(group, page),
    ...sectionEntries(page),
  ])
);

/** Names that start with the words come first, then names that hold them. */
function rank({ title, type }: Entry, query: string): number {
  const name = title.toLowerCase();
  const isPage = type === "page" ? 0 : 1;
  if (name.startsWith(query)) {
    return isPage;
  }
  return (name.includes(query) ? 2 : 4) + isPage;
}

/** Every word has to be there. Without words, the pages in menu order. */
export function findDocs(typed: string): DocsHit[] {
  const query = typed.trim().toLowerCase();
  if (query === "") {
    return ENTRIES.filter(({ type }) => type === "page");
  }
  const words = query.split(WORDS);
  return ENTRIES.filter(({ text }) =>
    words.every((word) => text.includes(word))
  )
    .toSorted((a, b) => rank(a, query) - rank(b, query))
    .slice(0, MOST_HITS);
}
