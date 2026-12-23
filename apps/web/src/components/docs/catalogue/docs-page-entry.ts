export interface DocsSectionEntry {
  readonly id: string;
  readonly label: string;
  /** 3 lists it under the section before it. */
  readonly level?: 3;
  /** Names people type into the search: methods, options, commands. */
  readonly terms?: string;
}

/**
 * One page of the documentation. The menu, the search, the sitemap, the page
 * head and the list of sections all read this, so they cannot disagree.
 */
export interface DocsPageEntry {
  readonly href: string;
  /** Its name in the menu. */
  readonly label: string;
  readonly sections: readonly DocsSectionEntry[];
  /** The first line of the page, and what a search engine shows. */
  readonly summary: string;
  /** The heading, where the name in the menu is too short for one. */
  readonly title?: string;
}

export type DocsPages = Record<string, DocsPageEntry>;

export const docsPageTitle = ({ label, title }: DocsPageEntry): string =>
  title ?? label;
