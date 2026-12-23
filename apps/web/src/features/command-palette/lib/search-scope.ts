import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionArgs } from "convex/server";

/** A kind of content the server can search on its own. */
export type ContentScope = NonNullable<
  FunctionArgs<typeof api.organizations.content_search.searchWorkspace>["scope"]
>;

export type SearchScope = ContentScope | "pages";

/** What people type before a colon. The first word is the one we show. */
const SCOPE_WORDS: readonly (readonly [
  SearchScope,
  readonly [string, ...string[]],
])[] = [
  ["conversations", ["inbox", "conversations"]],
  ["requests", ["feedback", "requests"]],
  ["people", ["people", "customers"]],
  ["releases", ["changelog", "releases"]],
  ["surveys", ["surveys"]],
  ["pages", ["pages"]],
];

export interface ParsedSearch {
  scope: SearchScope | null;
  text: string;
}

/** "inbox: slack" looks for "slack" in conversations only. */
export const parseSearch = (query: string): ParsedSearch => {
  const colon = query.indexOf(":");
  if (colon > 0) {
    const word = query.slice(0, colon).trim().toLowerCase();
    const match = SCOPE_WORDS.find(([, words]) => words.includes(word));
    if (match) {
      return { scope: match[0], text: query.slice(colon + 1).trim() };
    }
  }
  return { scope: null, text: query.trim() };
};

/** The query that looks for the same words in one kind of content. */
export const narrowTo = (scope: SearchScope, text: string): string => {
  const words = SCOPE_WORDS.find(([candidate]) => candidate === scope)?.[1];
  return words ? `${words[0]}: ${text}` : text;
};
