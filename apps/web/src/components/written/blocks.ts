import { isVideoHref } from "@/components/written/safe-href";

/** What a release or an idea is made of, top to bottom. */
export type Block =
  | { blocks: Block[]; kind: "quote" }
  | { isOrdered: boolean; items: Block[][]; kind: "list"; start: number }
  | { kind: "code" | "paragraph"; text: string }
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "rule" }
  | { kind: "video"; src: string };

interface Read {
  block: Block;
  /** The line after the block. */
  next: number;
}

type Reader = (lines: readonly string[], at: number) => Read | null;

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}> ?/;
const ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])\s+(.*)$/;
const VIDEO = /^\s*<video\s+src="([^"]+)"[^<>]*><\/video>\s*$/;
const INDENT = /^ */;

const isBlank = (line: string | undefined): boolean =>
  line === undefined || line.trim() === "";

const indentOf = (line: string): number => INDENT.exec(line)?.[0].length ?? 0;

const takeWhile = (
  lines: readonly string[],
  from: number,
  fits: (line: string, at: number) => boolean
): string[] => {
  const end = lines.findIndex((line, at) => at >= from && !fits(line, at));
  return lines.slice(from, end === -1 ? undefined : end);
};

const readCode: Reader = (lines, at) => {
  const fence = FENCE.exec(lines[at] ?? "")?.[1];
  if (!fence) {
    return null;
  }
  const body = takeWhile(
    lines,
    at + 1,
    (line) => !line.trim().startsWith(fence)
  );
  return {
    block: { kind: "code", text: body.join("\n") },
    next: at + body.length + 2,
  };
};

const readHeading: Reader = (lines, at) => {
  const [, marks, text] = HEADING.exec(lines[at] ?? "") ?? [];
  if (!(marks && text)) {
    return null;
  }
  const level = marks.length === 1 || marks.length === 2 ? marks.length : 3;
  return { block: { kind: "heading", level, text }, next: at + 1 };
};

const readRule: Reader = (lines, at) =>
  RULE.test(lines[at] ?? "") ? { block: { kind: "rule" }, next: at + 1 } : null;

const readVideo: Reader = (lines, at) => {
  const src = VIDEO.exec(lines[at] ?? "")?.[1]?.replaceAll("&amp;", "&");
  return isVideoHref(src)
    ? { block: { kind: "video", src }, next: at + 1 }
    : null;
};

const readQuote: Reader = (lines, at) => {
  if (!QUOTE.test(lines[at] ?? "")) {
    return null;
  }
  const own = takeWhile(lines, at, (line) => QUOTE.test(line));
  return {
    block: {
      blocks: parseBlocks(
        own.map((line) => line.replace(QUOTE, "")).join("\n")
      ),
      kind: "quote",
    },
    next: at + own.length,
  };
};

const isOrderedMark = (mark: string): boolean => mark.length > 1;

/** The rest of an item: what is indented under it, or its own line going on. */
const itemRest = (lines: readonly string[], from: number): string[] =>
  takeWhile(lines, from, (line, at) => {
    if (isBlank(line)) {
      const following = lines[at + 1];
      return following !== undefined && indentOf(following) >= 2;
    }
    return (
      indentOf(line) >= 2 || !(startsBlock(line) || isBlank(lines[at - 1]))
    );
  });

const readList: Reader = (lines, at) => {
  const first = ITEM.exec(lines[at] ?? "");
  if (!first) {
    return null;
  }
  const isOrdered = isOrderedMark(first[2] ?? "");
  const items: Block[][] = [];
  let next = at;
  while (true) {
    const item = ITEM.exec(lines[next] ?? "");
    if (!item || isOrderedMark(item[2] ?? "") !== isOrdered) {
      break;
    }
    const rest = itemRest(lines, next + 1);
    const inset = Math.min(
      ...rest.filter((line) => indentOf(line) >= 2).map(indentOf)
    );
    const body = rest.map((line) =>
      line.slice(Math.min(inset, indentOf(line)))
    );
    items.push(parseBlocks([item[3], ...body].join("\n")));
    next += rest.length + 1;
    if (isBlank(lines[next]) && ITEM.test(lines[next + 1] ?? "")) {
      next += 1;
    }
  }
  const start = isOrdered ? Number.parseInt(first[2] ?? "1", 10) : 1;
  return { block: { isOrdered, items, kind: "list", start }, next };
};

const STARTS = [FENCE, HEADING, RULE, QUOTE, ITEM, VIDEO];

const startsBlock = (line: string): boolean =>
  STARTS.some((pattern) => pattern.test(line));

const readParagraph = (lines: readonly string[], at: number): Read => {
  const more = takeWhile(
    lines,
    at + 1,
    (line) => !(isBlank(line) || startsBlock(line))
  );
  const text = [lines[at], ...more].join("\n").trim();
  return { block: { kind: "paragraph", text }, next: at + more.length + 1 };
};

const READERS: readonly Reader[] = [
  readCode,
  readHeading,
  readRule,
  readVideo,
  readQuote,
  readList,
];

/** Markdown, as far as the editor writes it. Any other markup stays text. */
export function parseBlocks(markdown: string): Block[] {
  const lines = markdown
    .replaceAll("\r\n", "\n")
    .replaceAll("\t", "    ")
    .split("\n");
  const blocks: Block[] = [];
  let at = 0;
  while (at < lines.length) {
    if (isBlank(lines[at])) {
      at += 1;
      continue;
    }
    let read: Read | null = null;
    for (const reader of READERS) {
      read ??= reader(lines, at);
    }
    const { block, next } = read ?? readParagraph(lines, at);
    blocks.push(block);
    at = next;
  }
  return blocks;
}
