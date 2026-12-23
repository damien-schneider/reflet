import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";
import { z } from "zod";
import { openAuthDialogAtom } from "@/store/auth";
import { savedCommentsAtom } from "@/store/portal-drafts";
import { browserAtom } from "@/store/tab-atom";

const feedbackId = z.custom<Id<"feedback">>(
  (value) => typeof value === "string" && value !== ""
);
const commentId = z.custom<Id<"comments">>(
  (value) => typeof value === "string" && value !== ""
);

const waitingAction = z.object({
  action: z.discriminatedUnion("kind", [
    z.object({ feedbackId, kind: z.literal("vote") }),
    z.object({ feedbackId, kind: z.literal("follow") }),
    z.object({
      body: z.string(),
      feedbackId,
      kind: z.literal("comment"),
      parentId: commentId.optional(),
    }),
  ]),
  askedAt: z.number(),
});

type WaitingAction = z.infer<typeof waitingAction>;

/** What a visitor was doing when a sign-in got in the way. */
export type PortalAction = WaitingAction["action"];

/** Asked for right after the page opened, before we know who it is. */
export const earlyPortalActionAtom = atom<PortalAction | null>(null);

/** As long as the link in our verification email works. */
const WAIT_MS = 60 * 60 * 1000;

/** In the browser: the link in that email opens another tab. */
const waitingActionAtom = browserAtom<WaitingAction | null>(
  "reflet_portal_action",
  waitingAction.nullable(),
  null
);

const waitingCommentAtom = atom((get) => {
  const action = get(waitingActionAtom)?.action;
  return action?.kind === "comment" ? action : null;
});

/**
 * The action to finish, if a sign-in still holds one up. The words of a comment
 * go along with it, and back into the box when nothing comes of it.
 */
export const waitingPortalActionAtom = atom(
  (get): PortalAction | null => {
    const waiting = get(waitingActionAtom);
    return waiting && Date.now() - waiting.askedAt < WAIT_MS
      ? waiting.action
      : null;
  },
  (get, set, action: PortalAction | null) => {
    const unsent = get(waitingCommentAtom);
    if (unsent) {
      set(savedCommentsAtom, { id: unsent.feedbackId, text: unsent.body });
    }
    if (action?.kind === "comment") {
      set(savedCommentsAtom, { id: action.feedbackId, text: "" });
    }
    set(waitingActionAtom, action && { action, askedAt: Date.now() });
  }
);

/**
 * Unsent comments, by idea. One that waited too long for a sign-in is still
 * here. Changing it takes the waiting one back, so nobody posts an old text.
 */
export const commentDraftsAtom = atom(
  (get): Readonly<Record<string, string>> => {
    const unsent = get(waitingCommentAtom);
    return {
      ...get(savedCommentsAtom),
      ...(unsent && { [unsent.feedbackId]: unsent.body }),
    };
  },
  (get, set, draft: { id: Id<"feedback">; text: string }) => {
    if (get(waitingCommentAtom)?.feedbackId === draft.id) {
      set(waitingActionAtom, null);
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
    set(waitingPortalActionAtom, action);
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
