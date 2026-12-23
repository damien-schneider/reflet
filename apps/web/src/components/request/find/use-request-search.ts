"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import type { KeyboardEvent } from "react";
import { useState } from "react";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useHighlight } from "@/hooks/use-highlight";
import { useKept } from "@/hooks/use-kept";

const SEARCH_DELAY_MS = 200;
export const CREATE = "create a new request";

const { search } = api.duplicates.compare;

export type FoundRequest = FunctionReturnType<typeof search>[number];

export interface RequestScope
  extends Omit<FunctionArgs<typeof search>, "text"> {
  /** Searched for until somebody types. */
  about?: string;
}

/**
 * Requests found by the server while somebody types. The rows stay until the
 * next ones are there, but Enter waits: it never picks a row of the last search.
 * Spread `command` on the Command.
 */
export function useRequestSearch(
  { about = "", ...scope }: RequestScope,
  canCreate: boolean
) {
  const [typed, setTyped] = useState("");
  const text = typed.trim();
  const query = useDebouncedValue(text, SEARCH_DELAY_MS);
  const answer = useQuery(search, { ...scope, text: query || about });
  const found = useKept(answer);
  const isBehind = answer === undefined || query !== text;
  const highlight = useHighlight([
    ...(found ?? []).map(({ _id }) => _id),
    ...(canCreate ? [CREATE] : []),
  ]);
  return {
    command: {
      onKeyDown: (event: KeyboardEvent) => {
        if (isBehind && event.key === "Enter") {
          event.preventDefault();
        }
      },
      onValueChange: (next: string) =>
        highlight.onValueChange(isBehind ? "" : next),
      value: highlight.value,
    },
    found,
    hasSearched: query !== "",
    setTyped,
    typed,
  };
}
