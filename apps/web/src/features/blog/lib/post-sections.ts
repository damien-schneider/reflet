import { headingSlug } from "@/lib/heading-slug";

const FENCED_CODE = /^```[\s\S]*?^```/gm;
const SECTION_HEADING = /^## (.+)$/gm;
const MARKS = /[*`]/g;
const WORDS = /[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu;
const FRONT = /^[\s\S]*?^export default function[\s\S]*?^}$/m;
/** An unhurried reader of text with tables and lists. */
const WORDS_PER_MINUTE = 220;

export interface PostSection {
  id: string;
  label: string;
}

/** The sections of a post, with the ids its headings get when it renders. */
export const postSections = (source: string): PostSection[] =>
  Array.from(
    source.replace(FENCED_CODE, "").matchAll(SECTION_HEADING),
    ([, heading = ""]) => {
      const label = heading.replace(MARKS, "").trim();
      return { id: headingSlug(label), label };
    }
  );

export function minutesToRead(source: string): number {
  const words = source.replace(FRONT, "").match(WORDS)?.length ?? 0;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
