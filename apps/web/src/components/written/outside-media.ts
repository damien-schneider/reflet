import type { Person } from "@reflet/backend/convex/feedback/people/person";
import { env } from "@reflet/env/web";
import type { Attachment } from "@/components/message/attachment-list";
import type { Block } from "@/components/written/blocks";
import type { Inline } from "@/components/written/inline";

const STORAGE = new URL("/api/storage/", env.NEXT_PUBLIC_CONVEX_URL).href;

/** Whether a file was uploaded here. Any other server sees who opens it. */
export const isStoredHere = (src: string): boolean => src.startsWith(STORAGE);

/** "Screenshot (example.com)": what it shows, and where it would come from. */
export const outsideName = (name: string, src: string): string => {
  const host = URL.parse(src)?.host;
  return host ? `${name} (${host})` : name;
};

const asText = (text: string): Inline => ({ kind: "text", text });

/** Inside a link the words are enough: the link goes somewhere already. */
const wordsFor = (alt: string, src: string, isInLink: boolean): Inline =>
  isInLink
    ? asText(alt || "Picture")
    : {
        children: [asText(outsideName(alt || "Picture", src))],
        href: src,
        kind: "link",
      };

/** Pictures on other servers become links, at any depth. */
export const linkOutsidePictures = (
  inlines: readonly Inline[],
  isInLink = false
): Inline[] =>
  inlines.map((inline) => {
    if (inline.kind === "image") {
      return isStoredHere(inline.src)
        ? inline
        : wordsFor(inline.alt, inline.src, isInLink);
    }
    return "children" in inline
      ? {
          ...inline,
          children: linkOutsidePictures(
            inline.children,
            isInLink || inline.kind === "link"
          ),
        }
      : inline;
  });

/** A video on another server becomes its address, which is a link. */
export const linkOutsideVideo = (block: Block): Block =>
  block.kind === "video" && !isStoredHere(block.src)
    ? { kind: "paragraph", text: `<${block.src}>` }
    : block;

export interface PostedBy {
  /**
   * The `kind` of whoever wrote it. Only the team is trusted: a key or an
   * import passes on what somebody else wrote.
   */
  by: Person["kind"];
}

/**
 * Requests and replies keep the addresses of pictures and nothing else. One on
 * another server is listed as a file, which loads when somebody opens it.
 */
export const picturesOf = (
  urls: readonly string[] | undefined,
  { by }: PostedBy
): Attachment[] =>
  (urls ?? []).map((url, index) => {
    const name = `Picture ${index + 1}`;
    return by === "team" || isStoredHere(url)
      ? { contentType: "image/png", filename: name, url }
      : { contentType: "", filename: outsideName(name, url), url };
  });
