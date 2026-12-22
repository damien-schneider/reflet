import type { Infer, Validator } from "convex/values";
import { v } from "convex/values";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import type { ContentSearch } from "./content_search_groups";
import {
  conversationResult,
  personResult,
  releaseResult,
  requestResult,
  searchConversations,
  searchPeople,
  searchReleases,
  searchRequests,
  searchSurveys,
  surveyResult,
} from "./content_search_groups";

const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 100;
const RESULTS_PER_GROUP = 5;
const RESULTS_IN_SCOPE = 20;

const searchScope = v.union(
  v.literal("conversations"),
  v.literal("people"),
  v.literal("releases"),
  v.literal("requests"),
  v.literal("surveys")
);

const resultGroup = <Item, Path extends string>(
  item: Validator<Item, "required", Path>
) => v.object({ hasMore: v.boolean(), items: v.array(item) });

const searchResults = v.object({
  /** Always empty for members, who have no inbox. */
  conversations: resultGroup(conversationResult),
  people: resultGroup(personResult),
  releases: resultGroup(releaseResult),
  requests: resultGroup(requestResult),
  surveys: resultGroup(surveyResult),
});

const noMatches = () => ({ hasMore: false, items: [] });

/** Everything in one workspace that matches a few typed words, by kind. */
export const searchWorkspace = query({
  args: {
    organizationId: v.id("organizations"),
    query: v.string(),
    scope: v.optional(searchScope),
  },
  handler: async (ctx, args): Promise<Infer<typeof searchResults> | null> => {
    const { organizationId, scope } = args;
    const user = await authComponent.safeGetAuthUser(ctx);
    const membership =
      user && (await getOrgMembership(ctx, organizationId, user._id));
    if (!membership) {
      return null;
    }
    const search: ContentSearch = {
      limit: scope ? RESULTS_IN_SCOPE : RESULTS_PER_GROUP,
      organizationId,
      text: args.query.trim().slice(0, MAX_QUERY_LENGTH),
    };
    const canSearch = (group: Infer<typeof searchScope>): boolean =>
      search.text.length >= MIN_QUERY_LENGTH &&
      (scope === undefined || scope === group) &&
      (group !== "conversations" || isOrgAdmin(membership.role));

    const [conversations, people, releases, requests, surveys] =
      await Promise.all([
        canSearch("conversations")
          ? searchConversations(ctx, search)
          : noMatches(),
        canSearch("people") ? searchPeople(ctx, search) : noMatches(),
        canSearch("releases") ? searchReleases(ctx, search) : noMatches(),
        canSearch("requests") ? searchRequests(ctx, search) : noMatches(),
        canSearch("surveys") ? searchSurveys(ctx, search) : noMatches(),
      ]);
    return { conversations, people, releases, requests, surveys };
  },
  returns: v.union(searchResults, v.null()),
});
