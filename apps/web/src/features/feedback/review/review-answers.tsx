"use client";

import type { ButtonProps } from "@ctrl-ui/react/ui/button";
import { Button } from "@ctrl-ui/react/ui/button";
import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReviewAnswer } from "@/features/feedback/review/use-review-answers";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useSingleKey } from "@/hooks/use-single-key";

interface ReviewAnswersProps {
  onAnswer: (answer: ReviewAnswer) => void;
  /** What goes public with it, besides the request itself. */
  replies: string | null;
}

/** One key press is one answer, even when the key is held down. */
const once =
  (action: () => void) =>
  ({ repeat }: KeyboardEvent) => {
    if (!repeat) {
      action();
    }
  };

interface AnswerButtonProps
  extends Pick<ButtonProps, "children" | "onClick" | "variant"> {
  letter: string;
}

/** The letter takes the color of its button, so it reads on the dark one too. */
export function AnswerButton({
  children,
  letter,
  ...button
}: AnswerButtonProps) {
  const key = useSingleKey(letter);
  return (
    <Button aria-keyshortcuts={key?.toLowerCase()} size="md" {...button}>
      {children}
      {key ? (
        <span aria-hidden="true" className="-me-1 flex max-md:hidden">
          <Kbd className="[--cui-kbd-border-color:color-mix(in_oklab,currentColor_28%,transparent)] [--cui-kbd-foreground:color-mix(in_oklab,currentColor_72%,transparent)]">
            {key}
          </Kbd>
        </span>
      ) : null}
    </Button>
  );
}

/** Reject on one side, the two that keep it on the other. */
export function ReviewAnswers({ onAnswer, replies }: ReviewAnswersProps) {
  const approve = () => onAnswer("approved");
  const keepPrivate = () => onAnswer("internal");
  const reject = () => onAnswer("rejected");
  useKeyboardShortcuts({
    a: once(approve),
    p: once(keepPrivate),
    r: once(reject),
  });
  return (
    <div className="border-line flex flex-col gap-2 border-t px-3 py-3 sm:px-4">
      {replies ? (
        <Text as="p" className="mx-2 text-end text-pretty" size="label">
          {replies}
        </Text>
      ) : null}
      <div className="flex items-center gap-2">
        <AnswerButton letter="R" onClick={reject} variant="ghost">
          Reject
        </AnswerButton>
        <span className="flex-1" />
        <AnswerButton letter="P" onClick={keepPrivate} variant="surface">
          Keep private
        </AnswerButton>
        <AnswerButton letter="A" onClick={approve} variant="solid">
          Approve
        </AnswerButton>
      </div>
    </div>
  );
}
