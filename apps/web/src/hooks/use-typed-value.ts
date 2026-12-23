"use client";

import { useState } from "react";

interface Typed {
  /** The owner has not answered with this text yet. */
  isAhead: boolean;
  text: string;
}

interface TypedValue {
  /** Call when somebody leaves the field: the owner has the last word. */
  settle: () => void;
  text: string;
  type: (text: string) => void;
}

/**
 * The text of a field whose owner answers late, like an address that follows in
 * a transition. While somebody types, answers on the way are ignored, so no
 * letter gets lost. Once the owner has caught up, its changes count again.
 *
 * Typing never builds on the state before it: React may pass an updater the
 * state of a render it threw away.
 */
export function useTypedValue(
  value: string,
  onValueChange: (value: string) => void
): TypedValue {
  const [{ isAhead, text }, setTyped] = useState<Typed>({
    isAhead: false,
    text: value,
  });
  if (isAhead === (value === text)) {
    setTyped({ isAhead: false, text: value });
  }
  return {
    settle: () => setTyped({ isAhead: false, text }),
    text,
    type: (next) => {
      setTyped({ isAhead: true, text: next });
      onValueChange(next);
    },
  };
}
