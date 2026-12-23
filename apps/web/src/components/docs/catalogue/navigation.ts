import { COMPONENT_PAGES } from "@/components/docs/catalogue/component-pages";
import type { DocsPageEntry } from "@/components/docs/catalogue/docs-page-entry";
import { REFERENCE_PAGES } from "@/components/docs/catalogue/reference-pages";
import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { START_PAGES } from "@/components/docs/catalogue/start-pages";
import { WIDGET_PAGES } from "@/components/docs/catalogue/widget-pages";

export interface DocsGroup {
  pages: readonly DocsPageEntry[];
  title: string;
}

/** The menu, in reading order. */
export const DOCS_NAVIGATION: readonly DocsGroup[] = [
  {
    pages: [
      START_PAGES.overview,
      START_PAGES.usingReflet,
      START_PAGES.installWithAgent,
    ],
    title: "Start here",
  },
  {
    pages: [
      WIDGET_PAGES.choose,
      WIDGET_PAGES.feedbackCollector,
      WIDGET_PAGES.feedbackBoard,
      WIDGET_PAGES.chat,
      WIDGET_PAGES.changelog,
    ],
    title: "Widgets",
  },
  {
    pages: [
      SDK_PAGES.overview,
      SDK_PAGES.installation,
      SDK_PAGES.client,
      SDK_PAGES.hooks,
      SDK_PAGES.surveys,
      SDK_PAGES.devtools,
      SDK_PAGES.desktopLive,
    ],
    title: "SDK",
  },
  {
    pages: [
      COMPONENT_PAGES.overview,
      COMPONENT_PAGES.installation,
      COMPONENT_PAGES.theming,
      COMPONENT_PAGES.feedbackCard,
      COMPONENT_PAGES.milestones,
      COMPONENT_PAGES.track,
    ],
    title: "Components",
  },
  {
    pages: [REFERENCE_PAGES.api, REFERENCE_PAGES.webhooks, REFERENCE_PAGES.cli],
    title: "Reference",
  },
];

export const DOCS_PAGES: readonly DocsPageEntry[] = DOCS_NAVIGATION.flatMap(
  ({ pages }) => pages
);

interface PageNeighbors {
  next?: DocsPageEntry;
  previous?: DocsPageEntry;
}

export function neighborsOf(href: string): PageNeighbors {
  const index = DOCS_PAGES.findIndex((page) => page.href === href);
  return index === -1
    ? {}
    : { next: DOCS_PAGES[index + 1], previous: DOCS_PAGES[index - 1] };
}
