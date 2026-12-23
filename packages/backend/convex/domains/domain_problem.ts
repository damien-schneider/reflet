import type { Infer } from "convex/values";
import { v } from "convex/values";

/** Why a domain does not open the portal. The app has a sentence for each. */
export const domainProblem = v.union(
  /** Another site on the same host answers on it. */
  v.literal("in_use"),
  v.literal("no_cname"),
  v.literal("no_txt"),
  v.literal("not_removed"),
  /** The host refused or did not answer. */
  v.literal("unavailable")
);
export type DomainProblem = Infer<typeof domainProblem>;

const HTTP_CONFLICT = 409;
const IN_USE_PATTERN = /in_use|taken|existing_project_domain/;
const TXT_PATTERN = /txt/;

interface HostRefusal {
  code: string;
  doing: string;
  message: string;
  status: number;
}

/** What a refusal of Vercel means here. Its own words go to the log. */
export const domainProblemOf = ({
  code,
  doing,
  message,
  status,
}: HostRefusal): DomainProblem => {
  console.error(
    `[domains] Refused while ${doing}: ${status} ${code} ${message}`
  );
  if (status === HTTP_CONFLICT || IN_USE_PATTERN.test(code)) {
    return "in_use";
  }
  return TXT_PATTERN.test(code) ? "no_txt" : "unavailable";
};

/** Rows from before the codes hold the host's own text, which nobody is shown. */
export const readDomainProblem = (
  stored: string | undefined
): DomainProblem | undefined => {
  if (stored === undefined) {
    return;
  }
  return (
    domainProblem.members.find(({ value }) => value === stored)?.value ??
    "unavailable"
  );
};
