import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";
import {
  atomWithStorage,
  createJSONStorage,
  unstable_withStorageValidator as withStorageValidator,
} from "jotai/utils";
import { z } from "zod";
import type { FilePreview } from "@/lib/file-preview";

/**
 * A reply and a note are two drafts, so words meant for the team can never be
 * sitting in the reply when somebody presses Enter.
 */
const conversationDraft = z.object({ note: z.string(), reply: z.string() });
const newEmailDraft = z.object({
  body: z.string(),
  subject: z.string(),
  to: z.string(),
});
const savedDrafts = z.object({
  conversations: z.record(z.string(), conversationDraft),
  newEmail: newEmailDraft,
});

export type DraftKind = keyof z.infer<typeof conversationDraft>;
export type NewEmailDraft = z.infer<typeof newEmailDraft>;
type SavedDrafts = z.infer<typeof savedDrafts>;

export const EMPTY_EMAIL: NewEmailDraft = { body: "", subject: "", to: "" };
const NO_DRAFT = { note: "", reply: "" };

/** The tab remembers drafts through a reload and forgets them when it closes. */
const tabStorage = {
  getItem: (key: string) => {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  removeItem: (key: string) => {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Storage is blocked, so there was nothing to remove.
    }
  },
  setItem: (key: string, value: string) => {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // Storage is blocked or full. The draft still lives in memory.
    }
  },
};

const isSavedDrafts = (value: unknown): value is SavedDrafts =>
  savedDrafts.safeParse(value).success;

const savedDraftsAtom = atomWithStorage<SavedDrafts>(
  "reflet:inbox-drafts",
  { conversations: {}, newEmail: EMPTY_EMAIL },
  withStorageValidator(isSavedDrafts)(
    createJSONStorage<unknown>(() => tabStorage)
  )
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
    const saved = get(savedDraftsAtom);
    const { [draft.conversationId]: current = NO_DRAFT, ...others } =
      saved.conversations;
    const next = { ...current, [draft.kind]: draft.text };
    set(savedDraftsAtom, {
      ...saved,
      conversations:
        next.note || next.reply
          ? { ...others, [draft.conversationId]: next }
          : others,
    });
    return current[draft.kind];
  }
);

export const newEmailDraftAtom = atom(
  (get) => get(savedDraftsAtom).newEmail,
  (get, set, change: Partial<NewEmailDraft>) => {
    const saved = get(savedDraftsAtom);
    set(savedDraftsAtom, {
      ...saved,
      newEmail: { ...saved.newEmail, ...change },
    });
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
export const draftFilesAtom = atom<Readonly<Record<string, DraftFile[]>>>({});

/** Marked unread on purpose: looking at it does not count as reading it. */
export const heldUnreadAtom = atom<string | null>(null);
