import { useAtomValue } from "jotai";
import { singleKeysAtom } from "@/store/page-shortcuts";

/** The key a control names as its own, or nothing while letters are off. */
export const useSingleKey = (key: string | undefined): string | undefined =>
  useAtomValue(singleKeysAtom) ? key : undefined;
