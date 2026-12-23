import type { Infer } from "convex/values";
import { v } from "convex/values";
import { query } from "../_generated/server";
import { organizationTables } from "../organizations/tableFields";
import { isOrgMemberViewer } from "../shared/access";
import { storedRow } from "../shared/stored_row";
import { categoryVisibleToViewer } from "./categories/visibility";

const tagChoice = storedRow("tags", organizationTables.tags).pick(
  "_id",
  "color",
  "description",
  "icon",
  "name",
  "settings",
  "slug"
);

/** The tags one can pick or filter by. */
export const list = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args): Promise<Infer<typeof tagChoice>[]> => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return [];
    }

    const isMember = await isOrgMemberViewer(ctx, args.organizationId);
    if (!(isMember || org.isPublic)) {
      return [];
    }

    const tags = await ctx.db
      .query("tags")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    return tags
      .filter((tag) => categoryVisibleToViewer(tag, isMember))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ _id, color, description, icon, name, settings, slug }) => ({
        _id,
        color,
        description,
        icon,
        name,
        settings,
        slug,
      }));
  },
  returns: v.array(tagChoice),
});
