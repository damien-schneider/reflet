import {
  explainFailure,
  explainLoadFailure,
  isSignInError,
} from "@reflet/widget-core/api/client";
import type { Idea, IdeaSort } from "../api/types";
import { LOADING } from "./state";
import type { BoardStore } from "./store";

const SEARCH_DELAY_MS = 250;
const LIST_FAILED = "The ideas didn’t load.";
const VOTE_FAILED = "Your vote didn’t go through.";
export const SIGN_IN_TO_VOTE = "Sign in to vote for ideas.";

const isSort = (value: string): value is IdeaSort =>
  value === "votes" || value === "newest" || value === "comments";

/** The list: its order, its search, its pages and its votes. */
export class Ideas {
  private readonly store: BoardStore;
  private searchTimer: number | undefined;
  /** Only the last request may answer: a slow one must not undo a newer search. */
  private request = 0;
  private readonly voting = new Set<string>();

  constructor(store: BoardStore) {
    this.store = store;
  }

  async load(): Promise<void> {
    this.request += 1;
    const { request } = this;
    const { list } = this.store.state;
    if (list.ideas.status === "ready") {
      this.store.setList({ isRefreshing: true });
    } else {
      this.store.setList({ ideas: LOADING });
    }
    try {
      const { hasMore, items } = await this.fetchPage(0);
      if (request === this.request) {
        this.store.setList({
          hasMore,
          ideas: { data: items, status: "ready" },
          isRefreshing: false,
        });
      }
    } catch {
      if (request === this.request) {
        this.store.setList({
          ideas: {
            reason: explainLoadFailure(LIST_FAILED),
            status: "failed",
          },
          isRefreshing: false,
        });
      }
    }
  }

  async loadMore(): Promise<void> {
    const { ideas, isLoadingMore } = this.store.state.list;
    if (ideas.status !== "ready" || isLoadingMore) {
      return;
    }
    const { request } = this;
    this.store.set({ notice: null });
    this.store.setList({ isLoadingMore: true });
    try {
      const { hasMore, items } = await this.fetchPage(ideas.data.length);
      if (request === this.request) {
        this.append(items, hasMore);
      }
    } catch (error) {
      this.store.set({
        notice: { kind: "error", text: explainFailure(error, LIST_FAILED) },
      });
    }
    this.store.setList({ isLoadingMore: false });
  }

  sort(value: string): void {
    if (isSort(value)) {
      this.store.setList({ sort: value });
      this.load();
    }
  }

  toggleSearch(): void {
    const { isSearchOpen, search } = this.store.state.list;
    this.store.setList({ isSearchOpen: !isSearchOpen, search: "" });
    if (search) {
      this.load();
    }
  }

  search(text: string): void {
    window.clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => {
      this.store.setList({ search: text.trim() });
      this.load();
    }, SEARCH_DELAY_MS);
  }

  /** Shows the vote at once, and takes it back if Reflet refuses it. */
  async vote(id: string): Promise<void> {
    const { api, config, options } = this.store;
    const idea = this.store.findIdea(id);
    if (!idea || this.voting.has(id)) {
      return;
    }
    if (!options.isSignedIn) {
      this.askToSignIn();
      return;
    }
    const { hasVoted, voteCount } = idea;
    this.voting.add(id);
    this.store.set({ notice: null });
    this.store.changeIdea(id, {
      hasVoted: !hasVoted,
      voteCount: Math.max(0, voteCount + (hasVoted ? -1 : 1)),
    });
    try {
      const result = await api.toggleVote(id);
      this.store.changeIdea(id, {
        hasVoted: result.voted,
        voteCount: result.voteCount,
      });
      config.onVote?.(id, result.voted);
    } catch (error) {
      this.store.changeIdea(id, { hasVoted, voteCount });
      this.refuseVote(error);
    }
    this.voting.delete(id);
  }

  destroy(): void {
    window.clearTimeout(this.searchTimer);
  }

  private askToSignIn(): void {
    this.store.set({ notice: { kind: "sign_in", text: SIGN_IN_TO_VOTE } });
  }

  private refuseVote(error: unknown): void {
    if (isSignInError(error)) {
      this.askToSignIn();
      return;
    }
    this.store.set({
      notice: { kind: "error", text: explainFailure(error, VOTE_FAILED) },
    });
  }

  private fetchPage(offset: number) {
    const { search, sort } = this.store.state.list;
    return this.store.api.listIdeas({ offset, search, sort });
  }

  /** Votes move ideas between two pages, so one can come twice. */
  private append(items: Idea[], hasMore: boolean): void {
    const { ideas } = this.store.state.list;
    const known = ideas.status === "ready" ? ideas.data : [];
    const ids = new Set(known.map((idea) => idea.id));
    this.store.setList({
      hasMore,
      ideas: {
        data: [...known, ...items.filter((idea) => !ids.has(idea.id))],
        status: "ready",
      },
    });
  }
}
