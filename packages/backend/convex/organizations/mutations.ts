import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { versionIncrementValidator } from "../changelog/semver";
import { DEFAULT_TAGS } from "../feedback/tag_definitions";
import { requireAuthUser, requireOrgAdmin } from "../shared/access";
import { MAX_GIT_BRANCH_LENGTH, MAX_TITLE_LENGTH } from "../shared/constants";
import { goneError } from "../shared/gone";
import { parsePrimaryColor } from "../shared/primary_color";
import { validateInputLength } from "../shared/validators";
import { startFirstVisit } from "./first_visit";
import { assertValidSlug, deriveSlugFromName, slugify } from "./slug";
import {
  isSlugHeldByAnotherOrganization,
  recordSlugChange,
} from "./slug_history";
import { DEFAULT_STATUSES } from "./status_definitions";
import { logVisibilityChange } from "./visibility_log";

const assertSlugAvailable = async (
  ctx: MutationCtx,
  options: { organizationId?: Id<"organizations">; slug: string }
): Promise<void> => {
  assertValidSlug(options.slug);
  const existingOrg = await ctx.db
    .query("organizations")
    .withIndex("by_slug", (q) => q.eq("slug", options.slug))
    .unique();
  if (existingOrg || (await isSlugHeldByAnotherOrganization(ctx, options))) {
    throw new ConvexError("This slug is already taken");
  }
};

const resolveSlugUpdate = async (
  ctx: MutationCtx,
  org: Doc<"organizations">,
  requested: string | undefined
): Promise<string> => {
  if (requested === undefined || requested === org.slug) {
    return org.slug;
  }
  const slug = slugify(requested);
  if (slug !== org.slug) {
    await assertSlugAvailable(ctx, { organizationId: org._id, slug });
    await recordSlugChange(ctx, {
      from: org.slug,
      organizationId: org._id,
      to: slug,
    });
  }
  return slug;
};

export const insertOrganization = async (
  ctx: MutationCtx,
  options: { isPublic?: boolean; name: string; slug?: string; userId: string }
) => {
  const slug = options.slug
    ? slugify(options.slug)
    : deriveSlugFromName(options.name);
  await assertSlugAvailable(ctx, { slug });

  const now = Date.now();
  const organizationId = await ctx.db.insert("organizations", {
    createdAt: now,
    isPublic: options.isPublic ?? false,
    name: options.name,
    slug,
    subscriptionStatus: "none",
    subscriptionTier: "free",
  });

  await ctx.db.insert("organizationMembers", {
    createdAt: now,
    organizationId,
    role: "owner",
    userId: options.userId,
  });

  for (const status of DEFAULT_STATUSES) {
    await ctx.db.insert("organizationStatuses", {
      ...status,
      createdAt: now,
      organizationId,
      updatedAt: now,
    });
  }

  for (const tag of DEFAULT_TAGS) {
    await ctx.db.insert("tags", {
      ...tag,
      createdAt: now,
      organizationId,
      updatedAt: now,
    });
  }

  return { id: organizationId, slug };
};

export const create = mutation({
  args: {
    isPublic: v.optional(v.boolean()),
    name: v.string(),
    slug: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    const created = await insertOrganization(ctx, {
      ...args,
      userId: user._id,
    });
    await startFirstVisit(ctx, created.id);
    return created;
  },
  returns: v.object({ id: v.id("organizations"), slug: v.string() }),
});

// Branch names reach GitHub as URL path segments; `..`, spaces and control characters never belong in one.
const GIT_BRANCH_PATTERN = /^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9._/-]*$/;

const assertValidGitBranch = (branch: string | undefined): void => {
  if (branch === undefined) {
    return;
  }
  validateInputLength(branch, MAX_GIT_BRANCH_LENGTH, "Target branch");
  if (!GIT_BRANCH_PATTERN.test(branch)) {
    throw new ConvexError("Target branch is not a valid git branch name");
  }
};

export const assertPlanAllowsBranding = async (
  ctx: MutationCtx,
  args: {
    hideBranding?: boolean;
    id: Id<"organizations">;
    primaryColor?: string;
  }
): Promise<void> => {
  if (!(args.primaryColor || args.hideBranding)) {
    return;
  }
  if ((await getOrgTier(ctx, args.id)) !== "pro") {
    throw new ConvexError("Custom branding requires a Pro subscription");
  }
};

export const parseOrganizationName = (
  name: string | undefined
): string | undefined => {
  if (name === undefined) {
    return;
  }
  const trimmed = name.trim();
  if (!trimmed) {
    throw new ConvexError("Name can’t be empty");
  }
  validateInputLength(trimmed, MAX_TITLE_LENGTH, "Name");
  return trimmed;
};

export const update = mutation({
  args: {
    changelogSettings: v.optional(
      v.object({
        autoPublishImported: v.optional(v.boolean()),
        autoVersioning: v.optional(v.boolean()),
        pushToGithubOnPublish: v.optional(v.boolean()),
        targetBranch: v.optional(v.string()),
        versionIncrement: v.optional(versionIncrementValidator),
        versionPrefix: v.optional(v.string()),
      })
    ),
    feedbackSettings: v.optional(
      v.object({
        defaultStatus: v.optional(
          v.union(
            v.literal("open"),
            v.literal("under_review"),
            v.literal("planned"),
            v.literal("in_progress"),
            v.literal("completed"),
            v.literal("closed")
          )
        ),
        defaultView: v.optional(
          v.union(v.literal("roadmap"), v.literal("feed"))
        ),
        requireApproval: v.optional(v.boolean()),
      })
    ),
    hideBranding: v.optional(v.boolean()),
    id: v.id("organizations"),
    isPublic: v.optional(v.boolean()),
    // null removes the logo; undefined leaves it unchanged.
    logo: v.optional(v.union(v.string(), v.null())),
    name: v.optional(v.string()),
    primaryColor: v.optional(v.string()),
    slug: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireOrgAdmin(
      ctx,
      args.id,
      "update this workspace"
    );
    const name = parseOrganizationName(args.name);
    assertValidGitBranch(args.changelogSettings?.targetBranch);

    const org = await ctx.db.get(args.id);
    if (!org) {
      throw goneError("workspace");
    }
    await assertPlanAllowsBranding(ctx, args);

    await logVisibilityChange(ctx, {
      actorId: user._id,
      isPublic: args.isPublic,
      organization: org,
    });
    const {
      id,
      changelogSettings,
      feedbackSettings,
      logo,
      primaryColor,
      ...updates
    } = args;
    await ctx.db.patch(id, {
      ...updates,
      ...(name !== undefined && { name }),
      slug: await resolveSlugUpdate(ctx, org, args.slug),
      ...(logo !== undefined && { logo: logo ?? undefined }),
      ...(primaryColor !== undefined && {
        primaryColor: parsePrimaryColor(primaryColor),
      }),
      ...(changelogSettings && {
        changelogSettings: { ...org.changelogSettings, ...changelogSettings },
      }),
      ...(feedbackSettings && {
        feedbackSettings: { ...org.feedbackSettings, ...feedbackSettings },
      }),
    });

    return id;
  },
  returns: v.id("organizations"),
});
