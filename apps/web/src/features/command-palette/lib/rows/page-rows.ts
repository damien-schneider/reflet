import type { ComponentType } from "react";
import type { SearchRow } from "@/features/command-palette/lib/rows/search-row";
import type { Section } from "@/features/dashboard/lib/navigation/sections";

/** Something to find by its name, not by what is in it. */
export interface Findable {
  keywords: readonly string[];
  row: SearchRow;
}

const WORD_BREAK = /[\s/&,.-]+/;

const wordsOf = (text: string): string[] =>
  text.toLowerCase().split(WORD_BREAK).filter(Boolean);

type Match = "about" | "start" | null;

/**
 * "bill" starts Billing. "invoice" is what Billing is about. Every word typed
 * has to start a word somewhere.
 */
const matchOf = (text: string, { keywords, row }: Findable): Match => {
  if (row.title.toLowerCase().startsWith(text.toLowerCase())) {
    return "start";
  }
  const words = [row.title, row.snippet ?? "", ...keywords].flatMap(wordsOf);
  const isAbout = wordsOf(text).every((typed) =>
    words.some((word) => word.startsWith(typed))
  );
  return isAbout ? "about" : null;
};

interface Found {
  about: SearchRow[];
  /** The name starts with what was typed: these go before the content. */
  start: SearchRow[];
}

export const findByName = (items: readonly Findable[], text: string): Found => {
  const matches = items.map((item) => ({ match: matchOf(text, item), item }));
  const rowsOf = (wanted: Match) =>
    matches.filter(({ match }) => match === wanted).map(({ item }) => item.row);
  return { about: rowsOf("about"), start: rowsOf("start") };
};

const pageRow = (
  section: Section,
  page: Section["pages"][number]
): SearchRow => {
  const isAlone = page.label === section.label;
  return {
    id: `page-${page.href}`,
    mark: { kind: "product", name: section.id },
    meta: isAlone ? undefined : section.label,
    snippet: page.description,
    target: { href: page.href, kind: "link" },
    title: page.label,
    verb: "Open page",
  };
};

/** Every page this person may open in the workspace. */
export const workspacePages = (sections: readonly Section[]): Findable[] =>
  sections.flatMap((section) =>
    section.pages.map((page) => ({
      keywords: [section.label, ...page.keywords],
      row: pageRow(section, page),
    }))
  );

interface PersonalPage {
  href: string;
  icon: ComponentType<{ className?: string }>;
  keywords: readonly string[];
  snippet: string;
  title: string;
}

export const personalPage = ({
  href,
  icon,
  keywords,
  snippet,
  title,
}: PersonalPage): Findable => ({
  keywords,
  row: {
    id: `page-${href}`,
    mark: { icon, kind: "glyph" },
    snippet,
    target: { href, kind: "link" },
    title,
    verb: "Open page",
  },
});

/** One row for each section, by the name the rail gives it. */
export const sectionPages = (sections: readonly Section[]): Findable[] =>
  sections.map(({ goKey, href, id, label, pages }) => ({
    keywords: [],
    row: {
      id: `section-${id}`,
      keys: ["G", goKey.toUpperCase()],
      mark: { kind: "product", name: id },
      snippet: pages[0]?.description,
      target: { href, kind: "link" },
      title: label,
      verb: "Open page",
    },
  }));
