import { cn } from "@ctrl-ui/react/lib/cn";
import { MarkdownRenderer } from "@/components/ui/tiptap/markdown-renderer";

/** Marks, lists, quotes, code, links and addresses. */
const MARKUP = /[*_`[\]~|<>]|^\s*(?:#|[-+] |\d+[.)] )|https?:\/\//m;

export const hasMarkup = (text: string): boolean => MARKUP.test(text);

interface WrittenTextProps {
  className?: string;
  text: string;
}

/**
 * What somebody wrote. Most of it is plain, and plain text needs no editor: it
 * is there with the first paint and nothing moves.
 */
export function WrittenText({ className, text }: WrittenTextProps) {
  return hasMarkup(text) ? (
    <MarkdownRenderer className={className} content={text} />
  ) : (
    <span className={cn("block break-words whitespace-pre-wrap", className)}>
      {text}
    </span>
  );
}
