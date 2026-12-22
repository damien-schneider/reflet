import { api } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import {
  ADMIN,
  CUSTOMER,
  setupSupportTeam,
} from "../../support/__tests__/team.fixtures";
import { seedFeedback } from "../../test.fixtures";
import type { PersonRef } from "../identity";

export const setupPeople = async (options: { pro?: boolean } = {}) => {
  const team = await setupSupportTeam(options);
  const { organizationId, t } = team;

  const profileFor = (person: PersonRef, viewer: { _id: string } = ADMIN) =>
    team.as(viewer).query(api.people.profile.get, { organizationId, person });

  const seedAppUser = (overrides: Partial<Doc<"externalUsers">> = {}) =>
    t.run((ctx) =>
      ctx.db.insert("externalUsers", {
        createdAt: 1000,
        email: "sofia@northwind.test",
        externalId: "u_sofia",
        lastSeenAt: 5000,
        metadata: { plan: "Pro", secretKey: "hidden" },
        name: "Sofia Klein",
        organizationId,
        verified: true,
        ...overrides,
      })
    );

  const seedRequest = (overrides: Partial<Doc<"feedback">> = {}) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, overrides));

  const seedVote = (
    feedbackId: Id<"feedback">,
    voter: Pick<Doc<"feedbackVotes">, "externalUserId" | "userId">
  ) =>
    t.run((ctx) =>
      ctx.db.insert("feedbackVotes", {
        createdAt: Date.now(),
        feedbackId,
        voteType: "upvote",
        ...voter,
      })
    );

  /** A request in the workspace of somebody else. */
  const seedForeignRequest = (overrides: Partial<Doc<"feedback">> = {}) =>
    t.run(async (ctx) => {
      const other = await ctx.db
        .query("organizations")
        .withIndex("by_slug", (q) => q.eq("slug", "other"))
        .unique();
      if (!other) {
        throw new Error("Other workspace was not seeded");
      }
      return await seedFeedback(ctx, other._id, overrides);
    });

  /** An email that arrived in this conversation. */
  const receiveEmail = (
    conversationId: Id<"supportConversations">,
    email: { from: string; senderAuthenticated: boolean }
  ) =>
    t.run((ctx) =>
      ctx.db.insert("supportInboundEmails", {
        ...email,
        conversationId,
        receivedAt: Date.now(),
        resendEmailId: crypto.randomUUID(),
        status: "appended",
        subject: "Re: export",
        to: ["support@acme.test"],
      })
    );

  return {
    ...team,
    profileFor,
    receiveEmail,
    seedAppUser,
    seedForeignRequest,
    seedRequest,
    seedVote,
  };
};

export const CUSTOMER_REF: PersonRef = { userId: CUSTOMER._id };
