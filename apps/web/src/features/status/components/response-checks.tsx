"use client";

import { Field, FieldDescription, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { useId } from "react";
import type { ResponseChecksDraft } from "@/features/status/lib/response-checks";

const MAX_KEYWORD_CHARS = 200;

export function ResponseChecksFields({
  draft,
  onDraftChange,
}: {
  draft: ResponseChecksDraft;
  onDraftChange: (draft: ResponseChecksDraft) => void;
}) {
  const statusCodesId = useId();
  const keywordId = useId();

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor={statusCodesId}>Expected status codes</FieldLabel>
        <Input
          autoComplete="off"
          id={statusCodesId}
          inputMode="numeric"
          onChange={(event) =>
            onDraftChange({ ...draft, statusCodes: event.target.value })
          }
          placeholder="Any 2xx or 3xx"
          spellCheck={false}
          value={draft.statusCodes}
        />
        <FieldDescription>Separate codes with commas.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={keywordId}>Response contains</FieldLabel>
        <Input
          autoComplete="off"
          id={keywordId}
          maxLength={MAX_KEYWORD_CHARS}
          onChange={(event) =>
            onDraftChange({ ...draft, keyword: event.target.value })
          }
          placeholder="Optional keyword"
          spellCheck={false}
          value={draft.keyword}
        />
        <FieldDescription>
          Case-sensitive. Keyword checks pass on 2xx responses only.
        </FieldDescription>
      </Field>
    </div>
  );
}
