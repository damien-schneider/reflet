import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";
import { z } from "zod";
import type { TextRest } from "@/components/message/composer/use-composer";
import type { FilePreview } from "@/lib/file-preview";
import { memoryAtom, tabAtom } from "@/store/tab-atom";

/**
 * A reply and a note are two drafts, so words meant for the team can never be
 * sitting in the reply when somebody presses Enter.
 */
const conversationDraft = z.object({
  /** The one that opens. */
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

/** The one that is open, for each conversation that is on screen. */
export const openKindsAtom = atom<Readonly<Record<string, DraftKind>>>({});

/** Conversations whose reply still reads as it did when they asked for one. */
const awaitingRepliesAtom = atom<readonly string[]>([]);

/** Somebody asked for a reply. It may be filled in until they write in it. */
export const awaitReplyAtom = atom(null, (_get, set, conversationId: string) =>
  set(awaitingRepliesAtom, (ids) => [...ids, conversationId])
);

/** They wrote the reply themselves, or it is on its way to the customer. */
export const stopAwaitingAtom = atom(
  null,
  (_get, set, conversationId: string) =>
    set(awaitingRepliesAtom, (ids) => ids.filter((id) => id !== conversationId))
);

interface DraftEdit {
  conversationId: string;
  edit: (draft: ConversationDraft) => ConversationDraft;
}

/**
 * Answers with the draft as it was. One without words is forgotten. The one on
 * screen is the one that opens next time, unless it is empty.
 */
const editDraftAtom = atom(
  null,
  (get, set, { conversationId, edit }: DraftEdit): ConversationDraft => {
    const { [conversationId]: current = NO_DRAFT, ...others } = get(
      conversationDraftsAtom
    );
    const edited = edit(current);
    const open = get(openKindsAtom)[conversationId];
    const next = open && edited[open] ? { ...edited, mode: open } : edited;
    set(savedDraftsAtom, {
      conversations:
        next.note || next.reply
          ? { ...others, [conversationId]: next }
          : others,
    });
    if (next.reply !== current.reply) {
      set(stopAwaitingAtom, conversationId);
    }
    return current;
  }
);

/**
 * Shows the drafts of a conversation, and hands back what to call when they
 * leave the screen. In between only people open the other one: a note is
 * emptied once it is saved, and a suggestion comes late.
 */
export const showDraftsAtom = atom(null, (get, set, conversationId: string) => {
  const { mode } = get(conversationDraftsAtom)[conversationId] ?? NO_DRAFT;
  set(openKindsAtom, (kinds) => ({ ...kinds, [conversationId]: mode }));
  return () =>
    set(openKindsAtom, ({ [conversationId]: _left, ...others }) => others);
});

interface DraftChoice {
  conversationId: string;
  kind: DraftKind;
}

/** Somebody chose the reply or the note, in the composer or in a notice. */
export const openDraftAtom = atom(
  null,
  (_get, set, { conversationId, kind }: DraftChoice) => {
    set(openKindsAtom, (kinds) => ({ ...kinds, [conversationId]: kind }));
    set(editDraftAtom, { conversationId, edit: (draft) => draft });
  }
);

interface DraftChange extends DraftChoice {
  text: string | TextRest;
}

/** Answers with the text it replaced, for an undo. */
export const writeDraftAtom = atom(
  null,
  (_get, set, { conversationId, kind, text }: DraftChange): string =>
    set(editDraftAtom, {
      conversationId,
      edit: (draft) => ({
        ...draft,
        [kind]: typeof text === "string" ? text : text(draft[kind]),
      }),
    })[kind]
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
      ? set(writeDraftAtom, { conversationId, kind: "reply", text })
      : null
);

const savedEmailsAtom = tabAtom<Readonly<Record<string, NewEmailDraft>>>(
  "reflet:new-emails",
  z.record(z.string(), newEmailDraft),
  {}
);

interface NewEmailChange {
  change: Partial<NewEmailDraft>;
  organizationId: Id<"organizations">;
}

/** By workspace, because each one writes from its own domain. */
export const newEmailsAtom = atom(
  (get) => get(savedEmailsAtom),
  (get, set, { change, organizationId }: NewEmailChange) => {
    const emails = get(savedEmailsAtom);
    const current = emails[organizationId] ?? EMPTY_EMAIL;
    set(savedEmailsAtom, {
      ...emails,
      [organizationId]: { ...current, ...change },
    });
  }
);

interface SentEmail {
  organizationId: Id<"organizations">;
  sent: NewEmailDraft;
}

/** It went out. One that reads differently by now is the next one, and stays. */
export const forgetEmailAtom = atom(
  null,
  (get, set, { organizationId, sent }: SentEmail) => {
    const { [organizationId]: current, ...others } = get(savedEmailsAtom);
    if (
      current?.body === sent.body &&
      current.subject === sent.subject &&
      current.to === sent.to
    ) {
      set(savedEmailsAtom, others);
    }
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
