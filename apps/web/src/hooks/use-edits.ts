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
  const [edits, setEdits] = useState<Edits<Values>>(NO_EDITS);
  return {
    ...readEdits(edits, live),
    change: (change: Partial<Values>) =>
      setEdits((current) => editsAfter(current, change, live)),
    discard: () => setEdits(NO_EDITS),
    /** What was typed while `sent` was on its way is not saved yet: keep it. */
    settle: (sent: Partial<Values>) =>
      setEdits((current) => editsSince(current, sent, live)),
  };
}
