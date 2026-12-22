import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";
import type { NewRequestDraft } from "@/features/feedback/new-request/request-draft";
import { NEW_REQUEST } from "@/features/feedback/new-request/request-draft";

type RequestId = Id<"feedback">;

/** The list as it was left, so a request knows its way back and its neighbours. */
export interface ListVisit {
  /** With its search and filters. Null when nobody came from the list. */
  href: string | null;
  /** The request opened last. The list returns to its row. */
  openedId: RequestId | null;
  /** In the order they were on screen, for J and K on a request. */
  order: RequestId[];
}

export const NO_VISIT: ListVisit = { href: null, openedId: null, order: [] };

export const listVisitAtom = atom<ListVisit>(NO_VISIT);

/** Groups people folded or unfolded themselves, by group id. */
export const openRequestGroupsAtom = atom<Readonly<Record<string, boolean>>>(
  {}
);

/** Long groups that show every row. */
export const fullRequestGroupsAtom = atom<ReadonlySet<string>>(
  new Set<string>()
);

export interface ReplyDraft {
  /** The files are up already, these are their addresses. */
  files: readonly string[];
  mode: "note" | "reply";
  /** The reply this one answers. */
  replyTo: { id: Id<"comments">; name: string } | null;
  text: string;
}

export const EMPTY_DRAFT: ReplyDraft = {
  files: [],
  mode: "reply",
  replyTo: null,
  text: "",
};

/** What somebody was writing, one draft for each request. */
export const replyDraftsAtom = atom<Readonly<Record<RequestId, ReplyDraft>>>(
  {}
);

/** The new request as it was left. Closing the dialog loses nothing. */
export const newRequestAtom = atom<NewRequestDraft>(NEW_REQUEST);
