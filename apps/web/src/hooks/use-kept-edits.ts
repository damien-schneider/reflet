"use client";

import type { PrimitiveAtom } from "jotai";
import { useAtom } from "jotai";
import type { Edits, Fields } from "@/lib/draft-changes";
import {
  editsAfter,
  editsSince,
  hasChanges,
  NO_EDITS,
  readEdits,
} from "@/lib/draft-changes";

/**
 * Edits that are not saved yet, by record. Those of a record somebody put back
 * by hand stay here empty, those they canceled are gone: see `settle`.
 */
export type KeptEdits<Values extends object> = Readonly<
  Record<string, Edits<Values>>
>;

export const hasKeptEdits = <Values extends object>(
  kept: KeptEdits<Values>,
  id: string
): boolean => hasChanges(kept[id]?.to ?? {});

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
      setKept(({ [id]: edits = NO_EDITS, ...others }) => ({
        ...others,
        [id]: editsAfter(edits, change, live),
      })),
    discard: () => setKept(({ [id]: _gone, ...others }) => others),
    hasEdits: hasKeptEdits(kept, id),
    /**
     * What was typed while `sent` was on its way is not saved yet: keep it. So
     * is a field that was put back. After Cancel there is nothing to keep.
     */
    settle: (sent: Partial<Values>) =>
      setKept(({ [id]: edits, ...others }) => {
        const left = edits ? editsSince(edits, sent, live) : NO_EDITS;
        return hasChanges(left.to) ? { ...others, [id]: left } : others;
      }),
  };
}
