import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "../_generated/server";
import { isOrgMemberViewer, requireOrgAdmin } from "../shared/access";
import { goneError } from "../shared/gone";
import { assertPublicHttpUrl } from "../shared/outbound/public_fetch";
import { storedRow } from "../shared/stored_row";
import { websiteReferenceStatus } from "../shared/validators";
import { githubTables } from "./github/tableFields";
import { pageProblem, readPageProblem } from "./page_problem";

const TRAILING_SLASH_REGEX = /\/$/;
const PROMPT_EXCERPT_LENGTH = 1500;

export const websiteReferenceRow = storedRow(
  "websiteReferences",
  githubTables.websiteReferences
);

/** Renders scraped references for an AI prompt, including a bounded excerpt of each page's text. */
export function formatWebsiteContext(
  refs: Pick<
    Doc<"websiteReferences">,
    "description" | "scrapedContent" | "title" | "url"
  >[]
): string {
  return refs
    .map((ref) => {
      const title = ref.title ? `: ${ref.title}` : "";
      const description = ref.description ? ` - ${ref.description}` : "";
      const line = `- ${ref.url}${title}${description}`;
      return ref.scrapedContent
        ? `${line}\n  Page excerpt: ${ref.scrapedContent.slice(0, PROMPT_EXCERPT_LENGTH)}`
        : line;
    })
    .join("\n");
}

const readPage = v.object({
  _id: v.id("websiteReferences"),
  description: v.optional(v.string()),
  lastFetchedAt: v.optional(v.number()),
  problem: v.optional(pageProblem),
  status: websiteReferenceStatus,
  title: v.optional(v.string()),
  url: v.string(),
});

/** The pages the AI reads. Their whole text stays here: nobody is shown it. */
export const list = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args): Promise<Infer<typeof readPage>[]> => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return [];
    }

    const references = await ctx.db
      .query("websiteReferences")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    return references.map((reference) => ({
      _id: reference._id,
      description: reference.description,
      lastFetchedAt: reference.lastFetchedAt,
      problem: readPageProblem(reference.errorMessage),
      status: reference.status,
      title: reference.title,
      url: reference.url,
    }));
  },
  returns: v.array(readPage),
});

export const create = mutation({
  args: {
    organizationId: v.id("organizations"),
    url: v.string(),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "add pages");
    const parsedUrl = assertPublicHttpUrl(args.url);

    // Normalize URL: drop the trailing slash and fragment, keep the query (it can select the page).
    const normalizedUrl =
      parsedUrl.origin +
      parsedUrl.pathname.replace(TRAILING_SLASH_REGEX, "") +
      parsedUrl.search;

    const existing = await ctx.db
      .query("websiteReferences")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .filter((q) => q.eq(q.field("url"), normalizedUrl))
      .first();

    if (existing) {
      throw new ConvexError("The AI reads this page already.");
    }

    const now = Date.now();

    const referenceId = await ctx.db.insert("websiteReferences", {
      createdAt: now,
      organizationId: args.organizationId,
      status: "pending",
      updatedAt: now,
      url: normalizedUrl,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.integrations.website_reference_scrape.scrapeWebsite,
      { referenceId }
    );
    return referenceId;
  },
  returns: v.id("websiteReferences"),
});

/** The reference, for an admin only. `action` ends "Only admins can …". */
const requireReference = async (
  ctx: QueryCtx,
  id: Id<"websiteReferences">,
  action: string
): Promise<void> => {
  const reference = await ctx.db.get(id);
  if (!reference) {
    throw goneError("page");
  }
  await requireOrgAdmin(ctx, reference.organizationId, action);
};

export const remove = mutation({
  args: { id: v.id("websiteReferences") },
  handler: async (ctx, args) => {
    await requireReference(ctx, args.id, "remove pages");
    await ctx.db.delete(args.id);
    return true;
  },
  returns: v.boolean(),
});

/** Reads the page again. */
export const refresh = mutation({
  args: { id: v.id("websiteReferences") },
  handler: async (ctx, args) => {
    await requireReference(ctx, args.id, "read pages again");
    await ctx.db.patch(args.id, {
      status: "fetching",
      updatedAt: Date.now(),
    });

    await ctx.scheduler.runAfter(
      0,
      internal.integrations.website_reference_scrape.scrapeWebsite,
      { referenceId: args.id }
    );
    return true;
  },
  returns: v.boolean(),
});

export const updateStatus = internalMutation({
  args: {
    description: v.optional(v.string()),
    id: v.id("websiteReferences"),
    problem: v.optional(pageProblem),
    scrapedContent: v.optional(v.string()),
    status: websiteReferenceStatus,
    title: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, problem, status, ...page } = args;
    const now = Date.now();

    await ctx.db.patch(id, {
      ...page,
      status,
      updatedAt: now,
      ...(problem === undefined ? {} : { errorMessage: problem }),
      ...(status === "success"
        ? { errorMessage: undefined, lastFetchedAt: now }
        : {}),
    });
    return null;
  },
  returns: v.null(),
});

export const getReference = internalQuery({
  args: { id: v.id("websiteReferences") },
  handler: async (ctx, args) => await ctx.db.get(args.id),
  returns: v.union(websiteReferenceRow, v.null()),
});
