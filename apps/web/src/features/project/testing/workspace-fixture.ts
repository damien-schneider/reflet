import type { api } from "@reflet/backend/convex/_generated/api";
import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import type { FunctionReturnType } from "convex/server";
import type { BillingStatus } from "@/features/project/lib/billing-facts";
import { toId } from "@/lib/convex-helpers";

type Workspace = NonNullable<
  FunctionReturnType<typeof api.organizations.queries.getBySlug>
>;

/** A public workspace, as somebody outside the team reads it. */
export const aWorkspace = (
  edits: Partial<PublicOrganization> = {}
): Workspace => ({
  _creationTime: 0,
  _id: toId("organizations", "org"),
  feedbackSettings: undefined,
  hideBranding: undefined,
  isPublic: true,
  logo: undefined,
  name: "Acme",
  portal: {
    corners: 14,
    cover: "none",
    coverUrl: null,
    font: "instrument_sans",
    headline: "What could we improve?",
    showStats: false,
    spacing: 16,
  },
  primaryColor: undefined,
  slug: "acme",
  supportEnabled: undefined,
  ...edits,
  role: null,
});

export const aBillingStatus = (
  edits: Partial<BillingStatus> = {}
): BillingStatus => ({
  canManageBilling: true,
  isOwner: true,
  limits: PLAN_LIMITS.free,
  status: "none",
  subscription: null,
  tier: "free",
  usage: { feedback: 10, members: 2 },
  ...edits,
});
