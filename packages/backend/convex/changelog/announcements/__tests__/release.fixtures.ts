import { vi } from "vitest";
import { z } from "zod";
import { api } from "../../../_generated/api";
import type { Doc, Id } from "../../../_generated/dataModel";
import type { MutationCtx } from "../../../_generated/server";
import { seedFeedback, seedOrganization } from "../../../test.fixtures";
import type { AuthTestUser } from "../../../test.helpers";
import { SCHEDULER_SLACK_MS, setupTest } from "../../../test.helpers";
import type { Announcement } from "../../tableFields";
import { ANNOUNCEMENT_DELAY_MS } from "../delivery";

export const ADMIN = { _id: "user_admin", email: "admin@example.com" };
export const MEMBER = { _id: "user_member", email: "member@example.com" };
export const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };
export const VOTER = { _id: "user_voter", email: "voter@example.com" };

export const EVERYBODY: Announcement = {
  emailSubscribers: true,
  moveRequestsTo: null,
  notifyVoters: true,
  pushToGithub: false,
};

const outgoingEmail = z.object({
  from: z.string(),
  headers: z.record(z.string(), z.string()).optional(),
  html: z.string(),
  subject: z.string(),
  text: z.string(),
  to: z.array(z.string()),
});

const outbox: z.infer<typeof outgoingEmail>[] = [];

/** What the provider was handed for one address, in order. */
export const lettersTo = (address: string) =>
  outbox.filter(({ to }) => to.includes(address));

const acceptBatch = (
  _url: string,
  request?: RequestInit
): Promise<Response> => {
  const emails = z
    .array(outgoingEmail)
    .safeParse(JSON.parse(String(request?.body ?? "[]")));
  const accepted = emails.success ? emails.data : [];
  outbox.push(...accepted);
  return Promise.resolve(
    Response.json({ data: accepted.map(() => ({ id: crypto.randomUUID() })) })
  );
};

/** Emails go to a provider that accepts everything; time stands still. */
export const startFakeEmailProvider = (): void => {
  outbox.length = 0;
  vi.useFakeTimers();
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubGlobal("fetch", acceptBatch);
};

export const stopFakeEmailProvider = (): void => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
};

const addMember = (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  member: { role: "admin" | "member"; userId: string }
) =>
  ctx.db.insert("organizationMembers", {
    ...member,
    createdAt: Date.now(),
    organizationId,
  });

const seedWorkspace = async (
  ctx: MutationCtx,
  overrides: Partial<Doc<"organizations">>
) => {
  const organizationId = await seedOrganization(ctx, overrides);
  await addMember(ctx, organizationId, { role: "admin", userId: ADMIN._id });
  await addMember(ctx, organizationId, { role: "member", userId: MEMBER._id });
  const feedbackId = await seedFeedback(ctx, organizationId, {
    title: "Dark mode",
  });
  const releaseId = await ctx.db.insert("releases", {
    createdAt: Date.now(),
    description: "Reflet now follows your system theme.",
    organizationId,
    title: "Night shift",
    updatedAt: Date.now(),
    version: "v1.2.0",
  });
  await ctx.db.insert("releaseFeedback", {
    createdAt: Date.now(),
    feedbackId,
    releaseId,
  });
  return { feedbackId, organizationId, releaseId };
};

/** A Pro workspace with one draft written for one request nobody asked for yet. */
export const setupRelease = async ({
  colleagues = [],
  organization = {},
  plan = "pro",
}: {
  /** Members besides the admin and the member every workspace has. */
  colleagues?: AuthTestUser[];
  organization?: Partial<Doc<"organizations">>;
  plan?: "free" | "pro";
} = {}) => {
  const t = setupTest({
    authUsers: [ADMIN, MEMBER, OUTSIDER, VOTER, ...colleagues],
    enforceTransactionLimits: true,
    stripeSubscriptionStatus: plan === "pro" ? "active" : null,
  });
  const ids = await t.run(async (ctx) => {
    const seeded = await seedWorkspace(ctx, organization);
    for (const { _id: userId } of colleagues) {
      await addMember(ctx, seeded.organizationId, { role: "member", userId });
    }
    return seeded;
  });
  const { feedbackId, organizationId, releaseId } = ids;
  const as = ({ _id }: { _id: string }) =>
    t.withIdentity({ sessionId: _id, subject: _id });

  const externalUser = (overrides: Partial<Doc<"externalUsers">>) =>
    t.run((ctx) =>
      ctx.db.insert("externalUsers", {
        createdAt: Date.now(),
        externalId: crypto.randomUUID(),
        lastSeenAt: Date.now(),
        organizationId,
        ...overrides,
      })
    );

  const manyVoters = (count: number, verified = true) =>
    t.run(async (ctx) => {
      const first = await ctx.db.query("externalUsers").collect();
      for (let index = first.length; index < first.length + count; index++) {
        const externalUserId = await ctx.db.insert("externalUsers", {
          createdAt: Date.now(),
          email: `voter${index}@acme.test`,
          externalId: `voter-${index}`,
          lastSeenAt: Date.now(),
          organizationId,
          verified,
        });
        await ctx.db.insert("feedbackVotes", {
          createdAt: Date.now(),
          externalUserId,
          feedbackId,
          voteType: "upvote",
        });
      }
    });

  const vote = (voter: Partial<Doc<"feedbackVotes">>) =>
    t.run((ctx) =>
      ctx.db.insert("feedbackVotes", {
        createdAt: Date.now(),
        feedbackId,
        voteType: "upvote",
        ...voter,
      })
    );

  const follow = (follower: Partial<Doc<"feedbackSubscriptions">>) =>
    t.run((ctx) =>
      ctx.db.insert("feedbackSubscriptions", {
        createdAt: Date.now(),
        feedbackId,
        ...follower,
      })
    );

  const subscriber = (overrides: Partial<Doc<"changelogSubscribers">>) =>
    t.run((ctx) =>
      ctx.db.insert("changelogSubscribers", {
        organizationId,
        subscribedAt: Date.now(),
        unsubscribeToken: crypto.randomUUID(),
        ...overrides,
      })
    );

  const manySubscribers = (count: number) =>
    t.run(async (ctx) => {
      for (let index = 0; index < count; index++) {
        await ctx.db.insert("changelogSubscribers", {
          email: `subscriber${index}@acme.test`,
          organizationId,
          subscribedAt: Date.now(),
          unsubscribeToken: `subscriber-${index}`,
        });
      }
    });

  const publish = (announcement: Announcement = EVERYBODY) =>
    as(ADMIN).mutation(api.changelog.actions.publish, {
      announcement,
      id: releaseId,
    });

  /** Lets the minute to undo pass, then everything it set off. */
  const letEmailsLeave = async () => {
    vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS + SCHEDULER_SLACK_MS);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
  };

  const sentEmails = async () => {
    const emails = await t.run((ctx) => ctx.db.query("emailSendLog").collect());
    return emails
      .map(({ emailType, to }) => ({ emailType, to }))
      .sort((a, b) => a.to.localeCompare(b.to));
  };

  const release = () => t.run((ctx) => ctx.db.get("releases", releaseId));

  return {
    ...ids,
    as,
    externalUser,
    follow,
    letEmailsLeave,
    manySubscribers,
    manyVoters,
    publish,
    release,
    sentEmails,
    subscriber,
    t,
    vote,
  };
};
