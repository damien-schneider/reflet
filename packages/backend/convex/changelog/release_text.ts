export const UNTITLED_RELEASE_TITLE = "Untitled release";

const HTML_TAG = /<[^>]*>/g;
const CODE_FENCE = /^\s*(?:```|~~~).*$/gm;
const IMAGE = /!\[([^\]]*)\]\([^)]*\)/g;
const LINK = /\[([^\]]*)\]\([^)]*\)/g;
const HORIZONTAL_RULE = /^\s*(?:[-*_]\s*){3,}$/gm;
const HEADING_LINE = /^\s*#{1,6}\s.*$/gm;
const LINE_MARKER =
  /^\s*(?:#{1,6}\s+|>\s?|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+[.)]\s+)/gm;
const INLINE_MARK = /(\*\*|__|~~|\*|`)(\S(?:[^\n]*?\S)?)\1/g;
const WHITESPACE = /\s+/g;
const TRAILING_PARTIAL_WORD = /\s+\S*$/;

/** Release notes are markdown; emails and feeds need readable plain text. */
export function releasePlainText(markdown: string): string {
  return markdown
    .replace(HTML_TAG, "")
    .replace(CODE_FENCE, "")
    .replace(IMAGE, "$1")
    .replace(LINK, "$1")
    .replace(HORIZONTAL_RULE, "")
    .replace(LINE_MARKER, "")
    .replace(INLINE_MARK, "$2")
    .replace(WHITESPACE, " ")
    .trim();
}

/**
 * How the notes start. Headings are left out: in one line of text they read
 * like the start of the next sentence.
 */
export function releaseExcerpt(markdown: string, maxLength: number): string {
  const text =
    releasePlainText(markdown.replace(HEADING_LINE, "")) ||
    releasePlainText(markdown);
  if (text.length <= maxLength) {
    return text;
  }
  const cut = text.slice(0, maxLength - 1).replace(TRAILING_PARTIAL_WORD, "");
  return `${cut}…`;
}
