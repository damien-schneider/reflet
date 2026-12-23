export interface TextPart {
  /** Set when this part is a web address. */
  href?: string;
  /** Where it starts in the message. */
  start: number;
  text: string;
}

/** Only addresses that say http(s): nothing else becomes a link. */
const ADDRESS = /https?:\/\/[^\s<>"]+/g;
/** Belongs to the sentence, not to the address. */
const TRAILING = /[.,;:!?'")\]]+$/;

const trimAddress = (found: string): string => {
  const trimmed = found.replace(TRAILING, "");
  const lostBracket =
    trimmed.includes("(") && found.charAt(trimmed.length) === ")";
  return lostBracket ? `${trimmed})` : trimmed;
};

/** Splits a message so its web addresses can be links. */
export const linkify = (message: string): TextPart[] => {
  const parts: TextPart[] = [];
  let position = 0;
  for (const { 0: found, index } of message.matchAll(ADDRESS)) {
    const address = trimAddress(found);
    if (URL.canParse(address)) {
      if (index > position) {
        parts.push({ start: position, text: message.slice(position, index) });
      }
      parts.push({ href: address, start: index, text: address });
      position = index + address.length;
    }
  }
  if (position < message.length) {
    parts.push({ start: position, text: message.slice(position) });
  }
  return parts;
};
