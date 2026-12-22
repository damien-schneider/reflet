import type { api } from "@reflet/backend/convex/_generated/api";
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

/** What was typed or pasted, down to the domain in it. */
export const cleanDomain = (text: string): string =>
  text.trim().toLowerCase().replace(PROTOCOL, "").replace(PATH, "");

export const isDomain = (domain: string): boolean => DOMAIN_SHAPE.test(domain);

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
