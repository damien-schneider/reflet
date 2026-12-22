"use client";

import { usePathname, useSearchParams } from "next/navigation";
import type { IdeasView } from "@/features/portal/ideas/list/ideas-view";
import { readIdeasView } from "@/features/portal/ideas/list/ideas-view";

const toParams = (change: Partial<IdeasView>): Record<string, string> => ({
  ...(change.hidesFinished === undefined
    ? {}
    : { hide_completed: change.hidesFinished ? "1" : "" }),
  ...(change.search === undefined ? {} : { q: change.search }),
  ...(change.sort === undefined
    ? {}
    : { sort: change.sort === "top" ? "" : change.sort }),
  ...(change.statusIds ? { status: change.statusIds.join(",") } : {}),
  ...(change.tagIds ? { tag: "", tags: change.tagIds.join(",") } : {}),
});

export type ChangeView = (change: Partial<IdeasView>) => void;

/**
 * The list lives in the address. It is written without asking the server for
 * the page again, so a filter answers at once.
 */
export function useIdeasView(): [IdeasView, ChangeView] {
  const pathname = usePathname();
  const params = useSearchParams();
  const change: ChangeView = (next) => {
    const query = new URLSearchParams(window.location.search);
    for (const [name, value] of Object.entries(toParams(next))) {
      if (value) {
        query.set(name, value);
      } else {
        query.delete(name);
      }
    }
    const text = query.toString();
    window.history.replaceState(
      null,
      "",
      text ? `${pathname}?${text}` : pathname
    );
  };
  return [readIdeasView(params), change];
}

export const WHOLE_LIST = {
  hidesFinished: false,
  search: "",
  statusIds: [],
  tagIds: [],
} as const satisfies Partial<IdeasView>;
