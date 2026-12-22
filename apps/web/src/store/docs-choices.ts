import { atom } from "jotai";
import {
  atomWithStorage,
  createJSONStorage,
  unstable_withStorageValidator as withStorageValidator,
} from "jotai/utils";
import { z } from "zod";

/** What readers of the docs tell us once: their framework, their packages. */
export type DocsTopic = "framework" | "packages";

const choices = z.record(z.string(), z.string());

type DocsChoices = z.infer<typeof choices>;

const isDocsChoices = (value: unknown): value is DocsChoices =>
  choices.safeParse(value).success;

const docsChoicesAtom = atomWithStorage<DocsChoices>(
  "reflet:docs-choices",
  {},
  withStorageValidator(isDocsChoices)(
    createJSONStorage<unknown>(() => window.localStorage)
  )
);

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
