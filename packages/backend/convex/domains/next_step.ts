import type { FunctionReference } from "convex/server";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";

/** What is left to do for a domain, checked every few minutes and on demand. */
export type DomainStep = "add" | "remove" | "verify";

export const nextDomainStep = ({
  customDomainError,
  customDomainStatus,
}: Pick<
  Doc<"organizations">,
  "customDomainError" | "customDomainStatus"
>): DomainStep => {
  if (customDomainStatus !== "error") {
    return "verify";
  }
  // Every other refusal means that the host never got it: ask again.
  return customDomainError === "not_removed" ? "remove" : "add";
};

const { addDomainAction, removeDomainAction, verifyDomainAction } =
  internal.domains.actions;

type DomainAction = FunctionReference<
  "action",
  "internal",
  { domain: string; organizationId: Id<"organizations"> },
  null
>;

export const DOMAIN_STEP_ACTIONS: Record<DomainStep, DomainAction> = {
  add: addDomainAction,
  remove: removeDomainAction,
  verify: verifyDomainAction,
};
