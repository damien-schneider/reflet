import type { KeyboardEvent } from "react";

type PressedKey = Pick<KeyboardEvent, "ctrlKey" | "key" | "metaKey">;

/** Cmd or Ctrl with Enter: sends a text in which Enter starts a new line. */
export const isModEnter = ({ ctrlKey, key, metaKey }: PressedKey): boolean =>
  key === "Enter" && (metaKey || ctrlKey);

/** For a long text in a form. */
export const submitOnModEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
  if (isModEnter(event)) {
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }
};
