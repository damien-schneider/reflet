export type CodeInk = "comment" | "keyword" | "plain" | "string";

export interface CodeSpan {
  /** Where it starts in its line. */
  at: number;
  ink: CodeInk;
  text: string;
}

export interface CodeLine {
  /** Its place and its text: a changed line is a new line. */
  id: string;
  spans: CodeSpan[];
}

const PIECES =
  /(?<comment>\/\/.*$)|(?<string>"[^"]*")|(?<keyword>\b(?:import|from|const|await)\b)/g;

/**
 * Colours one line of the short samples on this page. A real highlighter would
 * weigh more than the page's own code.
 */
export function highlightLine(line: string): CodeSpan[] {
  const spans: CodeSpan[] = [];
  let at = 0;
  const add = (ink: CodeInk, text = "") => {
    if (text) {
      spans.push({ at, ink, text });
      at += text.length;
    }
  };
  for (const match of line.matchAll(PIECES)) {
    add("plain", line.slice(at, match.index));
    add("comment", match.groups?.comment);
    add("string", match.groups?.string);
    add("keyword", match.groups?.keyword);
  }
  add("plain", line.slice(at));
  return spans;
}

export function highlightCode(code: string): CodeLine[] {
  return code.split("\n").map((line, index) => ({
    id: `${index} ${line}`,
    spans: highlightLine(line),
  }));
}
