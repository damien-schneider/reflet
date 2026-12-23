import type { SurveySession } from "@reflet/survey-core/client";

const DIGIT_KEY = /^[0-9]$/;
const ROVING_STEP_BY_KEY: Record<string, number> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
};

interface KeyboardParams {
  close: () => void;
  dismiss: () => void;
  selectScale: (value: string) => void;
  session: SurveySession;
  stage: HTMLElement;
}

const isTyping = (target: HTMLElement | null): boolean =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

/** The keys of a survey: Escape leaves it, Enter goes on, arrows and digits pick an answer. */
export class SurveyKeyboard {
  private readonly params: KeyboardParams;

  constructor(params: KeyboardParams) {
    this.params = params;
  }

  readonly handle = (event: KeyboardEvent): void => {
    if (event.isComposing) {
      return;
    }
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this.params.dismiss();
    } else if (event.key === "Enter") {
      this.goOn(event, target);
    } else if (!this.moveBetweenOptions(event, target)) {
      this.pickByDigit(event, target);
    }
  };

  private goOn(event: KeyboardEvent, target: HTMLElement | null): void {
    const isNewline =
      target instanceof HTMLTextAreaElement &&
      !(event.metaKey || event.ctrlKey);
    const activatesItself =
      target instanceof HTMLButtonElement ||
      target instanceof HTMLAnchorElement;
    if (isNewline || activatesItself) {
      return;
    }
    event.preventDefault();
    const { close, session } = this.params;
    const { phase } = session.getSnapshot();
    if (phase === "question") {
      session.next();
    } else if (phase === "ending") {
      close();
    } else if (phase === "start_failed") {
      session.start();
    }
  }

  private moveBetweenOptions(
    event: KeyboardEvent,
    target: HTMLElement | null
  ): boolean {
    const step = ROVING_STEP_BY_KEY[event.key];
    const group = target?.closest("[data-roving]");
    if (!(step && target && group)) {
      return false;
    }
    event.preventDefault();
    const radios = [...group.querySelectorAll<HTMLElement>('[role="radio"]')];
    radios.at((radios.indexOf(target) + step) % radios.length)?.focus();
    return true;
  }

  private pickByDigit(event: KeyboardEvent, target: HTMLElement | null): void {
    if (isTyping(target) || !DIGIT_KEY.test(event.key)) {
      return;
    }
    const option = this.params.stage.querySelector(
      `[data-select="scale"][data-value="${event.key}"]`
    );
    if (option) {
      event.preventDefault();
      this.params.selectScale(event.key);
    }
  }
}
