import { atom } from "jotai";
import { z } from "zod";
import type { TabKey } from "@/store/tab-atom";
import { tabAtom } from "@/store/tab-atom";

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

interface TextDraft {
  /** The idea, the workspace or the conversation it is for. */
  id: string;
  text: string;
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
      const { [id]: _replaced, ...others } = get(savedAtom);
      set(savedAtom, text ? { ...others, [id]: text } : others);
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
