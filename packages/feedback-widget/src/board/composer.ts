import { explainFailure, isSignInError } from "@reflet/widget-core/api/client";
import { addFiles } from "@reflet/widget-core/dom/files";
import { pageUrl } from "@reflet/widget-core/dom/page";
import { pageContext } from "./page-context";
import type { Draft, DraftField } from "./state";
import { EMPTY_DRAFT } from "./state";
import type { BoardStore } from "./store";

const SIMILAR_DELAY_MS = 350;
const SHORTEST_TITLE = 4;
const SIMILAR_SHOWN = 2;
const SEND_FAILED = "Your idea wasn’t sent.";
export const SIGN_IN_TO_POST = "Sign in to share an idea.";

/** What the form accepts. Files name their type, people name their format. */
export const PICTURES = {
  kind: "a picture",
  most: 5,
  types: {
    "image/avif": "AVIF",
    "image/gif": "GIF",
    "image/jpeg": "JPEG",
    "image/png": "PNG",
    "image/webp": "WebP",
  },
};

const missingField = (draft: Draft): DraftField | null => {
  if (!draft.title.trim()) {
    return "title";
  }
  return draft.details.trim() ? null : "details";
};

/** Writing an idea, from its first word to its last picture. */
export class Composer {
  private readonly store: BoardStore;
  private readonly onSent: () => void;
  private similarTimer: number | undefined;

  constructor(store: BoardStore, onSent: () => void) {
    this.store = store;
    this.onSent = onSent;
  }

  write(field: DraftField, text: string): void {
    this.change({ [field]: text, missing: null });
    if (field === "title") {
      this.lookForSimilar(text.trim());
    }
  }

  /** Starts from the words of a search that found nothing. */
  startWith(title: string): void {
    if (title && !this.draft.title) {
      this.write("title", title);
    }
  }

  attach(files: Iterable<File>): void {
    this.change(addFiles(this.draft.files, files, PICTURES));
  }

  detach(index: number): void {
    this.change({
      error: null,
      files: this.draft.files.filter((_, position) => position !== index),
    });
  }

  async send(): Promise<void> {
    const { draft } = this;
    const missing = missingField(draft);
    if (missing || draft.isSending) {
      this.change({ missing });
      return;
    }
    this.change({ error: null, isSending: true });
    const title = draft.title.trim();
    try {
      const created = await this.store.api.createIdea({
        context: pageContext(),
        description: draft.details.trim(),
        title,
      });
      const pendingFiles = await this.upload(created.feedbackId, draft.files);
      this.store.set({
        draft: EMPTY_DRAFT,
        sent: { ...created, isRetrying: false, pendingFiles },
        view: "sent",
      });
      this.store.config.onFeedbackCreated?.({ id: created.feedbackId, title });
      this.onSent();
    } catch (error) {
      this.change({
        error: isSignInError(error)
          ? SIGN_IN_TO_POST
          : explainFailure(error, SEND_FAILED),
        isSending: false,
      });
    }
  }

  async retryPictures(): Promise<void> {
    const { sent } = this.store.state;
    if (!sent || sent.isRetrying) {
      return;
    }
    this.store.set({ sent: { ...sent, isRetrying: true } });
    const pendingFiles = await this.upload(sent.feedbackId, sent.pendingFiles);
    this.store.set({ sent: { ...sent, isRetrying: false, pendingFiles } });
  }

  destroy(): void {
    window.clearTimeout(this.similarTimer);
  }

  private get draft(): Draft {
    return this.store.state.draft;
  }

  private change(changes: Partial<Draft>): void {
    this.store.set({ draft: { ...this.draft, ...changes } });
  }

  /** Returns the pictures that did not make it. The idea is already saved. */
  private async upload(ideaId: string, files: File[]): Promise<File[]> {
    const outcomes = await Promise.allSettled(
      files.map((file) => this.store.api.attachPicture(ideaId, file, pageUrl()))
    );
    return files.filter((_, index) => outcomes[index]?.status === "rejected");
  }

  private lookForSimilar(title: string): void {
    window.clearTimeout(this.similarTimer);
    if (title.length < SHORTEST_TITLE) {
      this.change({ similar: [] });
      return;
    }
    this.similarTimer = window.setTimeout(async () => {
      try {
        const similar = await this.store.api.findSimilar(title);
        if (this.draft.title.trim() === title) {
          this.change({ similar: similar.slice(0, SIMILAR_SHOWN) });
        }
      } catch {
        // Only a hint. The idea can be shared without it.
      }
    }, SIMILAR_DELAY_MS);
  }
}
