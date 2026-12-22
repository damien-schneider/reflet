import type {
  CodeLanguage,
  TokenKind,
} from "@/components/docs/code/code-tokens";
import { tokenize } from "@/components/docs/code/code-tokens";

const INKS: Record<Exclude<TokenKind, "plain">, string> = {
  comment: "text-muted-foreground",
  keyword: "text-warning-text",
  punctuation: "text-muted-foreground",
  string: "text-brand-text",
};

interface CodeLinesProps {
  code: string;
  language: CodeLanguage;
}

/** Colored on the server, so a reader downloads no highlighter. */
export function CodeLines({ code, language }: CodeLinesProps) {
  return tokenize(code, language).map(({ at, kind, text }) =>
    kind === "plain" ? (
      text
    ) : (
      <span className={INKS[kind]} key={at}>
        {text}
      </span>
    )
  );
}
