import { v } from "convex/values";
import { internalQuery } from "../_generated/server";

export const getRelease = internalQuery({
  args: {
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => await ctx.db.get(args.releaseId),
});

export const getOrganization = internalQuery({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => await ctx.db.get(args.organizationId),
});
