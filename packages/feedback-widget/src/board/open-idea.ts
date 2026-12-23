import {
  explainFailure,
  explainLoadFailure,
  isSignInError,
} from "@reflet/widget-core/api/client";
import { LOADING } from "./state";
import type { BoardStore } from "./store";

const IDEA_FAILED = "This idea didn’t load.";
const COMMENTS_FAILED = "The comments didn’t load.";
const POST_FAILED = "Your comment wasn’t posted.";
export const SIGN_IN_TO_COMMENT = "Sign in to comment.";

/** One idea with its conversation. */
export class IdeaReader {
  private readonly store: BoardStore;

  constructor(store: BoardStore) {
    this.store = store;
  }

  show(id: string): void {
    const known = this.store.findIdea(id);
    const { origin, view } = this.store.state;
    this.store.set({
      notice: null,
      open: {
        comments: LOADING,
        id,
        idea: known ? { data: known, status: "ready" } : LOADING,
        isPosting: false,
        postError: null,
      },
      origin: view === "detail" || view === "sent" ? origin : view,
      view: "detail",
    });
    if (!known) {
      this.loadIdea(id);
    }
    this.loadComments(id);
  }

  /** Loads again what did not load. */
  retry(): void {
    const { open } = this.store.state;
    if (open?.idea.status === "failed") {
      this.loadIdea(open.id);
    }
    if (open?.comments.status === "failed") {
      this.loadComments(open.id);
    }
  }

  /** Keeps a comment that is not posted yet, for when its idea is drawn again. */
  write(text: string, id = this.store.state.open?.id ?? ""): void {
    const { comments } = this.store.state;
    this.store.set({ comments: { ...comments, [id]: text } });
  }

  /** Resolves true once the comment is posted, so the field can be emptied. */
  async comment(): Promise<boolean> {
    const { comments, open } = this.store.state;
    const body = open && comments[open.id]?.trim();
    if (!(open && body) || open.isPosting) {
      return false;
    }
    const { id } = open;
    this.store.setOpen(id, { isPosting: true, postError: null });
    try {
      await this.store.api.addComment(id, body);
    } catch (error) {
      this.store.setOpen(id, {
        isPosting: false,
        postError: isSignInError(error)
          ? SIGN_IN_TO_COMMENT
          : explainFailure(error, POST_FAILED),
      });
      return false;
    }
    this.write("", id);
    const idea = this.store.findIdea(id);
    this.store.changeIdea(id, { commentCount: (idea?.commentCount ?? 0) + 1 });
    await this.loadComments(id);
    this.store.setOpen(id, { isPosting: false });
    return true;
  }

  private async loadIdea(id: string): Promise<void> {
    this.store.setOpen(id, { idea: LOADING });
    try {
      const data = await this.store.api.getIdea(id);
      this.store.setOpen(id, { idea: { data, status: "ready" } });
    } catch {
      this.store.setOpen(id, {
        idea: { reason: explainLoadFailure(IDEA_FAILED), status: "failed" },
      });
    }
  }

  private async loadComments(id: string): Promise<void> {
    try {
      const data = await this.store.api.getComments(id);
      this.store.setOpen(id, { comments: { data, status: "ready" } });
    } catch {
      this.store.setOpen(id, {
        comments: {
          reason: explainLoadFailure(COMMENTS_FAILED),
          status: "failed",
        },
      });
    }
  }
}
