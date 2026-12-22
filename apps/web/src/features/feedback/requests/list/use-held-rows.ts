"use client";

import { useState } from "react";
import type { RequestGroupId } from "@/features/feedback/requests/list/group-requests";
import type { RequestId } from "@/features/feedback/workspace/types";

/** Long enough to see what changed and to reach Undo. */
const HOLD_MS = 5000;

interface HeldRow {
  _id: RequestId;
  group: RequestGroupId;
}

/** A row that changed stage stays in place for a moment, then joins its group. */
export function useHeldRows() {
  const [held, setHeld] = useState<ReadonlyMap<string, RequestGroupId>>(
    new Map()
  );
  const release = (rows: readonly HeldRow[]) =>
    setHeld((current) => {
      const ids = new Set<string>(rows.map(({ _id }) => _id));
      return new Map([...current].filter(([id]) => !ids.has(id)));
    });
  const hold = (rows: readonly HeldRow[]) => {
    setHeld(
      (current) =>
        new Map([
          ...current,
          ...rows.map(({ _id, group }) => [_id, group] as const),
        ])
    );
    setTimeout(() => release(rows), HOLD_MS);
  };
  return { held, hold };
}
