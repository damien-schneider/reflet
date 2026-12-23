"use client";

import type { PrimitiveAtom } from "jotai";
import { useAtom } from "jotai";
import type { Edits, Fields } from "@/lib/draft-changes";
import {
  editsAfter,
  hasChanges,
  NO_EDITS,
  readEdits,
} from "@/lib/draft-changes";

/** Edits that are not saved yet, by record. */
export type KeptEdits<Values extends object> = Readonly<
  Record<string, Edits<Values>>
>;

interface EditedRecord<Values extends object> {
  id: string;
  live: Values;
}

/**
 * Like `useEdits`, for words that must survive a reload or a look at another
 * page: they wait in an atom until they are saved or discarded.
 */
export function useKeptEdits<Values extends Fields<Values>>(
  keptAtom: PrimitiveAtom<KeptEdits<Values>>,
  { id, live }: EditedRecord<Values>
) {
  const [kept, setKept] = useAtom(keptAtom);
  return {
    ...readEdits(kept[id] ?? NO_EDITS, live),
    change: (change: Partial<Values>) =>
      setKept(({ [id]: edits = NO_EDITS, ...others }) => {
        const next = editsAfter(edits, change, live);
        return hasChanges(next.to) ? { ...others, [id]: next } : others;
      }),
    discard: () => setKept(({ [id]: _gone, ...others }) => others),
    hasEdits: id in kept,
  };
}
