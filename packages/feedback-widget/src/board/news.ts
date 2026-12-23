import { explainLoadFailure } from "@reflet/widget-core/api/client";
import { markSeen, readLastSeen } from "@reflet/widget-core/release/read-state";
import { LOADING } from "./state";
import type { BoardStore } from "./store";

const ROADMAP_FAILED = "The roadmap didn’t load.";
const RELEASES_FAILED = "The release notes didn’t load.";

/** What the team is working on, and what it shipped. */
export class News {
  private readonly store: BoardStore;

  constructor(store: BoardStore) {
    this.store = store;
  }

  async loadRoadmap(): Promise<void> {
    if (this.store.state.roadmap.status === "ready") {
      return;
    }
    this.store.set({ roadmap: { status: "loading" } });
    try {
      const data = await this.store.api.getRoadmap();
      this.store.set({ roadmap: { data, status: "ready" } });
    } catch {
      this.store.set({
        roadmap: {
          reason: explainLoadFailure(ROADMAP_FAILED),
          status: "failed",
        },
      });
    }
  }

  /** Loaded with the panel, for the mark that says something is new. */
  async loadReleases(): Promise<void> {
    const { releases } = this.store.state;
    // LOADING itself means that nobody asked yet. A second answer would come
    // after the first was read, and take the "New" marks away.
    if (releases !== LOADING && releases.status !== "failed") {
      return;
    }
    this.store.set({ releases: { status: "loading" } });
    try {
      const data = await this.store.api.getReleases();
      this.store.set({
        lastSeen: readLastSeen(this.store.config.publicKey),
        releases: { data, status: "ready" },
      });
    } catch {
      this.store.set({
        releases: {
          reason: explainLoadFailure(RELEASES_FAILED),
          status: "failed",
        },
      });
    }
    this.read();
  }

  /** Counts as read once it is on screen. */
  read(): void {
    const { isOpen, releases, view } = this.store.state;
    if (isOpen && view === "changelog" && releases.status === "ready") {
      markSeen(this.store.config.publicKey, releases.data);
    }
  }

  /** "New" and the mark on the tab go away once the visitor leaves the notes. */
  leave(): void {
    const { publicKey } = this.store.config;
    this.store.set({ lastSeen: readLastSeen(publicKey) });
  }
}
