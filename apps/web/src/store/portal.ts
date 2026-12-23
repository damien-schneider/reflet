import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";
import { RESET } from "jotai/utils";
import { z } from "zod";
import type { TextRest } from "@/components/message/composer/use-composer";
import {
  authDialogOpenAtom,
  closeAuthDialogAtom,
  openAuthDialogAtom,
} from "@/store/auth";
import { savedCommentsAtom } from "@/store/portal-drafts";
import { browserAtom, tabAtom, WAITING_ACTION_KEY } from "@/store/tab-atom";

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

const waitingAction = z.object({
  action: portalAction,
  askedAt: z.number(),
  id: z.string(),
});

/** Those that are too old do not fit, so a page that opens removes them. */
const waitingActions = z
  .array(waitingAction)
  .transform((all) => all.filter(({ askedAt }) => isInTime(askedAt)))
  .refine((inTime) => inTime.length > 0);

type WaitingAction = z.infer<typeof waitingAction>;

/** What a visitor was doing when a sign-in got in the way. */
export type PortalAction = z.infer<typeof portalAction>;

/** In the browser: the link in that email opens another tab. */
const waitingActionsAtom = browserAtom<readonly WaitingAction[]>(
  WAITING_ACTION_KEY,
  waitingActions,
  []
);

/** Which of them was asked for in this tab. Its words show only here. */
const askedIdAtom = tabAtom<string | null>(
  "reflet:asked-action",
  z.string().nullable(),
  null
);

const askedActionAtom = atom((get) => {
  const askedId = get(askedIdAtom);
  return get(waitingActionsAtom).find(({ id }) => id === askedId) ?? null;
});

/** The action this tab wants a sign-in for. That sign-in returns with it. */
export const askedActionIdAtom = atom(
  (get) => get(askedActionAtom)?.id ?? null
);

/**
 * Asked for before we know who it is, or by somebody signed in. It stays in
 * this tab: any other one would carry it out and report it where nobody looks.
 */
export const keptPortalActionAtom = atom<PortalAction | null>(null);

const commentOf = (action: PortalAction | null | undefined) =>
  action?.kind === "comment" ? action : null;

const waitingCommentAtom = atom((get) =>
  commentOf(get(askedActionAtom)?.action)
);

const dropWaitingActionAtom = atom(null, (get, set, dropped: string) => {
  const left = get(waitingActionsAtom).filter(
    ({ askedAt, id }) => id !== dropped && isInTime(askedAt)
  );
  set(waitingActionsAtom, left.length > 0 ? left : RESET);
});

/**
 * What is left to do for whoever comes back from the sign-in it was for.
 * Taking it is how nothing is done twice. The words of a comment stay in their
 * box until it is posted, also when it is too late to post it for them.
 */
export const waitingActionAtom = atom(
  (get) => {
    // Read here so what is stored is loaded before somebody takes from it.
    get(savedCommentsAtom);
    return get(askedActionAtom)?.action ?? null;
  },
  (get, set, id: string): PortalAction | null => {
    const waiting = get(waitingActionsAtom).find((one) => one.id === id);
    if (!waiting) {
      return null;
    }
    const comment = commentOf(waiting.action);
    if (comment) {
      set(savedCommentsAtom, { id: comment.feedbackId, text: comment.body });
    }
    set(dropWaitingActionAtom, id);
    return isInTime(waiting.askedAt) ? waiting.action : null;
  }
);

/** Nobody signs in after all. The words go back to the drafts of this tab. */
export const cancelWaitingActionAtom = atom(null, (get, set) => {
  const askedId = get(askedIdAtom);
  if (askedId) {
    set(waitingActionAtom, askedId);
    set(askedIdAtom, null);
  }
});

/**
 * Closed without signing in, or left for another page. A sign-in closes the
 * dialog before it goes on, and keeps what it was for.
 */
export const giveUpSignInAtom = atom(null, (get, set) => {
  if (get(authDialogOpenAtom)) {
    set(closeAuthDialogAtom);
    set(cancelWaitingActionAtom);
  }
});

/**
 * Unsent comments, by idea. Changing one that is about to go out takes it
 * back, so nobody posts an old text.
 */
export const commentDraftsAtom = atom(
  (get): Readonly<Record<string, string>> => {
    const saved = get(savedCommentsAtom);
    const waiting = get(waitingCommentAtom);
    return waiting ? { ...saved, [waiting.feedbackId]: waiting.body } : saved;
  },
  (get, set, draft: { id: Id<"feedback">; text: string | TextRest }) => {
    if (get(waitingCommentAtom)?.feedbackId === draft.id) {
      set(cancelWaitingActionAtom);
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
  (get, set, action: PortalAction | null) => {
    set(cancelWaitingActionAtom);
    if (action) {
      const id = crypto.randomUUID();
      set(waitingActionsAtom, [
        ...get(waitingActionsAtom),
        { action, askedAt: Date.now(), id },
      ]);
      set(askedIdAtom, id);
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
