import type { PublicSurvey } from "@reflet/survey-core";
import type {
  SurveyTransport,
  SurveyTriggers,
} from "@reflet/survey-core/client";
import {
  createSurveyTriggers,
  SurveyRejectedError,
  SurveySession,
} from "@reflet/survey-core/client";
import type { ApiRequest } from "@reflet/widget-core/api/client";
import {
  SURVEY_CSS,
  SURVEY_LAYER_CSS,
} from "@reflet/widget-core/survey/survey-css";
import type { SurveyCallbacks } from "../config";
import { readSurveys, SurveyApi } from "./api";
import { SurveyView } from "./view";

const REASONED_REFUSALS: readonly unknown[] = [400, 404];

/** The request belongs to the other script of the widget, and so does the class of its errors. */
const isRefusal = (error: unknown): error is Error =>
  error instanceof Error &&
  "status" in error &&
  REASONED_REFUSALS.includes(error.status);

/** The API's 400/404 messages explain why it refused (the survey closed, the answer doesn't fit); respondents see them as written. */
const withServerReason = async <T>(call: () => Promise<T>): Promise<T> => {
  try {
    return await call();
  } catch (error) {
    if (isRefusal(error)) {
      throw new SurveyRejectedError(error.message);
    }
    throw error;
  }
};

interface OpenSurvey {
  container: HTMLElement;
  view: SurveyView;
}

export interface SurveyControllerOptions {
  callbacks?: SurveyCallbacks;
  /** From the first script, which remembers the person when storage is off. */
  getRespondentId: () => string;
  isBrandingHidden: () => boolean;
  request: ApiRequest;
  root: ShadowRoot;
}

/**
 * Arms the triggers of the surveys this respondent may see and shows at most
 * one survey at a time inside the widget's shadow root.
 */
export class SurveyController {
  private readonly api: SurveyApi;
  private readonly callbacks: SurveyCallbacks;
  private readonly getRespondentId: () => string;
  private readonly isBrandingHidden: () => boolean;
  private readonly root: ShadowRoot;
  private readonly styles = document.createElement("style");
  private readonly triggers: SurveyTriggers;
  private surveys: PublicSurvey[] = [];
  private open: OpenSurvey | null = null;
  private isDestroyed = false;

  constructor(options: SurveyControllerOptions) {
    this.api = new SurveyApi(options.request);
    this.callbacks = options.callbacks ?? {};
    this.getRespondentId = options.getRespondentId;
    this.isBrandingHidden = options.isBrandingHidden;
    this.root = options.root;
    this.styles.textContent = SURVEY_CSS + SURVEY_LAYER_CSS;
    this.root.append(this.styles);
    this.triggers = createSurveyTriggers({
      onTrigger: (survey) => this.present(survey),
      surveys: [],
    });
  }

  /** Arms the triggers of the surveys in an answer of the API. */
  start(answer: unknown): void {
    this.arm(readSurveys(answer));
  }

  track(eventName: string): void {
    this.triggers.track(eventName);
  }

  notifyFeedbackSubmitted(): void {
    this.triggers.notifyFeedbackSubmitted();
  }

  /** Shows a survey on demand (manual surveys included). Resolves false when nothing was shown. */
  async show(surveyId: string): Promise<boolean> {
    if (this.open) {
      return false;
    }
    const known = this.surveys.find((survey) => survey._id === surveyId);
    const survey =
      known ??
      (await this.api
        .getActive({ respondentId: this.getRespondentId(), surveyId })
        .catch(() => null));
    return survey ? this.present(survey) : false;
  }

  dismiss(): void {
    this.open?.view.dismiss();
  }

  destroy(): void {
    this.isDestroyed = true;
    this.triggers.destroy();
    this.styles.remove();
    this.open?.view.dismiss();
    this.teardown();
  }

  private arm(surveys: PublicSurvey[]): void {
    this.surveys = surveys;
    this.triggers.setSurveys(surveys);
  }

  private present(survey: PublicSurvey): boolean {
    if (this.open || this.isDestroyed) {
      return false;
    }
    const container = document.createElement("div");
    this.root.append(container);
    const session = new SurveySession({
      callbacks: {
        onAnswer: (event) => this.callbacks.onQuestionAnswer?.(event),
        onComplete: (event) => this.callbacks.onSurveyComplete?.(event),
        onDismiss: (event) => this.callbacks.onSurveyDismiss?.(event),
        onStart: (event) =>
          this.callbacks.onSurveyStart?.({ ...event, title: survey.title }),
      },
      survey,
      transport: this.transport(),
    });
    const view = new SurveyView({
      container,
      isBrandingHidden: this.isBrandingHidden(),
      onClose: () => this.closeAndRefresh(),
      session,
    });
    this.open = { container, view };
    session.start();
    return true;
  }

  private transport(): SurveyTransport {
    return {
      answer: (input) => withServerReason(() => this.api.answer(input)),
      complete: ({ responseId }) =>
        withServerReason(() => this.api.complete(responseId)),
      dismiss: ({ responseId }) => this.api.dismiss(responseId),
      start: ({ surveyId }) =>
        withServerReason(() =>
          this.api.start({
            pageUrl: window.location.href,
            respondentId: this.getRespondentId(),
            surveyId,
            userAgent: navigator.userAgent,
          })
        ),
    };
  }

  /** An answered survey is no longer for this person, and another may be. */
  private async closeAndRefresh(): Promise<void> {
    this.teardown();
    if (this.isDestroyed) {
      return;
    }
    const surveys = await this.api.getEligible(this.getRespondentId());
    if (!this.isDestroyed) {
      this.arm(surveys);
    }
  }

  private teardown(): void {
    if (!this.open) {
      return;
    }
    this.open.view.destroy();
    this.open.container.remove();
    this.open = null;
  }
}
