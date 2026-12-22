"use client";

import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { characterLimitIssue, MAX_TEXT_CHARS_LIMIT } from "@reflet/survey-core";
import type { KeyboardEvent } from "react";
import { useId, useState } from "react";

const limitIssue = (text: string): string | null =>
  text.trim() === ""
    ? "Enter a character limit."
    : characterLimitIssue(Number(text));

/** Saves on blur or Enter; an invalid limit stays on screen with the reason instead of reverting. */
export function CharacterLimitField({
  onSave,
  saved,
}: {
  onSave: (maxLength: number) => void;
  saved: number;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const issue = draft === null ? null : limitIssue(draft);

  const commit = () => {
    if (draft === null || issue) {
      return;
    }
    const maxLength = Number(draft);
    if (maxLength !== saved) {
      onSave(maxLength);
    }
    setDraft(null);
  };

  const commitOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      commit();
    }
  };

  return (
    <Field invalid={Boolean(issue)}>
      <FieldLabel htmlFor={id}>Character limit</FieldLabel>
      <Input
        id={id}
        inputMode="numeric"
        max={MAX_TEXT_CHARS_LIMIT}
        min={1}
        onBlur={commit}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={commitOnEnter}
        step={1}
        type="number"
        value={draft ?? String(saved)}
      />
      <FieldError match={Boolean(issue)}>{issue}</FieldError>
    </Field>
  );
}
