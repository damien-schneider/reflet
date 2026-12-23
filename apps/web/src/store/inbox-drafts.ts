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

/** Answers with the text it replaced, for an undo. */
export const writeDraftAtom = atom(
  null,
  (
    get,
    set,
    draft: { conversationId: string; kind: DraftKind; text: string }
  ): string => {
    const { [draft.conversationId]: current = NO_DRAFT, ...others } = get(
      conversationDraftsAtom
    );
    const next = {
      ...current,
      [draft.kind]: draft.text,
      mode: draft.text ? draft.kind : current.mode,
    };
    set(savedDraftsAtom, {
      conversations:
        next.note || next.reply
          ? { ...others, [draft.conversationId]: next }
          : others,
    });
    return current[draft.kind];
  }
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
