import { getInitials } from "@/lib/initials";

/** How far Reflet can trust who somebody says they are. */
export type PersonTrust = "verified" | "unverified" | "portal" | "visitor";

export interface Person {
  avatarUrl?: string | null;
  email?: string | null;
  name?: string | null;
}

interface TrustMeaning {
  explanation: string;
  /** Heads the facts we hold, so nobody mistakes a claim for a fact. */
  factsHeading: string;
  label: string;
}

const TRUST_MEANINGS: Record<PersonTrust, TrustMeaning> = {
  portal: {
    explanation: "Signed in on your portal with their own account.",
    factsHeading: "From your app",
    label: "Portal account",
  },
  unverified: {
    explanation:
      "Your app sent this name without signing it, so anyone could have typed it.",
    factsHeading: "What your app said",
    label: "Name not verified",
  },
  verified: {
    explanation:
      "Your app signed this person in, so the name comes from your own login.",
    factsHeading: "From your app",
    label: "Verified by your app",
  },
  visitor: {
    explanation: "Not signed in. Reflet knows only what they told you.",
    factsHeading: "What Reflet saw",
    label: "Visitor",
  },
};

export const trustLabel = (trust: PersonTrust): string =>
  TRUST_MEANINGS[trust].label;

export const trustExplanation = (trust: PersonTrust): string =>
  TRUST_MEANINGS[trust].explanation;

export const factsHeading = (trust: PersonTrust): string =>
  TRUST_MEANINGS[trust].factsHeading;

interface TrustSource {
  /** A Reflet account, which is how people sign in on the portal. */
  accountId?: string | null;
  /** A person your app identified. `verified` means the identity was signed. */
  appUser?: { verified?: boolean } | null;
}

export const resolveTrust = ({
  accountId,
  appUser,
}: TrustSource): PersonTrust => {
  if (appUser) {
    return appUser.verified ? "verified" : "unverified";
  }
  return accountId ? "portal" : "visitor";
};

const present = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

/** The name they gave, else their email, else "Visitor". Never a guess. */
export const personName = ({ email, name }: Person): string =>
  present(name) ?? present(email) ?? "Visitor";

const NAME_BREAK = /\s+/;

/** For "Reply to Sofia…". Null when nobody told us a name. */
export const personFirstName = ({ name }: Person): string | null =>
  present(name)?.split(NAME_BREAK)[0] ?? null;

/** Null means "show the person glyph": an email alone only gives one letter. */
export const personInitials = ({ email, name }: Person): string | null => {
  const givenName = present(name);
  if (givenName) {
    return getInitials(givenName);
  }
  return present(email)?.charAt(0).toUpperCase() ?? null;
};
