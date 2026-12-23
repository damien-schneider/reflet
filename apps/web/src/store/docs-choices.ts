import { atom } from "jotai";
import { z } from "zod";
import { browserAtom } from "@/store/tab-atom";

/** What readers of the docs tell us once: their framework, their packages. */
export type DocsTopic = "framework" | "packages";

const choices = z.record(z.string(), z.string());

const docsChoicesAtom = browserAtom("reflet:docs-choices", choices, {});

interface DocsChoice {
  topic: DocsTopic;
  value: string;
}

/** Every page of the docs follows the last choice, now and next time. */
export const docsChoiceAtom = atom(
  (get) => get(docsChoicesAtom),
  (get, set, { topic, value }: DocsChoice) => {
    set(docsChoicesAtom, { ...get(docsChoicesAtom), [topic]: value });
  }
);
