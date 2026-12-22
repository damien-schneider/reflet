export type CodeLanguage =
  "bash" | "css" | "html" | "json" | "text" | "ts" | "tsx";

export type TokenKind =
  "comment" | "keyword" | "plain" | "punctuation" | "string";

export interface CodeToken {
  /** Where it starts in the code. */
  at: number;
  kind: TokenKind;
  text: string;
}

const SCRIPT =
  /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<string>"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\[\s\S])*`)|(?<keyword>\b(?:as|async|await|const|default|else|export|false|for|from|function|if|import|interface|let|new|null|return|throw|true|try|type|typeof|undefined|void)\b)|(?<punctuation>[^\w\s"`$@#'’]+)/g;

const BASH =
  /(?<comment>(?<=^|\s)#[^\n]*)|(?<string>"(?:[^"\\]|\\.)*"|'[^']*')|(?<keyword>^(?:bun|npm|npx|pnpm|yarn|curl|reflet)\b)|(?<punctuation>\\$)/gm;

const HTML =
  /(?<comment><!--[\s\S]*?-->|\/\/[^\n]*(?=\n))|(?<string>"[^"\n]*")|(?<punctuation>[<>/=(){};,]+)/g;

const CSS =
  /(?<comment>\/\*[\s\S]*?\*\/)|(?<string>"[^"\n]*")|(?<punctuation>[{}:;,()]+)/g;

const JSON_CODE = /(?<string>"(?:[^"\\\n]|\\.)*")|(?<punctuation>[{}[\]:,]+)/g;

const PATTERNS: Record<CodeLanguage, RegExp | null> = {
  bash: BASH,
  css: CSS,
  html: HTML,
  json: JSON_CODE,
  text: null,
  ts: SCRIPT,
  tsx: SCRIPT,
};

const KINDS = ["comment", "string", "keyword", "punctuation"] as const;

/**
 * Splits code into the parts that get a color. It reads the short examples of
 * the docs, so it knows words and quotes, not grammar.
 */
export function tokenize(code: string, language: CodeLanguage): CodeToken[] {
  const pattern = PATTERNS[language];
  if (!pattern) {
    return [{ at: 0, kind: "plain", text: code }];
  }
  const tokens: CodeToken[] = [];
  let at = 0;
  const addPlain = (end: number) => {
    if (end > at) {
      tokens.push({ at, kind: "plain", text: code.slice(at, end) });
    }
  };
  for (const match of code.matchAll(pattern)) {
    const [text] = match;
    const kind = KINDS.find((name) => match.groups?.[name] !== undefined);
    addPlain(match.index);
    tokens.push({ at: match.index, kind: kind ?? "plain", text });
    at = match.index + text.length;
  }
  addPlain(code.length);
  return tokens;
}
