import type { FeedbackApi } from "../api/feedback-api";
import type { Idea } from "../api/types";
import type { WidgetConfig, WidgetOptions } from "../config";
import type { BoardState, IdeaList, OpenIdea } from "./state";
import { INITIAL_STATE } from "./state";

/** The state of the panel. Every change draws it again. */
export class BoardStore {
  readonly api: FeedbackApi;
  readonly config: WidgetConfig;
  options: WidgetOptions;
  state: BoardState = INITIAL_STATE;
  private readonly onChange: () => void;

  constructor(params: {
    api: FeedbackApi;
    config: WidgetConfig;
    onChange: () => void;
    options: WidgetOptions;
  }) {
    this.api = params.api;
    this.config = params.config;
    this.options = params.options;
    this.onChange = params.onChange;
  }

  set(changes: Partial<BoardState>): void {
    this.state = { ...this.state, ...changes };
    this.onChange();
  }

  setList(changes: Partial<IdeaList>): void {
    this.set({ list: { ...this.state.list, ...changes } });
  }

  /** Changes the idea on screen, unless the visitor left it for another one. */
  setOpen(id: string, changes: Partial<OpenIdea>): void {
    const { open } = this.state;
    if (open?.id === id) {
      this.set({ open: { ...open, ...changes } });
    }
  }

  findIdea(id: string): Idea | null {
    const { list, open } = this.state;
    if (open?.id === id && open.idea.status === "ready") {
      return open.idea.data;
    }
    return list.ideas.status === "ready"
      ? (list.ideas.data.find((idea) => idea.id === id) ?? null)
      : null;
  }

  /** The same idea can be in the list and on screen. Both change. */
  changeIdea(id: string, changes: Partial<Idea>): void {
    const { list, open } = this.state;
    const change = (idea: Idea): Idea =>
      idea.id === id ? { ...idea, ...changes } : idea;
    this.set({
      list:
        list.ideas.status === "ready"
          ? {
              ...list,
              ideas: { data: list.ideas.data.map(change), status: "ready" },
            }
          : list,
      open:
        open?.idea.status === "ready"
          ? {
              ...open,
              idea: { data: change(open.idea.data), status: "ready" },
            }
          : open,
    });
  }
}
