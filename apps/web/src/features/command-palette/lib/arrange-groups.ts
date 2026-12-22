import type { ContentResults } from "@/features/command-palette/lib/rows/content-rows";
import { contentGroups } from "@/features/command-palette/lib/rows/content-rows";
import type { Findable } from "@/features/command-palette/lib/rows/page-rows";
import { findByName } from "@/features/command-palette/lib/rows/page-rows";
import type {
  SearchGroup,
  SearchRow,
} from "@/features/command-palette/lib/rows/search-row";
import { withRows } from "@/features/command-palette/lib/rows/search-row";
import type { ParsedSearch } from "@/features/command-palette/lib/search-scope";

/** What fits before the pages somebody jumps to all day. */
const START_ACTIONS = 3;
/** Longer lists hide what the server found below them. */
const MAX_BY_NAME = 5;

export interface SearchSources {
  actions: readonly Findable[];
  content: { results: ContentResults; search: ParsedSearch } | null;
  /** Left out where there is no workspace to add it to. */
  onAddRequest?: (title: string) => void;
  pages: readonly Findable[];
  /** The pages to offer before anything is typed. */
  startPages: readonly Findable[];
  /** Other workspaces, by name. */
  workspaces: readonly Findable[];
}

const rowsOf = (items: readonly Findable[]): SearchRow[] =>
  items.map(({ row }) => row);

const startGroups = ({ actions, startPages }: SearchSources): SearchGroup[] =>
  withRows([
    {
      id: "actions",
      label: "Start",
      rows: rowsOf(actions.slice(0, START_ACTIONS)),
    },
    { id: "pages", label: "Go to", rows: rowsOf(startPages) },
  ]);

/** Nothing says it yet: the words become the title of a new request. */
const addRequestGroup = (
  text: string,
  onAddRequest: SearchSources["onAddRequest"]
): SearchGroup => ({
  id: "add",
  label: "Not here yet",
  rows: onAddRequest
    ? [
        {
          id: "add-request",
          mark: { kind: "product", name: "draft" },
          target: { kind: "action", run: () => onAddRequest(text) },
          title: `Add “${text}” as a request`,
          verb: "Add request",
        },
      ]
    : [],
});

const onlyPages = (text: string, pages: readonly Findable[]): SearchGroup[] => {
  const { about, start } = findByName(pages, text);
  const rows = [...start, ...about];
  return withRows([
    { count: String(rows.length), id: "pages", label: "Pages", rows },
  ]);
};

const everywhere = (
  text: string,
  found: SearchGroup[],
  { actions, content, onAddRequest, pages, workspaces }: SearchSources
): SearchGroup[] => {
  const page = findByName(pages, text);
  const action = findByName([...actions, ...workspaces], text);
  const hasRequests = found.some(({ id }) => id === "requests");
  return withRows([
    { id: "pages", label: "Go to", rows: page.start.slice(0, MAX_BY_NAME) },
    { id: "actions", label: "Do", rows: action.start.slice(0, MAX_BY_NAME) },
    ...found,
    {
      id: "about",
      label: "Pages and actions",
      rows: [...page.about, ...action.about].slice(0, MAX_BY_NAME),
    },
    ...(content && !hasRequests ? [addRequestGroup(text, onAddRequest)] : []),
  ]);
};

/**
 * Names first when they say what was typed, then what the server found, then
 * what is only about it. What is there already never moves below the fold.
 */
export const arrangeGroups = (
  { scope, text }: ParsedSearch,
  sources: SearchSources,
  slug: string | undefined
): SearchGroup[] => {
  if (scope === null && text === "") {
    return startGroups(sources);
  }
  if (scope === "pages") {
    return onlyPages(text, sources.pages);
  }
  const { content } = sources;
  const found =
    content && slug ? contentGroups(content.results, content.search, slug) : [];
  return scope === null ? everywhere(text, found, sources) : found;
};
