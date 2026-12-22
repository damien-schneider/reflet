import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireOrgAdmin } from "../shared/access";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";

const MAX_REQUESTS_READ = 20;
const MAX_WIDGETS_READ = 10;

const setupSteps = v.object({
  firstRelease: v.union(
    v.object({ id: v.id("releases"), title: v.string() }),
    v.null()
  ),
  firstRequest: v.union(
    v.object({ id: v.id("feedback"), title: v.string() }),
    v.null()
  ),
  /** A second member, or an invitation that was sent. */
  hasInvited: v.boolean(),
  hasLogo: v.boolean(),
  isPublic: v.boolean(),
  /** The feedback widget ran on a site, or someone wrote in the chat. */
  widgetSeen: v.boolean(),
});

const setup = v.object({
  /** Getting started: until everything is done or an admin puts it away. */
  showChecklist: v.boolean(),
  /** The first visit dialog. False for workspaces from before it existed. */
  showWelcome: v.boolean(),
  steps: setupSteps,
});

/** Only for a workspace a person just created, so older ones see nothing new. */
export const startFirstVisit = (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<void> =>
  ctx.db.patch(organizationId, { firstVisit: { startedAt: Date.now() } });

const findFirstRequest = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const oldest = await ctx.db
    .query("feedback")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_REQUESTS_READ);
  const request = oldest.find(
    (feedback) => !(feedback.deletedAt || feedback.isMerged)
  );
  return request ? { id: request._id, title: request.title } : null;
};

const findFirstRelease = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const release = await ctx.db
    .query("releases")
    .withIndex("by_published", (q) =>
      q.eq("organizationId", organizationId).gt("publishedAt", 0)
    )
    .first();
  return release ? { id: release._id, title: release.title } : null;
};

const hasInvitedSomeone = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<boolean> => {
  const members = await ctx.db
    .query("organizationMembers")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(2);
  const invitation = await ctx.db
    .query("invitations")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .first();
  return members.length > 1 || invitation !== null;
};

const hasSeenWidget = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<boolean> => {
  const site = await ctx.db
    .query("feedbackInstallHosts")
    .withIndex("by_organization_seen", (q) =>
      q.eq("organizationId", organizationId).gt("lastSeenAt", 0)
    )
    .first();
  if (site) {
    return true;
  }
  const chatWidgets = await ctx.db
    .query("widgets")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_WIDGETS_READ);
  const firstChats = await Promise.all(
    chatWidgets.map((widget) =>
      ctx.db
        .query("widgetConversations")
        .withIndex("by_widget_visitor", (q) => q.eq("widgetId", widget._id))
        .first()
    )
  );
  return firstChats.some((chat) => chat !== null);
};

const loadSteps = async (
  ctx: QueryCtx,
  organization: Doc<"organizations">
): Promise<Infer<typeof setupSteps>> => ({
  firstRelease: await findFirstRelease(ctx, organization._id),
  firstRequest: await findFirstRequest(ctx, organization._id),
  hasInvited: await hasInvitedSomeone(ctx, organization._id),
  hasLogo: Boolean(organization.logo),
  isPublic: organization.isPublic,
  widgetSeen: await hasSeenWidget(ctx, organization._id),
});

export const getSetup = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args): Promise<Infer<typeof setup> | null> => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const membership =
      user && (await getOrgMembership(ctx, args.organizationId, user._id));
    const organization = membership && (await ctx.db.get(args.organizationId));
    if (!(membership && organization)) {
      return null;
    }
    const { firstVisit } = organization;
    const isGuided = firstVisit !== undefined && isOrgAdmin(membership.role);
    const steps = await loadSteps(ctx, organization);
    return {
      showChecklist:
        isGuided &&
        firstVisit.checklistDismissedAt === undefined &&
        Object.values(steps).some((step) => !step),
      showWelcome:
        isGuided &&
        firstVisit.completedAt === undefined &&
        firstVisit.skippedAt === undefined,
      steps,
    };
  },
  returns: v.union(setup, v.null()),
});

type FirstVisit = NonNullable<Doc<"organizations">["firstVisit"]>;

const updateFirstVisit = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  change: Partial<FirstVisit>
): Promise<void> => {
  await requireOrgAdmin(ctx, organizationId, "set up the workspace");
  const organization = await ctx.db.get(organizationId);
  if (organization?.firstVisit) {
    // The date of the first time stays, whoever closes it again later.
    await ctx.db.patch(organizationId, {
      firstVisit: { ...change, ...organization.firstVisit },
    });
  }
};

/** Closes the first visit dialog for every admin of the workspace. */
export const finishWelcome = mutation({
  args: {
    organizationId: v.id("organizations"),
    outcome: v.union(v.literal("completed"), v.literal("skipped")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    await updateFirstVisit(
      ctx,
      args.organizationId,
      args.outcome === "completed" ? { completedAt: now } : { skippedAt: now }
    );
    return null;
  },
  returns: v.null(),
});

export const dismissChecklist = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await updateFirstVisit(ctx, args.organizationId, {
      checklistDismissedAt: Date.now(),
    });
    return null;
  },
  returns: v.null(),
});
