import type { SurveyEnding, SurveyQuestion } from "@reflet/survey-core";
import { safeLinkUrl } from "@reflet/survey-core";
import type { SurveySessionSnapshot } from "@reflet/survey-core/client";
import type { Markup } from "@reflet/widget-core/dom/markup";
import { html, trusted } from "@reflet/widget-core/dom/markup";
import { poweredBy } from "@reflet/widget-core/icons/brand";
import { checkIcon, closeIcon } from "@reflet/widget-core/icons/icons";
import { QUESTION_ID, renderField } from "./fields";
import type { OtherChoice } from "./selection";

export interface Step {
  isBrandingHidden: boolean;
  isModal: boolean;
  other: OtherChoice;
  snapshot: SurveySessionSnapshot;
  title: string;
}

const LOADING_STEP = trusted(
  '<div class="rfs-skeleton" role="status" aria-label="Loading survey"><span class="rfs-skeleton-line"></span><span class="rfs-skeleton-line"></span><span class="rfs-skeleton-line"></span></div>'
);

const PROGRESS = trusted(
  '<div class="rfs-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Survey progress"><div class="rfs-progress-fill"></div></div>'
);

const primaryButton = (options: {
  action: string;
  label: string;
  url: string | null;
}): Markup =>
  options.url
    ? html`<a class="rfs-button" data-tone="primary" href="${options.url}" target="_blank" rel="noopener noreferrer" data-action="${options.action}" data-primary data-autofocus>${options.label}</a>`
    : html`<button type="button" class="rfs-button" data-tone="primary" data-action="${options.action}" data-primary data-autofocus>${options.label}</button>`;

const renderHeading = (title: string, description?: string): Markup =>
  html`<div class="rfs-heading"><h2 class="rfs-title" id="${QUESTION_ID}" tabindex="-1">${title}</h2>${description && html`<p class="rfs-description">${description}</p>`}</div>`;

const renderQuestion = (
  question: SurveyQuestion,
  { other, snapshot }: Step
): Markup => {
  const isStatement = question.type === "statement";
  const answer = snapshot.answers.get(question._id);
  const next = isStatement
    ? primaryButton({
        action: "next",
        label: question.config?.buttonLabel ?? "Continue",
        url: safeLinkUrl(question.config?.buttonUrl),
      })
    : html`<button type="button" class="rfs-button" data-tone="primary" data-action="next" data-primary></button>`;
  return html`${PROGRESS}<div class="rfs-step">${renderHeading(question.title, question.description)}${renderField({ answer, other, question })}<p class="rfs-error" role="alert"></p><div class="rfs-footer"><button type="button" class="rfs-button" data-tone="ghost" data-action="back">Back</button>${next}</div></div>`;
};

const renderEnding = (ending: SurveyEnding): Markup => {
  const url = safeLinkUrl(ending.buttonUrl);
  const label = ending.buttonLabel ?? (url ? "Continue" : "Close");
  return html`<div class="rfs-step rfs-ending"><span class="rfs-ending-mark">${checkIcon}</span>${renderHeading(ending.title, ending.description)}${primaryButton({ action: "close", label, url })}</div>`;
};

/** A refused start (the survey ended or is full) can't succeed on retry, so it only offers closing. */
const renderFailedStart = ({
  canRetryStart,
  error,
}: SurveySessionSnapshot): Markup =>
  html`<div class="rfs-step"><p class="rfs-error" role="alert">${error}</p>${canRetryStart && html`<div class="rfs-footer">${primaryButton({ action: "retry", label: "Try again", url: null })}</div>`}</div>`;

const renderBody = (step: Step): Markup => {
  const { ending, phase, question } = step.snapshot;
  if (phase === "question" && question) {
    return renderQuestion(question, step);
  }
  if (phase === "ending" && ending) {
    return renderEnding(ending);
  }
  return phase === "start_failed"
    ? renderFailedStart(step.snapshot)
    : LOADING_STEP;
};

export const renderStep = (step: Step): Markup => {
  const { isBrandingHidden, isModal, snapshot, title } = step;
  const isNamed = Boolean(snapshot.question ?? snapshot.ending);
  return html`<div class="rf-survey" data-variant="floating" role="dialog" aria-modal="${String(isModal)}" ${isNamed ? html`aria-labelledby="${QUESTION_ID}"` : html`aria-label="${title}"`} aria-busy="${String(snapshot.phase === "starting")}"><button type="button" class="rfs-close" data-action="dismiss" aria-label="Close survey">${closeIcon}</button>${renderBody(step)}${poweredBy(isBrandingHidden)}</div>`;
};

/** Changes whenever the respondent moves to a different screen. */
export const stepKeyOf = (snapshot: SurveySessionSnapshot): string =>
  `${snapshot.phase}:${snapshot.question?._id ?? snapshot.ending?.id ?? ""}`;
