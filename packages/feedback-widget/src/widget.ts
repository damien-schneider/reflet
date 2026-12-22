import { capturePageScreenshot, getPageUrl } from "./screenshot";
import type { Remote, WidgetState } from "./types";
import { EMPTY_CREATE_FORM } from "./types";
import { WidgetCore } from "./widget-core";

const SUBMIT_FAILED = "Couldn’t send your feedback. Try again.";

/** Reads the create form so a re-render can put the typed text back. */
function readCreateDraft(
  root: ShadowRoot | null
): { description: string; title: string } | null {
  const title = root?.querySelector("#feedback-title");
  const description = root?.querySelector("#feedback-description");
  if (
    !(
      title instanceof HTMLInputElement &&
      description instanceof HTMLTextAreaElement
    )
  ) {
    return null;
  }
  return { description: description.value, title: title.value };
}

function createErrorMessage(error: unknown): string {
  // Network failures surface as TypeError("Failed to fetch"), which means nothing to a visitor.
  if (!(error instanceof Error) || error instanceof TypeError) {
    return SUBMIT_FAILED;
  }
  if (error.message.includes("identification")) {
    return "Sign in to submit feedback.";
  }
  return error.message || SUBMIT_FAILED;
}

export class RefletFeedbackWidget extends WidgetCore {
  protected loadView(view: WidgetState["view"]): Promise<void> {
    const isPending = (remote: Remote<unknown> | null) =>
      remote?.status !== "ready" && remote?.status !== "loading";
    if (view === "roadmap" && isPending(this.state.roadmap)) {
      return this.loadRemote(
        async () => (await this.api.getRoadmap()).lanes,
        (remote) => {
          this.state.roadmap = remote;
        }
      );
    }
    if (view === "changelog" && isPending(this.state.changelog)) {
      return this.loadRemote(
        () => this.api.getChangelog(),
        (remote) => {
          this.state.changelog = remote;
        }
      );
    }
    return Promise.resolve();
  }

  private async loadRemote<T>(
    load: () => Promise<T>,
    store: (remote: Remote<T>) => void
  ): Promise<void> {
    store({ status: "loading" });
    this.render();
    try {
      store({ data: await load(), status: "ready" });
    } catch {
      store({ status: "failed" });
    }
    this.render();
  }

  protected async loadFeedback(): Promise<void> {
    try {
      const result = await this.api.listFeedback({
        limit: 50,
        sortBy: "votes",
      });
      this.state.feedbackItems = result.items;
      this.state.isLoading = false;
      this.render();
    } catch (error) {
      this.state.error =
        error instanceof Error ? error.message : "Failed to load feedback";
      this.state.isLoading = false;
      this.render();
    }
  }

  protected async openFeedbackDetail(feedbackId: string): Promise<void> {
    const feedback = this.state.feedbackItems.find((f) => f.id === feedbackId);
    if (!feedback) {
      return;
    }

    this.state.selectedFeedback = feedback;
    this.state.view = "detail";
    this.state.isLoading = true;
    this.render();

    try {
      const comments = await this.api.getComments(feedbackId);
      this.state.selectedFeedbackComments = comments;
    } catch {
      // Ignore error, just show no comments
      this.state.selectedFeedbackComments = [];
    }

    this.state.isLoading = false;
    this.render();
  }

  protected async handleVote(feedbackId: string): Promise<void> {
    try {
      const result = await this.api.vote(feedbackId);

      // Update local state
      const feedback = this.state.feedbackItems.find(
        (f) => f.id === feedbackId
      );
      if (feedback) {
        feedback.hasVoted = result.voted;
        feedback.voteCount = result.voteCount;
      }

      this.config.onVote?.(feedbackId, result.voted);
      this.render();
    } catch (error) {
      // Show login prompt if not authenticated
      if (error instanceof Error && error.message.includes("identification")) {
        if (this.config.loginUrl) {
          this.handleAction("login");
        } else {
          this.state.error = "Please sign in to vote";
          this.render();
        }
      }
    }
  }

  protected async handleCreateSubmit(): Promise<void> {
    const draft = readCreateDraft(this.shadowRoot);
    const title = draft?.title.trim();
    const description = draft?.description.trim();
    if (!(draft && title && description) || this.state.create.isSubmitting) {
      return;
    }

    this.state.create = {
      ...this.state.create,
      ...draft,
      error: null,
      isSubmitting: true,
    };
    this.render();

    let result: { feedbackId: string; isApproved: boolean };
    try {
      result = await this.api.createFeedback({ description, title });
    } catch (error) {
      this.state.create = {
        ...this.state.create,
        error: createErrorMessage(error),
        isSubmitting: false,
      };
      this.render();
      return;
    }

    await this.uploadPendingScreenshot(result.feedbackId);
    this.state.create = EMPTY_CREATE_FORM;
    this.state.view = "list";
    this.state.notice = result.isApproved
      ? "Thanks! Your feedback is posted."
      : "Thanks! Your feedback was sent. It shows up here once the team approves it.";
    this.render();
    this.config.onFeedbackCreated?.({ id: result.feedbackId, title });
    this.surveys.notifyFeedbackSubmitted();
    await this.loadFeedback();
  }

  private async uploadPendingScreenshot(feedbackId: string): Promise<void> {
    const screenshot = this.pendingScreenshot;
    if (!screenshot) {
      return;
    }
    this.pendingScreenshot = null;
    try {
      const storageId = await this.api.uploadScreenshot(screenshot);
      await this.api.saveScreenshot({
        feedbackId,
        filename: "screenshot.png",
        mimeType: "image/png",
        pageUrl: getPageUrl(),
        size: screenshot.size,
        storageId,
      });
    } catch {
      // The feedback is saved; only its screenshot is missing.
    }
  }

  protected async handleCommentSubmit(): Promise<void> {
    if (!(this.shadowRoot && this.state.selectedFeedback)) {
      return;
    }

    const input = this.shadowRoot.querySelector("#comment-input");
    if (!(input instanceof HTMLTextAreaElement)) {
      return;
    }

    const body = input.value.trim();
    if (!body) {
      return;
    }

    try {
      await this.api.addComment(this.state.selectedFeedback.id, body);

      // Refresh comments
      const comments = await this.api.getComments(
        this.state.selectedFeedback.id
      );
      this.state.selectedFeedbackComments = comments;
      this.render();

      // Clear input
      const newInput = this.shadowRoot.querySelector("#comment-input");
      if (newInput instanceof HTMLTextAreaElement) {
        newInput.value = "";
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("identification")) {
        if (this.config.loginUrl) {
          this.handleAction("login");
        } else {
          this.state.error = "Please sign in to comment";
          this.render();
        }
      }
    }
  }

  protected async handleScreenshotCapture(): Promise<void> {
    // Temporarily hide widget to capture clean page
    if (this.container) {
      this.container.style.display = "none";
    }

    const screenshot = await capturePageScreenshot();

    if (this.container) {
      this.container.style.display = "";
    }

    if (screenshot) {
      this.pendingScreenshot = screenshot;
      this.state.create = {
        ...this.state.create,
        ...readCreateDraft(this.shadowRoot),
        hasScreenshot: true,
      };
      this.render();
    }
  }

  /** Records a custom event; surveys triggered by it show when eligible. */
  track(eventName: string): void {
    this.surveys.track(eventName);
  }

  /** Shows a survey by id (including manual ones). Resolves false when it can't be shown now. */
  showSurvey(surveyId: string): Promise<boolean> {
    return this.surveys.show(surveyId);
  }

  dismissSurvey(): void {
    this.surveys.dismiss();
  }
}
