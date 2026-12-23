import type { Workspace } from "@reflet/widget-core/api/workspace";
import type { Release } from "@reflet/widget-core/release/release";
import type {
  Comment,
  CreatedIdea,
  Idea,
  IdeaSort,
  RoadmapLane,
  SimilarIdea,
} from "../api/types";

export type Remote<T> =
  | { status: "loading" }
  | { reason: string; status: "failed" }
  | { data: T; status: "ready" };

export const LOADING = { status: "loading" } as const;

export type Tab = "changelog" | "list" | "roadmap";
export type View = Tab | "create" | "detail" | "sent";

export interface IdeaList {
  hasMore: boolean;
  ideas: Remote<Idea[]>;
  isLoadingMore: boolean;
  /** Another order or search is on its way; what we have stays in sight. */
  isRefreshing: boolean;
  isSearchOpen: boolean;
  search: string;
  sort: IdeaSort;
}

export interface OpenIdea {
  comments: Remote<Comment[]>;
  id: string;
  idea: Remote<Idea>;
  isPosting: boolean;
  postError: string | null;
}

export type DraftField = "details" | "title";

export interface Draft {
  details: string;
  error: string | null;
  files: File[];
  isSending: boolean;
  missing: DraftField | null;
  similar: SimilarIdea[];
  title: string;
}

export const EMPTY_DRAFT: Draft = {
  details: "",
  error: null,
  files: [],
  isSending: false,
  missing: null,
  similar: [],
  title: "",
};

export interface SentIdea extends CreatedIdea {
  isRetrying: boolean;
  /** Pictures that did not make it. The idea did. */
  pendingFiles: File[];
}

/** One line above the bottom of the panel. */
export interface Notice {
  kind: "error" | "sign_in";
  text: string;
}

export interface BoardState {
  /** Comments that are not posted yet, by idea. */
  comments: Readonly<Record<string, string>>;
  draft: Draft;
  isBrandingHidden: boolean;
  isOpen: boolean;
  /** Read position before "What’s new" was opened, so "New" stays while it is read. */
  lastSeen: number;
  list: IdeaList;
  /** The team reads every idea before it goes public. */
  needsApproval: boolean;
  notice: Notice | null;
  open: OpenIdea | null;
  /** Where the back arrow of an idea leads. */
  origin: Tab | "create";
  releases: Remote<Release[]>;
  roadmap: Remote<RoadmapLane[]>;
  sent: SentIdea | null;
  view: View;
  workspace: Workspace | null;
}

export const INITIAL_STATE: BoardState = {
  comments: {},
  draft: EMPTY_DRAFT,
  isBrandingHidden: true,
  isOpen: false,
  lastSeen: 0,
  list: {
    hasMore: false,
    ideas: LOADING,
    isLoadingMore: false,
    isRefreshing: false,
    isSearchOpen: false,
    search: "",
    sort: "votes",
  },
  needsApproval: false,
  notice: null,
  open: null,
  origin: "list",
  releases: LOADING,
  roadmap: LOADING,
  sent: null,
  view: "list",
  workspace: null,
};
