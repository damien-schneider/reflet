import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { requireOrgAdmin } from "../shared/access";
import {
  MAX_CHANGELOG_VERSION_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
} from "../shared/constants";
import { validateInputLength } from "../shared/validators";
import { assertVersionAvailable } from "./release_lifecycle";

export const create = mutation({
  args: {
    description: v.optional(v.string()),
    organizationId: v.id("organizations"),
    title: v.string(),
    version: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    validateInputLength(args.title, MAX_TITLE_LENGTH, "Title");
    validateInputLength(
      args.description,
      MAX_DESCRIPTION_LENGTH,
      "Description"
    );
    validateInputLength(args.version, MAX_CHANGELOG_VERSION_LENGTH, "Version");

    const { user } = await requireOrgAdmin(
      ctx,
      args.organizationId,
      "create releases"
    );
    await assertVersionAvailable(ctx, args.organizationId, {
      version: args.version,
    });

    const now = Date.now();
    return await ctx.db.insert("releases", {
      authorId: user._id,
      createdAt: now,
      description: args.description,
      organizationId: args.organizationId,
      title: args.title,
      updatedAt: now,
      version: args.version,
    });
  },
  returns: v.id("releases"),
});

const requireOwnMilestone = async (
  ctx: QueryCtx,
  release: Doc<"releases">,
  milestoneId: Id<"milestones"> | null | undefined
): Promise<void> => {
  const milestone = milestoneId ? await ctx.db.get(milestoneId) : null;
  if (milestoneId && milestone?.organizationId !== release.organizationId) {
    throw new ConvexError("Milestone not found");
  }
};

/** Admins. What is left out stays as it is; an empty version clears it. */
export const update = mutation({
  args: {
    description: v.optional(v.string()),
    id: v.id("releases"),
    /** The milestone this release completes, or null for none. */
    milestoneId: v.optional(v.union(v.id("milestones"), v.null())),
    title: v.optional(v.string()),
    version: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    validateInputLength(args.title, MAX_TITLE_LENGTH, "Title");
    validateInputLength(
      args.description,
      MAX_DESCRIPTION_LENGTH,
      "Description"
    );
    validateInputLength(args.version, MAX_CHANGELOG_VERSION_LENGTH, "Version");

    const release = await ctx.db.get(args.id);
    if (!release) {
      throw new Error("Release not found");
    }
    await requireOrgAdmin(ctx, release.organizationId, "update releases");
    const version = args.version?.trim();
    await assertVersionAvailable(ctx, release.organizationId, {
      current: release.version,
      version,
    });

    await requireOwnMilestone(ctx, release, args.milestoneId);

    const { id, milestoneId, version: _rawVersion, ...updates } = args;
    await ctx.db.patch(id, {
      ...updates,
      ...(milestoneId !== undefined && {
        milestoneId: milestoneId ?? undefined,
      }),
      ...(version !== undefined && { version: version || undefined }),
      updatedAt: Date.now(),
    });

    return id;
  },
  returns: v.id("releases"),
});
