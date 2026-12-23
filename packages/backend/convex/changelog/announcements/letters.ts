import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";
import { orgPublicBaseUrl } from "../../domains/publicUrl";
import { customerBrand, customerBrandOf } from "../../email/customers/brand";
import { isFeedbackPubliclyVisible } from "../../feedback/public_projection";
import { releaseExcerpt } from "../release_text";
import { publicReleaseUrl } from "../releases/public_url";
import type { ReleaseRecipient } from "./audience";
import { releaseRecipient } from "./audience";
import { isTeamAddress, mayReadChangelog } from "./reachability";

const EXCERPT_LENGTH = 300;

const letterRequest = v.object({
  title: v.string(),
  /** Null when only the team can open the request. */
  url: v.union(v.string(), v.null()),
});

const letter = v.object({
  /** They asked for something in it, and not only subscribed. */
  asked: v.boolean(),
  email: v.string(),
  /** What they asked for, without the requests they cannot open. */
  requests: v.array(letterRequest),
  unsubscribeToken: v.string(),
});

const preparedBatch = v.object({
  brand: customerBrand,
  letters: v.array(letter),
  organizationId: v.id("organizations"),
  release: v.object({
    excerpt: v.string(),
    title: v.string(),
    url: v.string(),
    version: v.optional(v.string()),
  }),
});

type LetterRequest = Infer<typeof letterRequest>;

/** The token that stops these emails, kept per address so the link never expires. */
const contactToken = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  email: string
): Promise<string> => {
  const known = await ctx.db
    .query("releaseEmailContacts")
    .withIndex("by_email_org", (q) =>
      q.eq("email", email).eq("organizationId", organizationId)
    )
    .first();
  if (known) {
    return known.token;
  }
  const token = crypto.randomUUID();
  await ctx.db.insert("releaseEmailContacts", {
    createdAt: Date.now(),
    email,
    organizationId,
    token,
  });
  return token;
};

/** A merge can move somebody’s vote to a request they were never shown. */
const createRequestReader = (
  ctx: MutationCtx,
  organization: Doc<"organizations">
) => {
  const known = new Map<Id<"feedback">, Doc<"feedback"> | null>();
  const isPublic = (request: Doc<"feedback">): boolean =>
    isFeedbackPubliclyVisible(organization, request);

  return async ({
    email,
    requestIds,
  }: ReleaseRecipient): Promise<LetterRequest[]> => {
    const requests: Doc<"feedback">[] = [];
    for (const requestId of requestIds) {
      const request = known.get(requestId) ?? (await ctx.db.get(requestId));
      known.set(requestId, request);
      requests.push(...(request ? [request] : []));
    }
    const opensAll =
      requests.every(isPublic) ||
      (await isTeamAddress(ctx, organization._id, email));
    return requests
      .filter((request) => opensAll || isPublic(request))
      .map((request) => ({
        title: request.title,
        url: isPublic(request)
          ? `${orgPublicBaseUrl(organization)}/feedback/${request._id}`
          : null,
      }));
  };
};

/** What one batch of emails says. Null when the release was taken down meanwhile. */
export const prepare = internalMutation({
  args: {
    recipients: v.array(releaseRecipient),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    const organization =
      release?.publishedAt && (await ctx.db.get(release.organizationId));
    if (!(release && organization)) {
      return null;
    }
    const readRequests = createRequestReader(ctx, organization);
    const writeLetter = async (
      recipient: ReleaseRecipient
    ): Promise<Infer<typeof letter>> => {
      const asked = recipient.requestIds.length > 0;
      return {
        asked,
        email: recipient.email,
        requests: await readRequests(recipient),
        unsubscribeToken:
          !asked && recipient.subscriberToken
            ? recipient.subscriberToken
            : await contactToken(ctx, organization._id, recipient.email),
      };
    };
    const letters: Infer<typeof letter>[] = [];
    for (const recipient of args.recipients) {
      // The workspace can turn private while the batches leave.
      if (await mayReadChangelog(ctx, organization, recipient.email)) {
        letters.push(await writeLetter(recipient));
      }
    }
    return {
      brand: await customerBrandOf(ctx, organization),
      letters,
      organizationId: organization._id,
      release: {
        excerpt: releaseExcerpt(release.description ?? "", EXCERPT_LENGTH),
        title: release.title,
        url: publicReleaseUrl(organization, release._id),
        version: release.version,
      },
    };
  },
  returns: v.union(preparedBatch, v.null()),
});

export const recordSent = internalMutation({
  args: { count: v.number(), releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (release) {
      await ctx.db.patch(release._id, {
        sentCount: (release.sentCount ?? 0) + args.count,
      });
    }
    return null;
  },
  returns: v.null(),
});
