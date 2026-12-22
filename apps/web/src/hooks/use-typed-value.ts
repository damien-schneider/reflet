"use client";

import { useState } from "react";

interface Typed {
  /** What the owner said last. */
  seen: string;
  /** Sent to the owner, who has not answered yet. */
  sent: readonly string[];
  text: string;
}

/** An answer to what was typed here changes nothing. Any other value wins. */
const hear = ({ sent, text }: Typed, value: string): Typed => {
  const answered = sent.lastIndexOf(value);
  return answered === -1
    ? { seen: value, sent: [], text: value }
    : { seen: value, sent: sent.slice(answered + 1), text };
};

/**
 * The text of a field whose owner answers late, like an address that follows in
 * a transition. It shows what was typed at once, so no letter gets lost.
 */
export function useTypedValue(
  value: string,
  onValueChange: (value: string) => void
): [text: string, type: (text: string) => void] {
  const [typed, setTyped] = useState<Typed>({
    seen: value,
    sent: [],
    text: value,
  });
  if (value !== typed.seen) {
    setTyped(hear(typed, value));
  }
  const type = (text: string) => {
    setTyped((current) => ({
      ...current,
      sent: [...current.sent, text],
      text,
    }));
    onValueChange(text);
  };
  return [typed.text, type];
}
