import type {
  RequestAuthor,
  RequestOrigin,
} from "@/features/feedback/workspace/types";
import type { Person, PersonTrust } from "@/lib/person";
import { personFirstName, personName } from "@/lib/person";

interface ApiPerson {
  email?: string;
  image?: string | null;
  name?: string | null;
}

export const toPerson = ({ email, image, name }: ApiPerson): Person => ({
  avatarUrl: image,
  email,
  name,
});

/** Who asked. A request sent with a key has no person behind it. */
export const requestAuthor = (author: RequestAuthor): Person =>
  author.kind === "cli" && !author.name ? { name: "API" } : toPerson(author);

/** For "Reply to Sofia". Null when nobody told us a name. */
export const firstNameOf = (author: RequestAuthor): string | null =>
  author.kind === "cli" ? null : personFirstName(toPerson(author));

export const authorName = (author: RequestAuthor): string =>
  personName(requestAuthor(author));

const TRUST: Record<NonNullable<RequestAuthor["trust"]>, PersonTrust> = {
  named: "unverified",
  portal: "portal",
  verified: "verified",
};

export const trustOf = (author: RequestAuthor): PersonTrust =>
  author.trust ? TRUST[author.trust] : "visitor";

/** Ends a sentence that starts with "First asked": "on your portal". */
const ORIGIN_TEXT: Record<RequestOrigin, string> = {
  api: "through the API",
  github: "on GitHub",
  portal: "on your portal",
  session: "in a live session",
  team: "by the team",
  widget: "in the widget",
};

export const originText = (origin: RequestOrigin): string =>
  ORIGIN_TEXT[origin];
