"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { X } from "@phosphor-icons/react";
import type { ClipboardEvent } from "react";
import { useAutosavedText } from "@/features/surveys/hooks/editor/use-autosaved-text";
import { choicesFromPaste } from "@/features/surveys/lib/flow/editing/choices";
import { takeFocus } from "@/lib/take-focus";

interface ChoiceRowProps {
  choice: string;
  /** Takes the cursor as soon as it is there. */
  isNew: boolean;
  number: number;
  /** Enter keeps what was typed and goes on to the next option. */
  onEnter: (text: string) => void;
  onPasteList: (choices: string[]) => void;
  onRemove: () => void;
  onRename: (text: string) => void;
}

export function ChoiceRow({
  choice,
  isNew,
  number,
  onEnter,
  onPasteList,
  onRemove,
  onRename,
}: ChoiceRowProps) {
  const text = useAutosavedText(choice, onRename);
  const name = choice.trim() ? `“${choice}”` : `option ${number}`;

  const pasteList = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = choicesFromPaste(event.clipboardData.getData("text"));
    if (pasted.length > 1) {
      event.preventDefault();
      onPasteList(pasted);
    }
  };

  return (
    <div className="flex items-center gap-1 ps-5">
      <Input
        aria-label={`Option ${number}`}
        className="min-w-0 flex-1"
        onBlur={text.onBlur}
        onChange={(event) => text.onChange(event.target.value)}
        onFocus={isNew ? (event) => event.target.select() : undefined}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onEnter(text.take());
          }
        }}
        onPaste={pasteList}
        ref={isNew ? takeFocus : undefined}
        value={text.value}
      />
      <Button
        aria-label={`Remove ${name}`}
        iconOnly
        onClick={onRemove}
        size="xs"
        variant="ghost"
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}
