import type { api } from "@reflet/backend/convex/_generated/api";
import type { DomainProblem } from "@reflet/backend/convex/domains/domain_problem";
import type { FunctionReturnType } from "convex/server";
import type { DnsRecord } from "@/components/dns-records-table";

const CNAME_TARGET = "cname.vercel-dns.com";
const CHALLENGE_PREFIX = "_reflet-challenge";

const PROTOCOL = /^https?:\/\//;
const PATH = /[/?#].*$/;
const DOMAIN_SHAPE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

export type DomainSettings = NonNullable<
  FunctionReturnType<typeof api.domains.queries.getDomainStatus>
>;

/** Why the domain does not open the portal yet, and what to do about it. */
export const DOMAIN_PROBLEM_TEXT: Record<DomainProblem, string> = {
  in_use:
    "This domain is already used by another site. Remove it there, then check again.",
  no_cname: "The CNAME record isn’t there yet.",
  no_txt: "The TXT record isn’t there yet.",
  not_removed: "Couldn’t remove the domain. Try again.",
  unavailable: "Couldn’t set the domain up. Check again in a few minutes.",
};

/** The domain in what was typed or pasted. Null when there is none. */
export function readDomain(text: string): string | null {
  const domain = text
    .trim()
    .toLowerCase()
    .replace(PROTOCOL, "")
    .replace(PATH, "");
  return DOMAIN_SHAPE.test(domain) ? domain : null;
}

/** What to add at the DNS provider before the domain can point here. */
export const domainRecords = ({
  customDomain,
  customDomainChallengeToken,
  customDomainVerification = [],
}: DomainSettings): DnsRecord[] => {
  if (!customDomain) {
    return [];
  }
  return [
    { name: customDomain, type: "CNAME", value: CNAME_TARGET },
    ...(customDomainChallengeToken
      ? [
          {
            name: `${CHALLENGE_PREFIX}.${customDomain}`,
            type: "TXT",
            value: customDomainChallengeToken,
          },
        ]
      : []),
    ...customDomainVerification.map(({ domain, type, value }) => ({
      name: domain,
      type,
      value,
    })),
  ];
};
