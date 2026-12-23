"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup } from "@ctrl-ui/react/ui/input-group";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUp } from "@phosphor-icons/react";
import type { KeyboardEvent } from "react";
import { submitWith } from "@/lib/submit-with";

const LONGEST_QUESTION = 80;

interface AskFormProps {
  draft: string;
  onAsk: () => void;
  onCancel: () => void;
  onWrite: (draft: string) => void;
}

export function AskForm({ draft, onAsk, onCancel, onWrite }: AskFormProps) {
  const handleSubmit = () => {
    if (draft.trim()) {
      onAsk();
    }
  };
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
  };
  return (
    <form className="flex flex-col gap-2" onSubmit={submitWith(handleSubmit)}>
      <InputGroup>
        <Input
          aria-label="Your question"
          autoComplete="off"
          enterKeyHint="send"
          maxLength={LONGEST_QUESTION}
          onChange={(event) => onWrite(event.currentTarget.value)}
          onKeyDown={handleKeyDown}
          placeholder="What would you ask for?"
          ref={(input) => input?.focus({ preventScroll: true })}
          value={draft}
        />
        <Button
          aria-label="Ask the crowd"
          disabled={!draft.trim()}
          focusableWhenDisabled
          iconOnly
          size="sm"
          tone="primary"
          type="submit"
          variant="solid"
        >
          <ArrowUp aria-hidden />
        </Button>
      </InputGroup>
      <Text size="caption" tone="muted">
        People turn to you as you write.
      </Text>
    </form>
  );
}
