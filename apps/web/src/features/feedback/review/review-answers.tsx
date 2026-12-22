"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Kbd } from "@ctrl-ui/react/ui/kbd";
import type { ReactNode } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import type { ReviewAnswer } from "@/features/feedback/review/use-review-answers";
import { PAGE_KEYS } from "@/features/feedback/workspace/page-keys";

interface ReviewAnswersProps {
  onAnswer: (answer: ReviewAnswer) => void;
}

/** Takes the color of its button, so it reads on the dark one too. */
function KeyHint({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className="-me-1 flex max-md:hidden">
      <Kbd className="[--cui-kbd-border-color:color-mix(in_oklab,currentColor_28%,transparent)] [--cui-kbd-foreground:color-mix(in_oklab,currentColor_72%,transparent)]">
        {children}
      </Kbd>
    </span>
  );
}

/** One key press is one answer, even when the key is held down. */
const once =
  (action: () => void) =>
  ({ repeat }: KeyboardEvent) => {
    if (!repeat) {
      action();
    }
  };

/** Reject on one side, the two that keep it on the other. */
export function ReviewAnswers({ onAnswer }: ReviewAnswersProps) {
  useHotkeys(
    "a",
    once(() => onAnswer("approved")),
    PAGE_KEYS
  );
  useHotkeys(
    "p",
    once(() => onAnswer("internal")),
    PAGE_KEYS
  );
  useHotkeys(
    "r",
    once(() => onAnswer("rejected")),
    PAGE_KEYS
  );
  return (
    <div className="border-line flex items-center gap-2 border-t px-3 py-3 sm:px-4">
      <Button
        aria-keyshortcuts="r"
        onClick={() => onAnswer("rejected")}
        size="md"
        variant="ghost"
      >
        Reject
        <KeyHint>R</KeyHint>
      </Button>
      <span className="flex-1" />
      <Button
        aria-keyshortcuts="p"
        onClick={() => onAnswer("internal")}
        size="md"
        variant="surface"
      >
        Keep private
        <KeyHint>P</KeyHint>
      </Button>
      <Button
        aria-keyshortcuts="a"
        onClick={() => onAnswer("approved")}
        size="md"
        variant="solid"
      >
        Approve
        <KeyHint>A</KeyHint>
      </Button>
    </div>
  );
}
