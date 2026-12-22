import { isSafeHref } from "@/components/written/safe-href";

/** A run of text inside a paragraph, as customers read it. */
export type Inline =
  | { children: Inline[]; href: string; kind: "link" }
  | { children: Inline[]; kind: "emphasis" | "strike" | "strong" }
  | { alt: string; kind: "image"; src: string }
  | { kind: "break" }
  | { kind: "code" | "text"; text: string };

const wrap =
  (kind: "emphasis" | "strike" | "strong") =>
  (match: RegExpExecArray): Inline => ({
    children: parseInline(match[2] ?? ""),
    kind,
  });

const toLink = (href: string, label: string, whole: string): Inline =>
  isSafeHref(href)
    ? { children: parseInline(label), href, kind: "link" }
    : { kind: "text", text: whole };

const address = (match: RegExpExecArray): Inline => {
  const href = match[1] ?? match[0];
  return {
    children: [{ kind: "text", text: href }],
    href,
    kind: "link",
  };
};

interface Rule {
  pattern: RegExp;
  read: (match: RegExpExecArray) => Inline;
}

/** Earlier rules win when two start at the same place. */
const RULES: readonly Rule[] = [
  {
    pattern: /\\([\\`*_{}[\]()#+\-.!~|<>])/,
    read: (match) => ({ kind: "text", text: match[1] ?? "" }),
  },
  {
    pattern: /(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/,
    read: (match) => ({ kind: "code", text: (match[2] ?? "").trim() }),
  },
  {
    pattern: /!\[([^\]]*)\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\s*\)/,
    read: ([whole, alt = "", src = ""]) =>
      isSafeHref(src)
        ? { alt, kind: "image", src }
        : { kind: "text", text: alt || whole },
  },
  {
    pattern:
      /\[((?:[^[\]]|\[[^\]]*\])+)\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\s*\)/,
    read: ([whole, label = "", href = ""]) => toLink(href, label, whole),
  },
  { pattern: /<(https?:\/\/[^>\s]+)>/, read: address },
  { pattern: /https?:\/\/[^\s<]*[^\s<.,:;"')\]!?*_~]/, read: address },
  { pattern: /(\*\*|__)(\S|\S[\s\S]*?\S)\1/, read: wrap("strong") },
  { pattern: /(~~)(\S|\S[\s\S]*?\S)\1/, read: wrap("strike") },
  { pattern: /(\*)([^\s*]|[^\s*][\s\S]*?[^\s*])\1/, read: wrap("emphasis") },
  {
    pattern: /(?<!\w)(_)([^\s_]|[^\s_][\s\S]*?[^\s_])\1(?!\w)/,
    read: wrap("emphasis"),
  },
  { pattern: /(?: {2,}|\\)\n/, read: () => ({ kind: "break" }) },
];

const plain = (text: string): Inline[] =>
  text === "" ? [] : [{ kind: "text", text: text.replaceAll("\n", " ") }];

const firstMark = (text: string) => {
  let first: { inline: Rule["read"]; match: RegExpExecArray } | null = null;
  for (const { pattern, read } of RULES) {
    const match = pattern.exec(text);
    if (match && (first === null || match.index < first.match.index)) {
      first = { inline: read, match };
    }
  }
  return first;
};

const joinText = (inlines: Inline[]): Inline[] => {
  const joined: Inline[] = [];
  for (const inline of inlines) {
    const last = joined.at(-1);
    if (inline.kind === "text" && last?.kind === "text") {
      joined[joined.length - 1] = {
        kind: "text",
        text: last.text + inline.text,
      };
    } else {
      joined.push(inline);
    }
  }
  return joined;
};

export function parseInline(text: string): Inline[] {
  const inlines: Inline[] = [];
  let rest = text;
  for (let mark = firstMark(rest); mark; mark = firstMark(rest)) {
    const { inline, match } = mark;
    inlines.push(...plain(rest.slice(0, match.index)), inline(match));
    rest = rest.slice(match.index + match[0].length);
  }
  return joinText([...inlines, ...plain(rest)]);
}
