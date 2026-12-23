import type { Node } from "@tiptap/pm/model";

/** What a node needs to write itself as Markdown. */
export interface MarkdownWriter {
  closeBlock: (node: Node) => void;
  esc: (text: string) => string;
  write: (text: string) => void;
}

interface MarkdownStorage {
  markdown: { getMarkdown: () => string };
}

const hasMarkdown = (storage: object): storage is MarkdownStorage =>
  "markdown" in storage &&
  typeof storage.markdown === "object" &&
  storage.markdown !== null &&
  "getMarkdown" in storage.markdown &&
  typeof storage.markdown.getMarkdown === "function";

/** What the Markdown extension of an editor holds, or nothing without it. */
export const markdownOf = (storage: object): string =>
  hasMarkdown(storage) ? storage.markdown.getMarkdown() : "";
