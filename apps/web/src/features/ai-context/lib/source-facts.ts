import type { api } from "@reflet/backend/convex/_generated/api";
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

const HTTP_REASONS: Readonly<Record<string, string>> = {
  "HTTP 401": "The page asks for a login.",
  "HTTP 403": "The site refused Reflet.",
  "HTTP 404": "There is no page at this address.",
};

/** Why the page could not be read, in words. */
export function readProblem({ errorMessage }: AiSource): string {
  if (!errorMessage) {
    return "The page couldn’t be read.";
  }
  return (
    HTTP_REASONS[errorMessage] ?? `The page couldn’t be read: ${errorMessage}.`
  );
}
