import type { FeedbackApi } from "../api/feedback-api";
import type { WidgetConfig, WidgetOptions } from "../config";
import { Composer } from "./composer";
import { Ideas } from "./ideas";
import { News } from "./news";
import { IdeaReader } from "./open-idea";
import type { Tab, View } from "./state";
import { BoardStore } from "./store";

const TABS: readonly Tab[] = ["list", "roadmap", "changelog"];

const isTab = (value: string): value is Tab =>
  TABS.some((tab) => tab === value);

interface BoardParams {
  api: FeedbackApi;
  config: WidgetConfig;
  onChange: () => void;
  onSent: () => void;
  options: WidgetOptions;
}

/** Everything the panel can do. The page and the visitor both go through here. */
export class Board {
  readonly composer: Composer;
  readonly ideas: Ideas;
  readonly news: News;
  readonly reader: IdeaReader;
  readonly store: BoardStore;
  private isLoaded = false;

  constructor({ onSent, ...params }: BoardParams) {
    this.store = new BoardStore(params);
    this.ideas = new Ideas(this.store);
    this.news = new News(this.store);
    this.reader = new IdeaReader(this.store);
    this.composer = new Composer(this.store, onSent);
  }

  open(tab?: string): void {
    this.store.set({ isOpen: true });
    if (!this.isLoaded) {
      this.load();
    }
    if (tab !== undefined && isTab(tab)) {
      this.showTab(tab);
    }
  }

  close(): void {
    this.store.set({ isOpen: false, notice: null });
    this.news.leave();
  }

  destroy(): void {
    this.ideas.destroy();
    this.composer.destroy();
  }

  /** Runs what a control says it does. False when it is not a matter of the board. */
  run(action: string, id: string): boolean {
    const run = this.actions[action];
    run?.(id);
    return run !== undefined;
  }

  private readonly actions: Record<string, (id: string) => void> = {
    back: () => this.goBack(),
    create: () => this.startIdea(),
    detach: (index) => this.composer.detach(Number(index)),
    idea: (id) => this.reader.show(id),
    more: () => this.ideas.loadMore(),
    "retry-changelog": () => this.news.loadReleases(),
    "retry-idea": () => this.reader.retry(),
    "retry-list": () => this.ideas.load(),
    "retry-pictures": () => this.composer.retryPictures(),
    "retry-roadmap": () => this.news.loadRoadmap(),
    search: () => this.ideas.toggleSearch(),
    tab: (tab) => this.showTab(tab),
    vote: (id) => this.ideas.vote(id),
  };

  /** Nothing is asked for a visitor who never opens the panel. */
  private load(): void {
    this.isLoaded = true;
    this.ideas.load();
    if (this.store.options.showReleaseNotes) {
      this.news.loadReleases();
    }
  }

  private show(view: View): void {
    if (this.store.state.view === "changelog" && view !== "changelog") {
      this.news.leave();
    }
    this.store.set({ notice: null, view });
  }

  private showTab(tab: string): void {
    if (!isTab(tab)) {
      return;
    }
    this.show(tab);
    if (tab === "roadmap") {
      this.news.loadRoadmap();
    }
    if (tab === "changelog") {
      this.news.loadReleases();
      this.news.read();
    }
  }

  private startIdea(): void {
    this.composer.startWith(this.store.state.list.search);
    this.show("create");
  }

  private goBack(): void {
    const { origin, view } = this.store.state;
    this.show(view === "detail" ? origin : "list");
  }
}
