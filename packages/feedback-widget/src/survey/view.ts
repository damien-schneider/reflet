import { safeLinkUrl } from "@reflet/survey-core";
import type {
  SurveySession,
  SurveySessionSnapshot,
} from "@reflet/survey-core/client";
import { SurveyKeyboard } from "./keyboard";
import type { Current } from "./selection";
import {
  NO_OTHER,
  otherFromAnswer,
  selectOption,
  typeOther,
} from "./selection";
import { renderStep, stepKeyOf } from "./steps";
import { syncQuestionView } from "./sync";

const AUTO_CLOSE_DELAY_MS = 5000;
const FOCUS_ORDER = [
  "[data-autofocus]",
  '[role="radio"][aria-checked="true"]',
  '[role="radio"], [role="checkbox"]',
  "[data-primary]",
  ".rfs-close",
];

const activeElementOf = (node: Node): Element | null =>
  node instanceof ShadowRoot || node instanceof Document
    ? node.activeElement
    : null;

/** Renders a `SurveySession` into `container` and turns respondent input into session calls. */
export class SurveyView {
  private readonly container: HTMLElement;
  private readonly session: SurveySession;
  private readonly isBrandingHidden: boolean;
  private readonly keyboard: SurveyKeyboard;
  private readonly onClose: () => void;
  private readonly stage: HTMLElement;
  private readonly announcer: HTMLElement;
  private readonly unsubscribe: () => void;
  private readonly previousFocus: Element | null;
  private other = NO_OTHER;
  private stepKey = "";
  private autoCloseTimer: number | undefined;
  private isClosed = false;

  constructor(options: {
    container: HTMLElement;
    isBrandingHidden: boolean;
    onClose: () => void;
    session: SurveySession;
  }) {
    this.container = options.container;
    this.session = options.session;
    this.isBrandingHidden = options.isBrandingHidden;
    this.onClose = options.onClose;
    this.previousFocus = document.activeElement;
    this.container.className = "rfs-layer";
    this.container.dataset.position =
      this.session.survey.display.position ?? "bottom_right";
    this.announcer = document.createElement("p");
    this.announcer.className = "sr";
    this.announcer.setAttribute("aria-live", "polite");
    this.stage = document.createElement("div");
    this.container.append(this.stage, this.announcer);
    this.keyboard = new SurveyKeyboard({
      close: () => this.close(),
      dismiss: () => this.dismiss(),
      selectScale: (value) => this.select("scale", value),
      session: this.session,
      stage: this.stage,
    });
    this.container.addEventListener("click", this.handleClick);
    this.container.addEventListener("input", this.handleInput);
    this.container.addEventListener("keydown", this.keyboard.handle);
    this.unsubscribe = this.session.subscribe(this.render);
    this.render();
  }

  dismiss(): void {
    if (this.session.getSnapshot().phase === "ending") {
      this.close();
      return;
    }
    this.session.dismiss();
  }

  destroy(): void {
    this.unsubscribe();
    window.clearTimeout(this.autoCloseTimer);
    this.container.removeEventListener("click", this.handleClick);
    this.container.removeEventListener("input", this.handleInput);
    this.container.removeEventListener("keydown", this.keyboard.handle);
    const hadFocus = this.container.contains(
      activeElementOf(this.container.getRootNode())
    );
    if (hadFocus && this.previousFocus instanceof HTMLElement) {
      this.previousFocus.focus();
    }
  }

  private get isModal(): boolean {
    return this.session.survey.display.position === "center";
  }

  private readonly render = (): void => {
    const snapshot = this.session.getSnapshot();
    if (snapshot.phase === "dismissed") {
      this.close();
      return;
    }
    const stepKey = stepKeyOf(snapshot);
    const isNewStep = stepKey !== this.stepKey;
    const shouldFocus =
      isNewStep &&
      (this.stepKey === ""
        ? this.isModal
        : this.container.contains(
            activeElementOf(this.container.getRootNode())
          ));
    if (isNewStep) {
      this.showStep(snapshot, stepKey);
    }
    if (snapshot.question) {
      syncQuestionView(this.stage, snapshot, {
        answer: snapshot.answers.get(snapshot.question._id),
        other: this.other,
        question: snapshot.question,
      });
    }
    if (shouldFocus) {
      this.focusStep();
    }
  };

  private showStep(snapshot: SurveySessionSnapshot, stepKey: string): void {
    this.stepKey = stepKey;
    if (snapshot.question) {
      this.other = otherFromAnswer(
        snapshot.question,
        snapshot.answers.get(snapshot.question._id)
      );
    }
    this.stage.innerHTML = renderStep({
      isBrandingHidden: this.isBrandingHidden,
      isModal: this.isModal,
      other: this.other,
      snapshot,
      title: this.session.survey.title,
    }).value;
    this.announcer.textContent =
      snapshot.question?.title ?? snapshot.ending?.title ?? "";
    window.clearTimeout(this.autoCloseTimer);
    if (snapshot.ending && !safeLinkUrl(snapshot.ending.buttonUrl)) {
      this.autoCloseTimer = window.setTimeout(
        () => this.close(),
        AUTO_CLOSE_DELAY_MS
      );
    }
  }

  private focusStep(): void {
    for (const selector of FOCUS_ORDER) {
      const element = this.stage.querySelector<HTMLElement>(selector);
      if (element) {
        element.focus();
        return;
      }
    }
  }

  private select(kind: string, value: string): void {
    const current = this.current();
    const selection = current && selectOption(current, { kind, value });
    if (!selection || this.session.getSnapshot().isSubmitting) {
      return;
    }
    this.other = selection.other;
    this.session.setAnswer(selection.answer);
    if (kind === "other" && this.other.selected) {
      this.stage
        .querySelector<HTMLInputElement>("[data-other-answer]")
        ?.focus();
    }
    if (selection.autoAdvance) {
      this.session.next();
    }
  }

  private current(): Current | null {
    const { answers, question } = this.session.getSnapshot();
    return (
      question && {
        answer: answers.get(question._id),
        other: this.other,
        question,
      }
    );
  }

  private runAction(action: string | undefined): void {
    switch (action) {
      case "dismiss":
        this.dismiss();
        return;
      case "back":
        this.session.back();
        return;
      case "next":
        this.session.next();
        return;
      case "retry":
        this.session.start();
        return;
      case "close":
        this.close();
        return;
      default:
        return;
    }
  }

  private close(): void {
    if (this.isClosed) {
      return;
    }
    this.isClosed = true;
    this.onClose();
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-action], [data-select]")
        : null;
    if (!target) {
      return;
    }
    const kind = target.dataset.select;
    if (kind) {
      this.select(kind, target.dataset.value ?? "");
      return;
    }
    this.runAction(target.dataset.action);
  };

  private readonly handleInput = (event: Event): void => {
    const { question, answers } = this.session.getSnapshot();
    const target = event.target;
    if (!question) {
      return;
    }
    if (target instanceof HTMLTextAreaElement) {
      this.session.setAnswer(target.value === "" ? undefined : target.value);
      return;
    }
    if (target instanceof HTMLInputElement && "otherAnswer" in target.dataset) {
      const selection = typeOther(
        question,
        answers.get(question._id),
        target.value
      );
      this.other = selection.other;
      this.session.setAnswer(selection.answer);
    }
  };
}
