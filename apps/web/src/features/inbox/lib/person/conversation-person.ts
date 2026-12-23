import type { Person } from "@/lib/person";
import { personFirstName, personName } from "@/lib/person";

interface Visitor {
  browser?: string;
  language?: string;
  os?: string;
  pageUrl?: string;
}

/** The fields the list and the open conversation share. */
export interface ConversationPersonSource {
  guestEmail?: string;
  user?: { email: string; image?: string; name?: string };
  visitor?: Visitor;
}

const parsePage = (pageUrl: string | undefined): URL | null =>
  pageUrl && URL.canParse(pageUrl) ? new URL(pageUrl) : null;

/** "app.acme.com/billing/invoices": without the parts nobody reads. */
export const pageLabel = (pageUrl: string | undefined): string | null => {
  const page = parsePage(pageUrl);
  if (!page) {
    return null;
  }
  return `${page.host}${page.pathname === "/" ? "" : page.pathname}`;
};

/** "Visitor on /billing" is all we can call somebody who gave no name. */
const visitorName = (pageUrl: string | undefined): string => {
  const section = parsePage(pageUrl)?.pathname.split("/").find(Boolean);
  return section ? `Visitor on /${section}` : "Visitor";
};

const VERSION = /\s+[\d.]+$/;

export const browserLabel = ({ browser, os }: Visitor): string | null => {
  const name = browser?.replace(VERSION, "");
  if (name && os) {
    return `${name} on ${os}`;
  }
  return name ?? os ?? null;
};

const LANGUAGE_NAMES = new Intl.DisplayNames(["en"], { type: "language" });

/** "fr-FR" reads "French". An unknown code stays as it came. */
export const languageLabel = (language: string | undefined): string | null => {
  const code = language?.split("-")[0];
  if (!code) {
    return null;
  }
  try {
    return LANGUAGE_NAMES.of(code) ?? null;
  } catch {
    return null;
  }
};

export const conversationEmail = ({
  guestEmail,
  user,
}: ConversationPersonSource): string | null =>
  user?.email || guestEmail || null;

/** Who is on the other side, for an avatar and a name. */
export const conversationPerson = (
  conversation: ConversationPersonSource
): Person => ({
  avatarUrl: conversation.user?.image,
  email: conversationEmail(conversation),
  name: conversation.user?.name,
});

export const conversationName = (
  conversation: ConversationPersonSource
): string => {
  const person = conversationPerson(conversation);
  return person.name || person.email
    ? personName(person)
    : visitorName(conversation.visitor?.pageUrl);
};

/** How a sentence names them: "Sofia", or "the visitor" when we cannot. */
export const shortName = (conversation: ConversationPersonSource): string =>
  personFirstName(conversationPerson(conversation)) ??
  conversationEmail(conversation) ??
  "the visitor";

/** Under the name: the address, or everything we know when there is none. */
export const contactLine = (conversation: ConversationPersonSource): string => {
  const email = conversationEmail(conversation);
  if (email) {
    return email;
  }
  const visitor = conversation.visitor ?? {};
  const known = [browserLabel(visitor), languageLabel(visitor.language)].filter(
    (fact) => fact !== null
  );
  return ["No email yet.", known.join(", ")].filter(Boolean).join(" ");
};
