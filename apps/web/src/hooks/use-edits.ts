"use client";

import { useState } from "react";
import type { Edits, Fields } from "@/lib/draft-changes";
import {
  editsAfter,
  editsSince,
  NO_EDITS,
  readEdits,
} from "@/lib/draft-changes";

/** A form over a record that others change too: fields nobody touched follow it. */
export function useEdits<Values extends Fields<Values>>(live: Values) {
  /** Null once they pressed Cancel: fields that are put back are edits too. */
  const [edits, setEdits] = useState<Edits<Values> | null>(null);
  return {
    ...readEdits(edits ?? NO_EDITS, live),
    change: (change: Partial<Values>) =>
      setEdits((current) => editsAfter(current ?? NO_EDITS, change, live)),
    discard: () => setEdits(null),
    /** What was typed while `sent` was on its way is not saved yet: keep it. */
    settle: (sent: Partial<Values>) =>
      setEdits((current) => current && editsSince(current, sent, live)),
  };
}
