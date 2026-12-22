import { getRespondentId } from "@reflet/survey-core/client";
import { isRecord } from "@reflet/widget-core/api/client";
import type {
  SurveyController,
  SurveyControllerOptions,
} from "./survey/controller";

declare const __SITE_URL__: string;

declare global {
  interface Window {
    RefletSurveys?: typeof SurveyController;
  }
}

const OWN_SCRIPT = "reflet-feedback";
const SURVEY_SCRIPT = "reflet-surveys.v1.js";

// Only set while this file first runs.
const ownScript =
  document.currentScript instanceof HTMLScriptElement &&
  document.currentScript.src.includes(OWN_SCRIPT)
    ? document.currentScript
    : null;

export const eligibleSurveysPath = (respondentId: string): string =>
  `/api/v1/surveys/eligible?${new URLSearchParams({ respondentId })}`;

const loadCode = (): Promise<typeof SurveyController | null> => {
  if (window.RefletSurveys) {
    return Promise.resolve(window.RefletSurveys);
  }
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = new URL(
      SURVEY_SCRIPT,
      ownScript?.src ?? `${__SITE_URL__}/widget/`
    ).href;
    script.nonce = ownScript?.nonce ?? "";
    script.addEventListener("load", () =>
      resolve(window.RefletSurveys ?? null)
    );
    script.addEventListener("error", () => resolve(null));
    document.head.append(script);
  });
};

type LoaderOptions = Omit<SurveyControllerOptions, "getRespondentId" | "root">;

/** Loads the code of surveys with the first one, so pages without surveys never pay for it. */
export class SurveyLoader {
  private readonly options: LoaderOptions;
  private controller: Promise<SurveyController | null> | null = null;
  private isDestroyed = false;
  private root: ShadowRoot | null = null;
  private started: Promise<void> | null = null;

  constructor(options: LoaderOptions) {
    this.options = options;
  }

  attach(root: ShadowRoot): void {
    this.root = root;
  }

  /** Asks which surveys this person may see, and arms them once the widget has its settings. */
  start(settings: Promise<unknown>): void {
    this.started ??= this.load(settings);
  }

  track(eventName: string): void {
    this.whenArmed((controller) => controller.track(eventName));
  }

  notifyFeedbackSubmitted(): void {
    this.whenArmed((controller) => controller.notifyFeedbackSubmitted());
  }

  /** Shows a survey on demand (manual surveys included). Resolves false when nothing was shown. */
  async show(surveyId: string): Promise<boolean> {
    await this.started;
    const controller = await this.getController();
    return (await controller?.show(surveyId)) ?? false;
  }

  dismiss(): void {
    this.controller?.then((controller) => controller?.dismiss());
  }

  destroy(): void {
    this.isDestroyed = true;
    this.controller?.then((controller) => controller?.destroy());
  }

  private async load(settings: Promise<unknown>): Promise<void> {
    const answer = await this.options
      .request(eligibleSurveysPath(getRespondentId()))
      .catch(() => null);
    const hasSurveys =
      isRecord(answer) &&
      Array.isArray(answer.surveys) &&
      answer.surveys.length > 0;
    await settings;
    if (hasSurveys) {
      const controller = await this.getController();
      controller?.start(answer);
    }
  }

  /** Runs after what was asked before it, and never when no survey is waiting. */
  private async whenArmed(
    run: (controller: SurveyController) => void
  ): Promise<void> {
    await this.started;
    const controller = await this.controller;
    if (controller && !this.isDestroyed) {
      run(controller);
    }
  }

  private getController(): Promise<SurveyController | null> {
    this.controller ??= this.createController();
    return this.controller;
  }

  private async createController(): Promise<SurveyController | null> {
    const Controller = await loadCode();
    return Controller && this.root && !this.isDestroyed
      ? new Controller({ ...this.options, getRespondentId, root: this.root })
      : null;
  }
}
