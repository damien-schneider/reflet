import { atom } from "jotai";
import { z } from "zod";
import type { TextRest } from "@/components/message/composer/use-composer";
import type { TabKey } from "@/store/tab-atom";
import { memoryAtom, tabAtom } from "@/store/tab-atom";

const ideaDraft = z.object({
  description: z.string(),
  email: z.string(),
  files: z.array(z.string()).readonly(),
  title: z.string(),
});

export type IdeaDraft = z.infer<typeof ideaDraft>;

export const EMPTY_IDEA: IdeaDraft = {
  description: "",
  email: "",
  files: [],
  title: "",
};

/** By workspace. Reading another page of the portal does not lose the text. */
export const ideaDraftsAtom = tabAtom<Readonly<Record<string, IdeaDraft>>>(
  "reflet:idea-drafts",
  z.record(z.string(), ideaDraft),
  {}
);

/**
 * The pictures on their way to an idea, by workspace. It still waits for them
 * after a look at another idea.
 */
export const ideaUploadsAtom = memoryAtom<
  Readonly<Record<string, string | undefined>>
>({});

interface TextDraft {
  /** The idea, the workspace or the conversation it is for. */
  id: string;
  text: string | TextRest;
}

/** Texts by what they are for. An emptied one is forgotten. */
const textDrafts = (key: TabKey) => {
  const savedAtom = tabAtom<Readonly<Record<string, string>>>(
    key,
    z.record(z.string(), z.string()),
    {}
  );
  return atom(
    (get) => get(savedAtom),
    (get, set, { id, text }: TextDraft) => {
      const { [id]: current = "", ...others } = get(savedAtom);
      const next = typeof text === "string" ? text : text(current);
      set(savedAtom, next ? { ...others, [id]: next } : others);
    }
  );
};

/** Unsent comments, by idea. */
export const savedCommentsAtom = textDrafts("reflet:comment-drafts");

/** The first message to a support team, by workspace, until it is sent. */
export const contactDraftsAtom = textDrafts("reflet:contact-drafts");

/** Where that team can write back to, by workspace. An empty one is a change. */
export const contactEmailsAtom = tabAtom<Readonly<Record<string, string>>>(
  "reflet:contact-emails",
  z.record(z.string(), z.string()),
  {}
);

/** What a customer writes in a conversation with support, by conversation. */
export const supportRepliesAtom = textDrafts("reflet:support-replies");
