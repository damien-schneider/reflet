import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";
import { z } from "zod";
import type { NewRequestDraft } from "@/features/feedback/new-request/request-draft";
import {
  NEW_REQUEST,
  newRequestDraft,
} from "@/features/feedback/new-request/request-draft";
import type { RequestText } from "@/features/feedback/workspace/fields/request-fields";
import type { KeptEdits } from "@/hooks/use-kept-edits";
import { tabAtom } from "@/store/tab-atom";

type RequestId = Id<"feedback">;

const requestId = z.custom<RequestId>((value) => typeof value === "string");

/** A page of requests as it was left, for the way back from one of them. */
const leftPage = z.object({
  /** With its search and filters. Null when nobody came from the page. */
  href: z.string().nullable(),
  /** The request opened last. The page returns to its row or its card. */
  openedId: requestId.nullable(),
  /** In the order they were on screen, for J and K on a request. */
  order: z.array(requestId),
});

export type LeftPage = z.infer<typeof leftPage>;

const leftBoard = leftPage.extend({
  /** Opened since. Any other request was reached from somewhere else. */
  seenIds: z.array(requestId),
  /** How far down the page and each of its columns were. */
  tops: z.record(z.string(), z.number()),
});

export type LeftBoard = z.infer<typeof leftBoard>;

/**
 * The list as it was left. The roadmap stands next to it, so it takes nothing
 * from the list, until the list is where somebody comes from again.
 */
const listVisit = leftPage.extend({ board: leftBoard.optional() });

type ListVisit = z.infer<typeof listVisit>;

export const listVisitAtom = tabAtom<ListVisit>(
  "reflet:list-visit",
  listVisit,
  { href: null, openedId: null, order: [] }
);

/** Groups people folded or unfolded themselves, by group id. */
export const openRequestGroupsAtom = atom<Readonly<Record<string, boolean>>>(
  {}
);

/** Long groups that show every row. */
export const fullRequestGroupsAtom = atom<ReadonlySet<string>>(
  new Set<string>()
);

const replyWords = z.object({
  /** The files are up already, these are their addresses. */
  files: z.array(z.string()).readonly(),
  /** The reply this one answers. */
  replyTo: z
    .object({
      id: z.custom<Id<"comments">>((value) => typeof value === "string"),
      name: z.string(),
    })
    .nullable(),
  text: z.string(),
});

/**
 * A reply and a note are two drafts, so words meant for the team can never be
 * sitting in the reply when somebody sends it.
 */
const replyDrafts = z.object({
  mode: z.enum(["note", "reply"]),
  note: replyWords,
  reply: replyWords,
});

export type ReplyWords = z.infer<typeof replyWords>;
export type ReplyDrafts = z.infer<typeof replyDrafts>;

export const NO_WORDS: ReplyWords = { files: [], replyTo: null, text: "" };
export const NO_DRAFTS: ReplyDrafts = {
  mode: "reply",
  note: NO_WORDS,
  reply: NO_WORDS,
};

const keptEdits = <Fields extends object>(fields: z.ZodType<Fields>) =>
  z.record(z.string(), z.object({ from: fields, to: fields }));

/** What somebody was writing, for each request. */
export const replyDraftsAtom = tabAtom<Readonly<Record<string, ReplyDrafts>>>(
  "reflet:request-drafts",
  z.record(z.string(), replyDrafts),
  {}
);

/** What we decided about a request, written but not saved. */
export const decisionEditsAtom = tabAtom<KeptEdits<{ decision: string }>>(
  "reflet:request-decisions",
  keptEdits(z.object({ decision: z.string() }).partial()),
  {}
);

/** The title and the words of a request, changed but not saved. */
export const requestTextEditsAtom = tabAtom<KeptEdits<RequestText>>(
  "reflet:request-edits",
  keptEdits(z.object({ description: z.string(), title: z.string() }).partial()),
  {}
);

const savedNewRequestsAtom = tabAtom<Readonly<Record<string, NewRequestDraft>>>(
  "reflet:new-requests",
  z.record(z.string(), newRequestDraft),
  {}
);

/** The workspace, or the lane of the board for one written straight in it. */
export type DraftPlace = Id<"organizations"> | Id<"organizationStatuses">;

/** Null once it is sent. */
type DraftChange = Partial<NewRequestDraft> | null;

/** What stays of a draft that was sent, from how it reads by then. */
export type DraftRest = (current: NewRequestDraft) => DraftChange;

interface NewRequestChange {
  change: DraftChange | DraftRest;
  place: DraftPlace;
}

/**
 * New requests as they were left, by the place they are written in. A change
 * says whether it left something there.
 */
export const newRequestsAtom = atom(
  (get) => get(savedNewRequestsAtom),
  (get, set, { change, place }: NewRequestChange): boolean => {
    const { [place]: current = NEW_REQUEST, ...others } =
      get(savedNewRequestsAtom);
    const next = typeof change === "function" ? change(current) : change;
    set(
      savedNewRequestsAtom,
      next ? { ...others, [place]: { ...current, ...next } } : others
    );
    return next !== null;
  }
);
