import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { findUserIdByEmail } from "../auth/user_by_email";
import { normalizeEmail } from "../email/suppression";
import { nonUserActorName } from "../shared/actors";
import { hasProvenAddress } from "./email_proof";
import type { ProfileScope } from "./known_author";
import { isKnownAuthor } from "./known_author";

const ANONYMOUS_PREFIX = "anonymous:";
const GUEST_PREFIX = "guest:";
const UNKNOWN_ADDRESS = "unknown";
const MAX_SAME_ADDRESS = 5;

export const personRef = v.union(
  v.object({ commentId: v.id("comments") }),
  v.object({ conversationId: v.id("supportConversations") }),
  v.object({ externalUserId: v.id("externalUsers") }),
  v.object({ feedbackId: v.id("feedback") }),
  v.object({ userId: v.string() })
);

export type PersonRef = Infer<typeof personRef>;

export type Account = NonNullable<
  Awaited<ReturnType<typeof authComponent.getAnyUserById>>
>;

/** Every record we can trust to be one and the same person. */
export interface PersonIdentity {
  account?: Account;
  /** The author id of someone who typed an address without signing in. */
  anonymousId?: string;
  email?: string;
  externalUser?: Doc<"externalUsers">;
  /** The conversation of someone who wrote without an account. */
  guestConversation?: Doc<"supportConversations">;
  /** Proven by a signed identity, a verified account or a received email. */
  isEmailConfirmed: boolean;
  /** A request nobody signed: all there is to know is the request itself. */
  unsignedRequest?: Doc<"feedback">;
}

const fromExternalUser = (
  externalUser: Doc<"externalUsers">
): PersonIdentity => ({
  email: externalUser.email,
  externalUser,
  isEmailConfirmed:
    externalUser.verified === true && Boolean(externalUser.email),
});

const fromAccount = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  userId: string
): Promise<PersonIdentity | null> => {
  // Checked first: reading an id that is not an account's throws.
  const isKnown = await isKnownAuthor(ctx, scope, userId);
  const account = isKnown
    ? await authComponent.getAnyUserById(ctx, userId)
    : null;
  return account
    ? {
        account,
        email: account.email,
        isEmailConfirmed: account.emailVerified,
      }
    : null;
};

const fromAnonymousId = (anonymousId: string): PersonIdentity => {
  const address = anonymousId.slice(ANONYMOUS_PREFIX.length);
  return address === UNKNOWN_ADDRESS
    ? { isEmailConfirmed: false }
    : { anonymousId, email: address, isEmailConfirmed: false };
};

const fromAuthorId = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  authorId: string
): Promise<PersonIdentity | null> => {
  if (authorId.startsWith(ANONYMOUS_PREFIX)) {
    return (await isKnownAuthor(ctx, scope, authorId))
      ? fromAnonymousId(authorId)
      : null;
  }
  const isNobody =
    nonUserActorName(authorId) !== undefined ||
    authorId.startsWith(GUEST_PREFIX);
  return isNobody ? null : await fromAccount(ctx, scope, authorId);
};

const fromRequest = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  feedback: Doc<"feedback">
): Promise<PersonIdentity | null> => {
  const { authorId, externalUserId } = feedback;
  const externalUser = externalUserId && (await ctx.db.get(externalUserId));
  if (externalUser) {
    return fromExternalUser(externalUser);
  }
  if (!authorId) {
    return {
      email: feedback.contactEmail,
      isEmailConfirmed: false,
      unsignedRequest: feedback,
    };
  }
  if (authorId.startsWith(ANONYMOUS_PREFIX)) {
    return { ...fromAnonymousId(authorId), unsignedRequest: feedback };
  }
  return await fromAuthorId(ctx, scope, authorId);
};

const fromConversation = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  conversation: Doc<"supportConversations">
): Promise<PersonIdentity | null> => {
  if (!scope.isAdmin) {
    return null;
  }
  if (!conversation.guestId) {
    return await fromAccount(ctx, scope, conversation.userId);
  }
  return {
    email: conversation.guestEmail,
    guestConversation: conversation,
    isEmailConfirmed: await hasProvenAddress(ctx, conversation),
  };
};

/** Whoever wrote a reply, so the thread never has to show their id. */
const fromComment = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  comment: Doc<"comments">
): Promise<PersonIdentity | null> => {
  const feedback = await ctx.db.get(comment.feedbackId);
  if (feedback?.organizationId !== scope.organizationId) {
    return null;
  }
  const { authorId, externalUserId } = comment;
  const externalUser = externalUserId && (await ctx.db.get(externalUserId));
  if (externalUser) {
    return fromExternalUser(externalUser);
  }
  return authorId ? await fromAuthorId(ctx, scope, authorId) : null;
};

const identify = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  person: PersonRef
): Promise<PersonIdentity | null> => {
  if ("userId" in person) {
    return await fromAuthorId(ctx, scope, person.userId);
  }
  if ("externalUserId" in person) {
    const externalUser = await ctx.db.get(person.externalUserId);
    return externalUser?.organizationId === scope.organizationId
      ? fromExternalUser(externalUser)
      : null;
  }
  if ("commentId" in person) {
    const comment = await ctx.db.get(person.commentId);
    return comment ? await fromComment(ctx, scope, comment) : null;
  }
  if ("feedbackId" in person) {
    const feedback = await ctx.db.get(person.feedbackId);
    return feedback?.organizationId === scope.organizationId
      ? await fromRequest(ctx, scope, feedback)
      : null;
  }
  const conversation = await ctx.db.get(person.conversationId);
  return conversation?.organizationId === scope.organizationId
    ? await fromConversation(ctx, scope, conversation)
    : null;
};

const findSignedUser = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  email: string
): Promise<Doc<"externalUsers"> | undefined> => {
  const candidates = await ctx.db
    .query("externalUsers")
    .withIndex("by_organization_email", (q) =>
      q.eq("organizationId", organizationId).eq("email", email)
    )
    .take(MAX_SAME_ADDRESS);
  return candidates.find((user) => user.verified === true);
};

/** Only accounts that did something here, so a card never reveals who has one. */
const findVerifiedAccount = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  email: string
): Promise<Account | undefined> => {
  const userId = await findUserIdByEmail(ctx, email);
  const identity = userId ? await fromAccount(ctx, scope, userId) : null;
  return identity?.isEmailConfirmed ? identity.account : undefined;
};

/**
 * Who a request, conversation or id belongs to. Records are only joined over an
 * address both sides proved: an email typed in a chat is a claim, and must not
 * make a stranger look like a verified customer.
 */
export const resolvePerson = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  person: PersonRef
): Promise<PersonIdentity | null> => {
  const identity = await identify(ctx, scope, person);
  if (!(identity?.email && identity.isEmailConfirmed)) {
    return identity;
  }
  const email = normalizeEmail(identity.email);
  return {
    ...identity,
    account: identity.account ?? (await findVerifiedAccount(ctx, scope, email)),
    externalUser:
      identity.externalUser ??
      (await findSignedUser(ctx, scope.organizationId, email)),
  };
};
