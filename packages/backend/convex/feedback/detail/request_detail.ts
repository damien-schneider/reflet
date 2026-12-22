import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
  publicOrganizationValidator,
  toPublicOrganization,
} from "../../organizations/queries";
import { organizationTables } from "../../organizations/tableFields";
import { isOrgAdmin } from "../../shared/membership";
import { memberRole } from "../../shared/validators";
import { getFeedbackCategories } from "../categories/visibility";
import { isStillTheirs } from "../creation/author_change";
import { isWaitingForAnswer, teamIdsOf } from "../first_answer";
import { originOf, requestOrigin } from "../people/origin";
import type { PersonResolver } from "../people/person";
import {
  createPersonResolver,
  personValidator,
  teammateValidator,
} from "../people/person";
import { publicationState } from "../property_values";
import { noteCountFor, projectFeedbackFor } from "../public_projection";
import { requestMilestone, requestTag, similarRequest } from "../rows/links";
import { publicationValidator } from "../rows/request_card";
import { requestDocFields, voteTypeOrNull } from "../rows/request_row";
import { votesBy } from "../voting/toggle_vote";
import { voteCountsOf } from "../voting/vote_counts";
import {
  claimOf,
  claimValidator,
  lastClaimValidator,
  latestTriage,
  readHistory,
  triageValidator,
} from "./history";
import {
  linkedRequest,
  mergedInto,
  mergedIntoOf,
  milestonesOf,
  releaseOf,
  releaseValidator,
  similarTo,
} from "./links";

/** What only the team sees. Visitors get null, false or an empty list. */
const teamFields = {
  /** The teammate who wrote it down for somebody else. */
  addedBy: v.union(teammateValidator, v.null()),
  askedFrom: v.union(requestOrigin, v.null()),
  assignee: v.union(teammateValidator, v.null()),
  claim: v.union(claimValidator, v.null()),
  decisionAuthor: v.union(teammateValidator, v.null()),
  isWaiting: v.boolean(),
  lastClaim: v.union(lastClaimValidator, v.null()),
  mergedIn: v.array(linkedRequest),
  publication: v.union(publicationValidator, v.null()),
  similarTo: v.union(similarRequest, v.null()),
  /** When it entered its stage. */
  stageSince: v.union(v.number(), v.null()),
  triage: v.union(triageValidator, v.null()),
};

const teamDetail = v.object(teamFields);

type TeamDetail = Infer<typeof teamDetail>;

export const requestDetail = v.object({
  ...requestDocFields,
  ...teamFields,
  author: personValidator,
  /** The viewer may change the words and move it to the trash. */
  canChange: v.boolean(),
  downvoteCount: v.number(),
  hasVoted: v.boolean(),
  isAuthor: v.boolean(),
  isMember: v.boolean(),
  mergedInto: v.union(linkedRequest, v.null()),
  milestones: v.array(requestMilestone),
  /** Team notes, beside the replies of `commentCount`. Null for visitors. */
  noteCount: v.union(v.number(), v.null()),
  organization: publicOrganizationValidator,
  organizationStatus: v.union(
    v.object({
      ...organizationTables.organizationStatuses.validator.fields,
      _creationTime: v.number(),
      _id: v.id("organizationStatuses"),
    }),
    v.null()
  ),
  release: v.union(releaseValidator, v.null()),
  role: v.union(memberRole, v.null()),
  tags: v.array(requestTag),
  upvoteCount: v.number(),
  userVoteType: voteTypeOrNull,
});

const NOTHING_FOR_VISITORS: TeamDetail = {
  addedBy: null,
  askedFrom: null,
  assignee: null,
  claim: null,
  decisionAuthor: null,
  isWaiting: false,
  lastClaim: null,
  mergedIn: [],
  publication: null,
  similarTo: null,
  stageSince: null,
  triage: null,
};

async function teamDetailOf(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  reader: { people: PersonResolver; teamIds: ReadonlySet<string> }
): Promise<TeamDetail> {
  const { people, teamIds } = reader;
  const claim = claimOf(feedback);
  const [history, addedBy, assignee, decisionAuthor] = await Promise.all([
    readHistory(ctx, feedback),
    people.teammateOf(feedback.addedBy),
    people.teammateOf(feedback.assigneeId),
    people.teammateOf(feedback.decisionUpdatedBy),
  ]);
  return {
    addedBy,
    askedFrom: originOf(feedback, teamIds),
    assignee,
    claim,
    decisionAuthor,
    isWaiting: await isWaitingForAnswer(ctx, feedback, teamIds),
    lastClaim: claim ? null : history.lastClaim,
    mergedIn: await mergedInto(ctx, feedback._id),
    publication: publicationState(feedback),
    similarTo: await similarTo(ctx, feedback),
    stageSince: history.stageSince,
    triage: await latestTriage(ctx, feedback._id),
  };
}

export interface DetailViewer {
  organization: Doc<"organizations">;
  /** Null for everybody outside the team. */
  role: Infer<typeof memberRole> | null;
  userId: string | undefined;
}

/** One request with everything its page shows, for one viewer. */
export async function toRequestDetail(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  viewer: DetailViewer
): Promise<Infer<typeof requestDetail>> {
  const { organization, role, userId } = viewer;
  const isMember = role !== null;
  const isAuthor = userId !== undefined && userId === feedback.authorId;
  const teamIds = await teamIdsOf(ctx, organization._id);
  const people = createPersonResolver(ctx, { isMember, teamIds });
  const [vote] = userId ? await votesBy(ctx, feedback._id, { userId }) : [];
  return {
    ...projectFeedbackFor(feedback, isMember),
    ...(isMember
      ? await teamDetailOf(ctx, feedback, { people, teamIds })
      : NOTHING_FOR_VISITORS),
    ...(await voteCountsOf(ctx, feedback)),
    author: await people.authorOf(feedback),
    canChange:
      isOrgAdmin(role ?? undefined) ||
      (isAuthor && (isMember || (await isStillTheirs(ctx, feedback)))),
    hasVoted: vote !== undefined,
    isAuthor,
    isMember,
    mergedInto: await mergedIntoOf(ctx, feedback, { isMember, organization }),
    milestones: await milestonesOf(ctx, feedback._id, isMember),
    noteCount: noteCountFor(feedback, isMember),
    organization: await toPublicOrganization(ctx, organization),
    organizationStatus: feedback.organizationStatusId
      ? await ctx.db.get(feedback.organizationStatusId)
      : null,
    release: await releaseOf(ctx, feedback._id, isMember),
    role,
    tags: await getFeedbackCategories(ctx, feedback._id, isMember),
    userVoteType: vote?.voteType ?? null,
  };
}
