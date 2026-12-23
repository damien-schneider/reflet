import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";
import { RESET } from "jotai/utils";
import { z } from "zod";
import { openAuthDialogAtom } from "@/store/auth";
import { savedCommentsAtom } from "@/store/portal-drafts";
import { browserAtom, WAITING_ACTION_KEY } from "@/store/tab-atom";

const feedbackId = z.custom<Id<"feedback">>(
  (value) => typeof value === "string" && value !== ""
);
const commentId = z.custom<Id<"comments">>(
  (value) => typeof value === "string" && value !== ""
);

/** As long as the link in our verification email works. */
const WAIT_MS = 60 * 60 * 1000;

const isInTime = (askedAt: number) => Date.now() - askedAt < WAIT_MS;

const portalAction = z.discriminatedUnion("kind", [
  z.object({ feedbackId, kind: z.literal("vote") }),
  z.object({ feedbackId, kind: z.literal("follow") }),
  z.object({
    body: z.string(),
    feedbackId,
    kind: z.literal("comment"),
    parentId: commentId.optional(),
  }),
]);

/** One that is too old does not fit, so a page that opens removes it. */
const waitingAction = z.object({
  action: portalAction,
  askedAt: z.number().refine(isInTime),
});

/** What a visitor was doing when a sign-in got in the way. */
export type PortalAction = z.infer<typeof portalAction>;

/** In the browser: the link in that email opens another tab. */
const waitingActionAtom = browserAtom<z.infer<typeof waitingAction> | null>(
  WAITING_ACTION_KEY,
  waitingAction.nullable(),
  null
);

/**
 * Asked for before we know who it is, or by somebody signed in. It stays in
 * this tab: any other one would carry it out and report it where nobody looks.
 */
export const keptPortalActionAtom = atom<PortalAction | null>(null);

const commentOf = (action: PortalAction | null | undefined) =>
  action?.kind === "comment" ? action : null;

const waitingCommentAtom = atom((get) =>
  commentOf(get(waitingActionAtom)?.action)
);

/** Nobody signs in after all. The words go back to the drafts of this tab. */
export const cancelWaitingActionAtom = atom(null, (get, set) => {
  const comment = get(waitingCommentAtom);
  if (comment) {
    set(savedCommentsAtom, { id: comment.feedbackId, text: comment.body });
  }
  set(waitingActionAtom, RESET);
});

/** What came too late is gone, its words too: this may be somebody else. */
const takeWaitingActionAtom = atom(null, (get, set): PortalAction | null => {
  const waiting = get(waitingActionAtom);
  if (!(waiting && isInTime(waiting.askedAt))) {
    set(waitingActionAtom, RESET);
    return null;
  }
  set(cancelWaitingActionAtom);
  return waiting.action;
});

/**
 * What is left to do for somebody signed in. Taking it is how nothing is done
 * twice. The words of a comment stay in their box until it is posted.
 */
export const unfinishedActionAtom = atom(
  (get): PortalAction | null => {
    // Read here so the drafts of this tab are loaded before words join them.
    get(savedCommentsAtom);
    return get(keptPortalActionAtom) ?? get(waitingActionAtom)?.action ?? null;
  },
  (get, set): PortalAction | null => {
    const kept = get(keptPortalActionAtom);
    set(keptPortalActionAtom, null);
    return kept ?? set(takeWaitingActionAtom);
  }
);

/**
 * Unsent comments, by idea. Changing one that is about to go out takes it
 * back, so nobody posts an old text.
 */
export const commentDraftsAtom = atom(
  (get): Readonly<Record<string, string>> => {
    const waiting = get(waitingCommentAtom);
    return {
      ...get(savedCommentsAtom),
      ...(waiting && { [waiting.feedbackId]: waiting.body }),
    };
  },
  (get, set, draft: { id: Id<"feedback">; text: string }) => {
    if (get(waitingCommentAtom)?.feedbackId === draft.id) {
      set(waitingActionAtom, RESET);
    }
    if (commentOf(get(keptPortalActionAtom))?.feedbackId === draft.id) {
      set(keptPortalActionAtom, null);
    }
    set(savedCommentsAtom, draft);
  }
);

const SIGN_IN_REASON: Record<PortalAction["kind"], string> = {
  comment: "Sign in to post your comment. It goes out as soon as you’re in.",
  follow: "Sign in to follow this idea.",
  vote: "Sign in to vote. Your vote counts as soon as you’re in.",
};

/** Asks for a sign-in and remembers what for. Without an action, just asks. */
export const signInForAtom = atom(
  null,
  (_get, set, action: PortalAction | null) => {
    set(takeWaitingActionAtom);
    if (action) {
      set(waitingActionAtom, { action, askedAt: Date.now() });
    }
    if (action?.kind === "comment") {
      set(savedCommentsAtom, { id: action.feedbackId, text: "" });
    }
    set(openAuthDialogAtom, {
      message: action ? SIGN_IN_REASON[action.kind] : undefined,
    });
  }
);

/** How many ideas a list shows, so going back finds the same place. */
export const shownIdeasAtom = atom<Readonly<Record<string, number>>>({});

/** The page read before this one, so "back" lands on the same row. */
export const portalPagesAtom = atom<{ now: string; previous: string | null }>({
  now: "",
  previous: null,
});
