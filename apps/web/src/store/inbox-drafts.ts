import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";
import { z } from "zod";
import type { FilePreview } from "@/lib/file-preview";
import { memoryAtom, tabAtom } from "@/store/tab-atom";

/**
 * A reply and a note are two drafts, so words meant for the team can never be
 * sitting in the reply when somebody presses Enter.
 */
const conversationDraft = z.object({
  /** The one that was written last. */
  mode: z.enum(["note", "reply"]).default("reply"),
  note: z.string(),
  reply: z.string(),
});
const newEmailDraft = z.object({
  body: z.string(),
  subject: z.string(),
  to: z.string(),
});
const savedDrafts = z.object({
  conversations: z.record(z.string(), conversationDraft),
});

type ConversationDraft = z.infer<typeof conversationDraft>;
type DraftKind = ConversationDraft["mode"];
export type NewEmailDraft = z.infer<typeof newEmailDraft>;
type SavedDrafts = z.infer<typeof savedDrafts>;

export const EMPTY_EMAIL: NewEmailDraft = { body: "", subject: "", to: "" };
const NO_DRAFT: ConversationDraft = { mode: "reply", note: "", reply: "" };

const savedDraftsAtom = tabAtom<SavedDrafts>(
  "reflet:inbox-drafts",
  savedDrafts,
  { conversations: {} }
);

/** Every draft by conversation. The list shows them on its rows. */
export const conversationDraftsAtom = atom(
  (get) => get(savedDraftsAtom).conversations
);

/** Conversations whose reply nobody changed since they asked for a suggestion. */
const awaitingRepliesAtom = atom<readonly string[]>([]);

interface DraftEdit {
  conversationId: string;
  edit: (draft: ConversationDraft) => ConversationDraft;
}

/** Answers with the draft as it was. One without words is forgotten. */
const editDraftAtom = atom(
  null,
  (get, set, { conversationId, edit }: DraftEdit): ConversationDraft => {
    const { [conversationId]: current = NO_DRAFT, ...others } = get(
      conversationDraftsAtom
    );
    const next = edit(current);
    set(savedDraftsAtom, {
      conversations:
        next.note || next.reply
          ? { ...others, [conversationId]: next }
          : others,
    });
    if (next.reply !== current.reply) {
      set(awaitingRepliesAtom, (ids) =>
        ids.filter((id) => id !== conversationId)
      );
    }
    return current;
  }
);

interface DraftChange {
  conversationId: string;
  kind: DraftKind;
  /** Left out, the words stay and only become the ones that open next time. */
  text?: string;
}

/** Answers with the text it replaced, for an undo. */
export const writeDraftAtom = atom(
  null,
  (_get, set, { conversationId, kind, text }: DraftChange): string => {
    const before = set(editDraftAtom, {
      conversationId,
      edit: (draft) => {
        const words = text ?? draft[kind];
        return { ...draft, [kind]: words, mode: words ? kind : draft.mode };
      },
    });
    return before[kind];
  }
);

/** Somebody asked for a reply. It may be filled in until they write in it. */
export const awaitReplyAtom = atom(null, (_get, set, conversationId: string) =>
  set(awaitingRepliesAtom, (ids) => [...ids, conversationId])
);

/**
 * Fills in the reply they asked for. A note that is open stays the open one.
 * Answers with the text it replaced, or null when they wrote in it meanwhile.
 */
export const fillReplyAtom = atom(
  null,
  (
    get,
    set,
    { conversationId, text }: { conversationId: string; text: string }
  ): string | null =>
    get(awaitingRepliesAtom).includes(conversationId)
      ? set(editDraftAtom, {
          conversationId,
          edit: (draft) => ({ ...draft, reply: text }),
        }).reply
      : null
);

const savedEmailsAtom = tabAtom<Readonly<Record<string, NewEmailDraft>>>(
  "reflet:new-emails",
  z.record(z.string(), newEmailDraft),
  {}
);

interface NewEmailChange {
  /** Null once it is sent. */
  change: Partial<NewEmailDraft> | null;
  organizationId: Id<"organizations">;
}

/** By workspace, because each one writes from its own domain. */
export const newEmailsAtom = atom(
  (get) => get(savedEmailsAtom),
  (get, set, { change, organizationId }: NewEmailChange) => {
    const { [organizationId]: current = EMPTY_EMAIL, ...others } =
      get(savedEmailsAtom);
    set(
      savedEmailsAtom,
      change
        ? { ...others, [organizationId]: { ...current, ...change } }
        : others
    );
  }
);

export interface DraftFile {
  contentType: string;
  /** Kept so a failed or expired upload can go again without asking. */
  file: File;
  filename: string;
  /** The file on this device. Its address also identifies the entry. */
  preview: FilePreview;
  startedAt: number;
  state: "failed" | "ready" | "uploading";
  upload: Promise<Id<"_storage">>;
}

/** Files on unsent replies, by conversation. A file cannot survive a reload. */
export const draftFilesAtom = memoryAtom<Readonly<Record<string, DraftFile[]>>>(
  {}
);

/** Marked unread on purpose: looking at it does not count as reading it. */
export const heldUnreadAtom = atom<string | null>(null);
