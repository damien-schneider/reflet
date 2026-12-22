import { truncateText } from "../../sessions/formatters";
import { stripHtml } from "../../shared/text_formatters";

const MAX_EXCERPT_CHARS = 200;
const MAX_SCANNED_CHARS = 2000;
const CODE_BLOCK = /```[\s\S]*?(?:```|$)/g;
const IMAGE = /!\[[^\]]*\]\([^)]*\)/g;
const LINK = /\[([^\]]+)\]\([^)]*\)/g;
const LINE_MARK = /^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm;
const EMPHASIS = /\*+|`+|~~|(?<!\w)_+|_+(?!\w)/g;
const WHITESPACE_RUN = /\s+/g;

/** The customer's words on one line, without Markdown or HTML marks. */
export const excerptOf = (markdown: string): string => {
  const words = stripHtml(
    markdown
      .slice(0, MAX_SCANNED_CHARS)
      .replace(CODE_BLOCK, " ")
      .replace(IMAGE, " ")
      .replace(LINK, "$1")
      .replace(LINE_MARK, "")
      .replace(EMPHASIS, "")
  );
  return truncateText(
    words.replace(WHITESPACE_RUN, " ").trim(),
    MAX_EXCERPT_CHARS
  );
};
