import { AnswerButton } from "@/features/feedback/review/review-answers";

interface GoOnProps {
  /** Nothing else waits. */
  isDone: boolean;
  onGoOn: (() => void) | undefined;
}

/** In the place of the answers, so no key reaches the next request early. */
export function GoOn({ isDone, onGoOn }: GoOnProps) {
  return (
    <div className="border-line flex justify-end border-t px-3 py-3 sm:px-4">
      <AnswerButton letter="J" onClick={onGoOn} variant="solid">
        {isDone ? "Done" : "Next request"}
      </AnswerButton>
    </div>
  );
}
