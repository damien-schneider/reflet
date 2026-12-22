import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";
import {
  atomWithStorage,
  createJSONStorage,
  unstable_withStorageValidator as withStorageValidator,
} from "jotai/utils";
import { z } from "zod";
import { openAuthDialogAtom } from "@/store/auth";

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

/** Long enough to find a password or an email, not to surprise anybody later. */
const WAIT_MS = 20 * 60 * 1000;

const isWaitingAction = (value: unknown): value is WaitingAction | null =>
  value === null || waitingAction.safeParse(value).success;

/** In the session, because signing in with Google leaves the page. */
const waitingActionAtom = atomWithStorage<WaitingAction | null>(
  "reflet_portal_action",
  null,
  withStorageValidator(isWaitingAction)(
    createJSONStorage(() => window.sessionStorage)
  )
);

/** The action to finish, if a sign-in still holds one up. */
export const waitingPortalActionAtom = atom(
  (get): PortalAction | null => {
    const waiting = get(waitingActionAtom);
    return waiting && Date.now() - waiting.askedAt < WAIT_MS
      ? waiting.action
      : null;
  },
  (_get, set, action: PortalAction | null) => {
    set(waitingActionAtom, action && { action, askedAt: Date.now() });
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

export interface IdeaDraft {
  description: string;
  email: string;
  files: readonly string[];
  title: string;
}

export const EMPTY_IDEA: IdeaDraft = {
  description: "",
  email: "",
  files: [],
  title: "",
};

/** By workspace. Reading another page of the portal does not lose the text. */
export const ideaDraftsAtom = atom<Readonly<Record<string, IdeaDraft>>>({});

/** Unsent comments, by idea. */
export const commentDraftsAtom = atom<Readonly<Record<string, string>>>({});

/** The first message to a support team, by workspace, until it is sent. */
export const contactDraftsAtom = atom<Readonly<Record<string, string>>>({});

/** How many ideas a list shows, so going back finds the same place. */
export const shownIdeasAtom = atom<Readonly<Record<string, number>>>({});

/** The page read before this one, so "back" lands on the same row. */
export const portalPagesAtom = atom<{ now: string; previous: string | null }>({
  now: "",
  previous: null,
});
