import type { Workspace } from "@reflet/widget-core/api/workspace";
import type { Release } from "@reflet/widget-core/release/release";

export type Releases =
  | { reason: string; status: "failed" }
  | { data: Release[]; status: "ready" }
  | { status: "loading" };

export interface ChangelogState {
  /** Unknown at first: a workspace that pays never sees the badge flash. */
  isBrandingShown: boolean;
  isOpen: boolean;
  /** The workspace settings are known, so the card shows in its color and corner. */
  isStarted: boolean;
  /** When the visitor last looked, before this time. "New" is measured from it. */
  lastSeen: number;
  releases: Releases;
  unreadCount: number;
  workspace: Workspace | null;
}

export const STARTING_STATE: ChangelogState = {
  isBrandingShown: false,
  isOpen: false,
  isStarted: false,
  lastSeen: 0,
  releases: { status: "loading" },
  unreadCount: 0,
  workspace: null,
};
