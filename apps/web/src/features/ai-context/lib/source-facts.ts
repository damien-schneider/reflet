import type { api } from "@reflet/backend/convex/_generated/api";
import type { PageProblem } from "@reflet/backend/convex/integrations/page_problem";
import type { FunctionReturnType } from "convex/server";

export type AiSource = FunctionReturnType<
  typeof api.integrations.website_references.list
>[number];

const PROTOCOL = /^[a-z][a-z\d+.-]*:/i;
const SHOWN_PREFIX = /^https?:\/\/(?:www\.)?/;
const WEB_PROTOCOLS = ["http:", "https:"];

/** What was typed, as a full address. Null when it is not a web page. */
export function sourceUrl(text: string): string | null {
  const typed = text.trim();
  const candidate = PROTOCOL.test(typed) ? typed : `https://${typed}`;
  if (!URL.canParse(candidate)) {
    return null;
  }
  const url = new URL(candidate);
  return WEB_PROTOCOLS.includes(url.protocol) && url.hostname.includes(".")
    ? url.href
    : null;
}

/** An address as people say it, without the parts that never change. */
export const shortUrl = (url: string): string => url.replace(SHOWN_PREFIX, "");

export const isReading = ({ status }: AiSource): boolean =>
  status === "pending" || status === "fetching";

/** Why the page could not be read, and what to do about it. */
export const PAGE_PROBLEM_TEXT: Record<PageProblem, string> = {
  not_found:
    "There is no page at this address. Remove it and add the right one.",
  not_public:
    "This address isn’t open to the public. Add a page anybody can open.",
  refused:
    "The site didn’t let Reflet in. Add a page that opens without a login.",
  unreachable: "The site didn’t answer. Read it again in a few minutes.",
};
