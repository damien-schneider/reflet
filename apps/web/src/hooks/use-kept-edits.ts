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
  const keep = (step: (edits: Edits<Values>) => Edits<Values>) =>
    setKept(({ [id]: edits = NO_EDITS, ...others }) => {
      const next = step(edits);
      return hasChanges(next.to) ? { ...others, [id]: next } : others;
    });
  return {
    ...readEdits(kept[id] ?? NO_EDITS, live),
    change: (change: Partial<Values>) =>
      keep((edits) => editsAfter(edits, change, live)),
    discard: () => setKept(({ [id]: _gone, ...others }) => others),
    hasEdits: id in kept,
    /** What was typed while `sent` was on its way is not saved yet: keep it. */
    settle: (sent: Partial<Values>) =>
      // Without edits left they pressed Cancel meanwhile, so nothing is kept.
      keep((edits) =>
        hasChanges(edits.to) ? editsSince(edits, sent, live) : edits
      ),
  };
}
