const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;
const DAYS_IN_WEEK = 7;
const DAYS_IN_MONTH = 30;

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / MILLISECONDS_PER_DAY);

  if (diffDays === 0) {
    return "Today";
  }
  if (diffDays === 1) {
    return "Yesterday";
  }
  if (diffDays < DAYS_IN_WEEK) {
    return `${diffDays} days ago`;
  }
  if (diffDays < DAYS_IN_MONTH) {
    const weeks = Math.floor(diffDays / DAYS_IN_WEEK);
    return `${weeks} week${weeks > 1 ? "s" : ""} ago`;
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

const HTML_SPECIAL_CHARS = /[&<>"']/g;
const HTML_ENTITIES: Record<string, string> = {
  "'": "&#39;",
  '"': "&quot;",
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

export function escapeHtml(text: string): string {
  return text.replace(
    HTML_SPECIAL_CHARS,
    (char) => HTML_ENTITIES[char] ?? char
  );
}

const HTML_TAG = /<[^>]*>/g;
const CODE_FENCE = /^\s*(?:```|~~~).*$/gm;
const IMAGE = /!\[([^\]]*)\]\([^)]*\)/g;
const LINK = /\[([^\]]*)\]\([^)]*\)/g;
const HORIZONTAL_RULE = /^\s*(?:[-*_]\s*){3,}$/gm;
const LINE_MARKER =
  /^\s*(?:#{1,6}\s+|>\s?|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+[.)]\s+)/gm;
const INLINE_MARK = /(\*\*|__|~~|\*|`)(\S(?:[^\n]*?\S)?)\1/g;
const WHITESPACE = /\s+/g;

/** Release notes are markdown; the two-line preview shows them as plain text. */
export function markdownToPlainText(markdown: string): string {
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
