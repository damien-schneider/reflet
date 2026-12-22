import type { AnswerValue } from "@reflet/survey-core";
import { accentStyle } from "@reflet/widget-core/theme/accent-style";
import type { WidgetTheme } from "@reflet/widget-core/theme/theme-css";
import type { RefObject } from "react";
import { useEffect, useId, useRef } from "react";
import type { SurveySessionHandle } from "../use-survey-session";
import { cardKeyAction } from "./card-keyboard";
import { SURVEY_CARD_STYLES } from "./card-styles";
import { QuestionStep } from "./question-step";
import { EndingStep, LoadingStep, StartFailedStep } from "./survey-steps";

export type SurveyCardVariant = "floating" | "inline" | "page";
export type SurveyTheme = WidgetTheme;

export interface SurveyCardProps {
  className?: string;
  /** Shows a close button. Closing mid-survey dismisses the response first. */
  onClose?: () => void;
  /** Accent for buttons, selections and progress. Any CSS color. */
  primaryColor?: string;
  session: SurveySessionHandle;
  theme?: SurveyTheme;
  variant?: SurveyCardVariant;
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="18"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
      width="18"
    >
      <path d="M6.75 6.75l10.5 10.5M17.25 6.75l-10.5 10.5" />
    </svg>
  );
}

function SurveyProgress({ progress }: { progress: number }) {
  return (
    <div
      aria-label="Survey progress"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(progress * 100)}
      className="rfs-progress"
      role="progressbar"
    >
      <div
        className="rfs-progress-fill"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

interface CardControls {
  close: (() => void) | null;
  markInteracted: () => void;
}

/** Keyboard shortcuts for the card: answer keys, Enter for next, Escape to close. */
const cardKeyDownHandler =
  (session: SurveySessionHandle, controls: CardControls) =>
  (event: KeyboardEvent): void => {
    controls.markInteracted();
    if (event.isComposing) {
      return;
    }
    const action = cardKeyAction(event, session.snapshot.question);
    if (!action || (action.kind === "close" && !controls.close)) {
      return;
    }
    event.preventDefault();
    if (action.kind === "close") {
      controls.close?.();
      return;
    }
    if (action.kind === "pick") {
      session.setAnswer(action.value);
    }
    session.next();
  };

/** Listens on the whole card, so the keys work from any control in it. */
function useCardControls(
  cardRef: RefObject<HTMLElement | null>,
  session: SurveySessionHandle,
  controls: CardControls
): void {
  useEffect(() => {
    const card = cardRef.current;
    if (!card) {
      return;
    }
    const onKeyDown = cardKeyDownHandler(session, controls);
    card.addEventListener("keydown", onKeyDown);
    card.addEventListener("pointerdown", controls.markInteracted);
    return () => {
      card.removeEventListener("keydown", onKeyDown);
      card.removeEventListener("pointerdown", controls.markInteracted);
    };
  });
}

/** Questions and endings name the card by their heading; other steps use the survey title. */
const cardLabel = (
  session: SurveySessionHandle,
  headingId: string
): { label?: string; labelledBy?: string } =>
  session.snapshot.question || session.snapshot.ending
    ? { labelledBy: headingId }
    : { label: session.survey.title };

/** The step the session is on: loading, a failed start, a question or an ending. */
function CurrentStep({
  headingId,
  headingRef,
  onClose,
  session,
}: {
  headingId: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onClose: () => void;
  session: SurveySessionHandle;
}) {
  const { snapshot } = session;
  const { ending, phase, question } = snapshot;
  const pick = (value: AnswerValue) => {
    session.setAnswer(value);
    session.next();
  };
  return (
    <>
      {phase === "starting" && <LoadingStep />}
      {phase === "start_failed" && (
        <StartFailedStep
          message={snapshot.error}
          onRetry={snapshot.canRetryStart ? () => session.start() : undefined}
        />
      )}
      {ending && (
        <EndingStep
          ending={ending}
          headingId={headingId}
          headingRef={headingRef}
          key={ending.id}
          onClose={onClose}
        />
      )}
      {question && (
        <QuestionStep
          headingId={headingId}
          headingRef={headingRef}
          key={question._id}
          onPick={pick}
          question={question}
          session={session}
        />
      )}
    </>
  );
}

/**
 * Renders any survey session: questions, branching, endings and errors.
 * Ships its own scoped styles, so it works in a shadow root or a page.
 */
export function SurveyCard({
  className,
  onClose,
  primaryColor,
  session,
  theme = "auto",
  variant = "inline",
}: SurveyCardProps) {
  const { snapshot } = session;
  const { phase } = snapshot;
  const headingId = useId();
  const cardRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasInteracted = useRef(false);
  const stepKey = snapshot.question?._id ?? phase;

  useEffect(() => {
    if (stepKey && hasInteracted.current) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [stepKey]);

  const closable = onClose !== undefined || variant === "floating";
  const close = () => {
    session.dismiss();
    onClose?.();
  };
  useCardControls(cardRef, session, {
    close: closable ? close : null,
    markInteracted: () => {
      hasInteracted.current = true;
    },
  });

  if (phase === "dismissed") {
    return null;
  }

  const labelling = cardLabel(session, headingId);
  return (
    <section
      aria-label={labelling.label}
      aria-labelledby={labelling.labelledBy}
      className={["rf-survey", className].filter(Boolean).join(" ")}
      data-theme={theme}
      data-variant={variant}
      ref={cardRef}
      style={accentStyle(theme, primaryColor)}
    >
      <style>{SURVEY_CARD_STYLES}</style>
      {phase === "question" && <SurveyProgress progress={snapshot.progress} />}
      {closable && (
        <button
          aria-label="Close survey"
          className="rfs-close"
          onClick={close}
          type="button"
        >
          <CloseIcon />
        </button>
      )}
      <CurrentStep
        headingId={headingId}
        headingRef={headingRef}
        onClose={close}
        session={session}
      />
    </section>
  );
}
