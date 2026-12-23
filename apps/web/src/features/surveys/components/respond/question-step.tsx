import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import type { SurveyQuestion } from "@reflet/survey-core";
import { safeLinkUrl } from "@reflet/survey-core";
import { useEffect, useRef } from "react";
import type { SurveySessionHandle } from "reflet-sdk/surveys";
import { QuestionField } from "@/features/surveys/components/respond/question-field";
import { SendingNote } from "@/features/surveys/components/respond/sending-note";
import { useOneTap } from "@/features/surveys/hooks/respond/use-one-tap";
import { useModifierKeyLabel } from "@/hooks/use-modifier-key-label";

interface QuestionStepProps {
  /** False where the page opens: nobody asked for the caret to move yet. */
  hasFocus: boolean;
  question: SurveyQuestion;
  session: SurveySessionHandle;
}

const nextLabel = (
  { answers, isLastStep }: SurveySessionHandle["snapshot"],
  question: SurveyQuestion
): string => {
  if (question.type === "statement") {
    return question.config?.buttonLabel ?? "Continue";
  }
  if (isLastStep) {
    return "Send answers";
  }
  return question.required || answers.has(question._id) ? "Continue" : "Skip";
};

function EnterHint({ isLongText }: { isLongText: boolean }) {
  const modifier = useModifierKeyLabel();
  return (
    <span
      aria-hidden="true"
      className="flex items-center gap-1.5 max-md:hidden pointer-coarse:hidden"
    >
      <Text as="span" size="caption" tone="muted">
        or press
      </Text>
      {isLongText ? <Kbd>{modifier}</Kbd> : null}
      <Kbd>Enter</Kbd>
    </span>
  );
}

function StepActions({
  question,
  session,
}: Pick<QuestionStepProps, "question" | "session">) {
  const { back, next, snapshot } = session;
  const label = nextLabel(snapshot, question);
  const href =
    question.type === "statement"
      ? safeLinkUrl(question.config?.buttonUrl)
      : null;
  return (
    <div className="flex items-center gap-4">
      {snapshot.canGoBack ? (
        <Button
          aria-label="Previous question"
          iconOnly
          onClick={back}
          size="lg"
          type="button"
          variant="ghost"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4.5" />
        </Button>
      ) : null}
      {href ? (
        <ButtonLink
          className="max-md:flex-1"
          href={href}
          onClick={() => next()}
          rel="noopener noreferrer"
          size="lg"
          target="_blank"
          variant="solid"
        >
          {label}
        </ButtonLink>
      ) : (
        <Button
          className="max-md:flex-1"
          disabled={snapshot.isSubmitting}
          focusableWhenDisabled
          onClick={() => next()}
          size="lg"
          type="button"
          variant={label === "Skip" ? "surface" : "solid"}
        >
          {label}
        </Button>
      )}
      <EnterHint isLongText={question.type === "text"} />
    </div>
  );
}

/** One question with nothing next to it. */
export function QuestionStep({
  hasFocus,
  question,
  session,
}: QuestionStepProps) {
  const headingRef = useRef<HTMLDivElement>(null);
  const pick = useOneTap(session);
  const headingId = `question-${question._id}`;
  const isStatement = question.type === "statement";

  useEffect(() => {
    if (hasFocus && question.type !== "text") {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [hasFocus, question.type]);

  return (
    <section
      aria-labelledby={headingId}
      className="motion-safe:animate-in motion-safe:fade-in-0 flex flex-1 flex-col gap-7 md:flex-none"
    >
      <div
        className="flex flex-col gap-2.5 outline-none"
        ref={headingRef}
        tabIndex={-1}
      >
        {session.snapshot.isResumed ? (
          <Text role="status" size="label" tone="muted">
            Welcome back. Your earlier answers are saved.
          </Text>
        ) : null}
        <Heading
          className="text-balance"
          id={headingId}
          level={1}
          size="heading-1"
        >
          {question.title}
        </Heading>
        {question.description ? (
          <Text className="whitespace-pre-line" size="body-lg" tone="muted">
            {question.description}
          </Text>
        ) : null}
      </div>
      {isStatement ? null : (
        <QuestionField
          hasFocus={hasFocus}
          labelledBy={headingId}
          onChange={session.setAnswer}
          onPick={pick}
          question={question}
          value={session.snapshot.answers.get(question._id)}
        />
      )}
      {session.snapshot.error ? (
        <Text role="alert" tone="danger">
          {session.snapshot.error}
        </Text>
      ) : null}
      <div className="max-md:mt-auto max-md:pt-8">
        <SendingNote isSending={session.snapshot.isSubmitting} />
        <StepActions question={question} session={session} />
      </div>
    </section>
  );
}
