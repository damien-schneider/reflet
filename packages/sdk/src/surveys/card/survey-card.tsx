import type { AnswerValue } from "@reflet/survey-core";
import type { CSSProperties, KeyboardEvent, RefObject } from "react";
import { useEffect, useId, useRef } from "react";
import type { SurveySessionHandle } from "../use-survey-session";
import { cardKeyAction } from "./card-keyboard";
import { SURVEY_CARD_STYLES } from "./card-styles";
import { QuestionStep } from "./question-step";
import { EndingStep, LoadingStep, StartFailedStep } from "./survey-steps";

export type SurveyCardVariant = "floating" | "inline" | "page";
export type SurveyTheme = "auto" | "dark" | "light";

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

const HEX_COLOR = /^#([\da-f]{3}|[\da-f]{6})$/i;
const LIGHT_LUMINANCE_THRESHOLD = 0.6;
const DARK_TEXT = "#18181b";
const LIGHT_TEXT = "#ffffff";

/** Dark text on light brand colors, white text otherwise. */
const readableTextOn = (color: string): string => {
  const match = HEX_COLOR.exec(color.trim());
  if (!match?.[1]) {
    return LIGHT_TEXT;
  }
  const hex =
    match[1].length === 3
      ? [...match[1]].map((digit) => digit + digit).join("")
      : match[1];
  const [red = 0, green = 0, blue = 0] = [0, 2, 4].map(
    (offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
  );
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > LIGHT_LUMINANCE_THRESHOLD ? DARK_TEXT : LIGHT_TEXT;
};

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="16"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="16"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

const themeStyleFor = (
  primaryColor: string | undefined
): CSSProperties & Record<`--${string}`, string> =>
  primaryColor
    ? {
        "--rf-survey-primary": primaryColor,
        "--rf-survey-primary-text": readableTextOn(primaryColor),
      }
    : {};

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
  closable: boolean;
  close: () => void;
  markInteracted: () => void;
}

/** Keyboard shortcuts for the card: answer keys, Enter for next, Escape to close. */
const cardKeyDownHandler =
  (session: SurveySessionHandle, controls: CardControls) =>
  (event: KeyboardEvent<HTMLElement>) => {
    controls.markInteracted();
    if (event.nativeEvent.isComposing) {
      return;
    }
    const action = cardKeyAction(
      {
        ctrlKey: event.ctrlKey,
        key: event.key,
        metaKey: event.metaKey,
        target: event.target,
      },
      session.snapshot.question
    );
    if (!action || (action.kind === "close" && !controls.closable)) {
      return;
    }
    event.preventDefault();
    if (action.kind === "close") {
      controls.close();
      return;
    }
    if (action.kind === "pick") {
      session.setAnswer(action.value);
    }
    session.next();
  };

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
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasInteracted = useRef(false);
  const stepKey = snapshot.question?._id ?? phase;

  useEffect(() => {
    if (stepKey && hasInteracted.current) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [stepKey]);

  if (phase === "dismissed") {
    return null;
  }

  const closable = onClose !== undefined || variant === "floating";
  const close = () => {
    session.dismiss();
    onClose?.();
  };
  const markInteracted = () => {
    hasInteracted.current = true;
  };
  const onKeyDown = cardKeyDownHandler(session, {
    closable,
    close,
    markInteracted,
  });
  const showsProgress = phase === "question" || phase === "ending";
  const labelling = cardLabel(session, headingId);

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: keyboard shortcuts for the controls inside the card
    <section
      aria-label={labelling.label}
      aria-labelledby={labelling.labelledBy}
      className={["rf-survey", className].filter(Boolean).join(" ")}
      data-theme={theme}
      data-variant={variant}
      onKeyDown={onKeyDown}
      onPointerDown={markInteracted}
      style={themeStyleFor(primaryColor)}
    >
      <style>{SURVEY_CARD_STYLES}</style>
      {showsProgress && <SurveyProgress progress={snapshot.progress} />}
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
