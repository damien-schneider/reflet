import type { SurveySessionSnapshot } from "@reflet/survey-core/client";
import type { Current } from "./selection";
import { isChoiceSelected } from "./selection";

const isOptionChecked = (
  { answer, other, question }: Current,
  option: HTMLElement
): boolean => {
  const value = option.dataset.value ?? "";
  switch (option.dataset.select) {
    case "scale":
      return answer === Number(value);
    case "boolean":
      return answer === (value === "true");
    case "choice": {
      const choice = question.config?.choices?.[Number(value)];
      return choice !== undefined && isChoiceSelected(answer, choice);
    }
    case "other":
      return other.selected;
    default:
      return false;
  }
};

/** Only the picked option, or the first one, is a stop of the Tab key. */
const syncTabStops = (stage: HTMLElement): void => {
  for (const group of stage.querySelectorAll("[data-roving]")) {
    const radios = [...group.querySelectorAll<HTMLElement>('[role="radio"]')];
    const current =
      radios.find((radio) => radio.getAttribute("aria-checked") === "true") ??
      radios[0];
    for (const radio of radios) {
      radio.tabIndex = radio === current ? 0 : -1;
    }
  }
};

const syncOptions = (stage: HTMLElement, current: Current): void => {
  const { answer } = current;
  for (const option of stage.querySelectorAll<HTMLElement>("[data-select]")) {
    option.setAttribute(
      "aria-checked",
      String(isOptionChecked(current, option))
    );
    if (option.dataset.lit !== undefined) {
      option.dataset.lit = String(
        typeof answer === "number" && Number(option.dataset.value) <= answer
      );
    }
  }
  syncTabStops(stage);
};

const syncProgress = (stage: HTMLElement, progress: number): void => {
  stage
    .querySelector(".rfs-progress")
    ?.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
  const fill = stage.querySelector<HTMLElement>(".rfs-progress-fill");
  if (fill) {
    fill.style.transform = `scaleX(${progress})`;
  }
};

const syncButtons = (
  stage: HTMLElement,
  snapshot: SurveySessionSnapshot,
  isStatement: boolean
): void => {
  const back = stage.querySelector<HTMLButtonElement>('[data-action="back"]');
  if (back) {
    back.hidden = !snapshot.canGoBack;
    back.disabled = snapshot.isSubmitting;
  }
  const primary = stage.querySelector("[data-primary]");
  if (primary instanceof HTMLButtonElement) {
    primary.disabled = snapshot.isSubmitting;
    primary.setAttribute("aria-busy", String(snapshot.isSubmitting));
    if (!isStatement) {
      primary.textContent = snapshot.isLastStep ? "Submit" : "Next";
    }
  }
};

const syncText = (stage: HTMLElement, { answer, other }: Current): void => {
  const counter = stage.querySelector<HTMLElement>(".rfs-counter");
  const textarea = stage.querySelector("textarea");
  if (counter && textarea) {
    const { length } = typeof answer === "string" ? answer : "";
    counter.textContent = `${length}/${textarea.maxLength}`;
    counter.dataset.full = String(length >= textarea.maxLength);
  }
  const otherInput = stage.querySelector<HTMLInputElement>(
    "[data-other-answer]"
  );
  if (otherInput) {
    otherInput.hidden = !other.selected;
  }
};

/** Updates the rendered question in place so typing and focus survive every snapshot. */
export const syncQuestionView = (
  stage: HTMLElement,
  snapshot: SurveySessionSnapshot,
  current: Current
): void => {
  syncProgress(stage, snapshot.progress);
  const error = stage.querySelector<HTMLElement>(".rfs-error");
  if (error) {
    error.textContent = snapshot.error ?? "";
    error.hidden = !snapshot.error;
  }
  syncButtons(stage, snapshot, current.question.type === "statement");
  syncOptions(stage, current);
  syncText(stage, current);
};
