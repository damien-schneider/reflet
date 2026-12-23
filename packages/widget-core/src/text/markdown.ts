const HTML_TAG = /<[^>]*>/g;
const CODE_FENCE = /^[^\S\n]*(?:```|~~~).*$/gm;
const IMAGE = /!\[[^\]]*\]\([^)]*\)/g;
const IMAGE_URL = /!\[[^\]]*\]\(\s*<?(https?:\/\/[^\s)>]+)/;
const LINK = /\[([^\]]*)\]\([^)]*\)/g;
const HORIZONTAL_RULE = /^[^\S\n]*(?:[-*_][^\S\n]*){3,}$/gm;
const LINE_MARKER =
  /^[^\S\n]*(?:#{1,6}\s+|>\s?|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+[.)]\s+)/gm;
const INLINE_MARK = /(\*\*|__|~~|\*|`)(\S(?:[^\n]*?\S)?)\1/g;
const SPACES = /[^\S\n]+/g;
const BLANK_LINES = /\s*\n\s*\n\s*/g;
const WHITESPACE = /\s+/g;
const HEADING = /^[^\S\n]*#{1,6}\s.*$/gm;
const PARAGRAPHS = /\n\s*\n/;
const LIST = /^\s*(?:[-*+]|\d+[.)])\s/;

/** The words of a markdown text, with its lines and paragraphs. */
export const markdownToLines = (markdown: string): string =>
  markdown
    .replace(IMAGE, "")
    .replace(HTML_TAG, "")
    .replace(CODE_FENCE, "")
    .replace(LINK, "$1")
    .replace(HORIZONTAL_RULE, "")
    .replace(LINE_MARKER, "")
    .replace(INLINE_MARK, "$2")
    .replace(SPACES, " ")
    .replace(BLANK_LINES, "\n\n")
    .trim();

/** The first paragraph, or the first list when there is none before it. The page has the rest. */
export const introOf = (markdown: string): string => {
  for (const block of markdown.replace(HEADING, "\n").split(PARAGRAPHS)) {
    const lines = markdownToLines(block);
    if (lines) {
      return LIST.test(block) ? lines : lines.replace(WHITESPACE, " ");
    }
  }
  return "";
};

export const firstImageOf = (markdown: string): string | null =>
  markdown.match(IMAGE_URL)?.[1] ?? null;
