"use client";

import { useAtom } from "jotai";
import { useState } from "react";
import type { DraftsAtom } from "@/store/status-drafts";

interface KeptDraftOptions<Draft> {
  draftsAtom: DraftsAtom<Draft>;
  /** What the draft is for. */
  id: string;
  /** What a form without a draft begins with. */
  start: () => Draft;
}

/** A form whose words are still there when somebody comes back to it. */
export function useKeptDraft<Draft>({
  draftsAtom,
  id,
  start,
}: KeptDraftOptions<Draft>) {
  const [drafts, keep] = useAtom(draftsAtom);
  // Holds what has no words yet, such as a picked service.
  const [unwritten, setUnwritten] = useState(start);
  const draft = drafts[id] ?? unwritten;
  return {
    change: (change: Partial<Draft>) => {
      const next = { ...draft, ...change };
      setUnwritten(next);
      keep({ draft: next, id });
    },
    draft,
    forget: () => {
      setUnwritten(start());
      keep({ draft: null, id });
    },
  };
}
