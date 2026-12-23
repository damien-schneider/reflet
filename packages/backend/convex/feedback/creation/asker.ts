import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { normalizeEmail } from "../../email/suppression";
import { MAX_EMAIL_LENGTH } from "../../shared/constants";
import { goneError } from "../../shared/gone";
import { isValidEmail, validateInputLength } from "../../shared/validators";

const MAX_NAME_LENGTH = 100;
const MAX_SAME_EMAIL = 20;

/** The customer a teammate writes a request down for. */
export const askerValidator = v.union(
  v.object({ externalUserId: v.id("externalUsers") }),
  v.object({ email: v.string(), name: v.optional(v.string()) })
);

export type Asker = Infer<typeof askerValidator>;

async function findOrAddByEmail(
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  person: { email: string; name?: string }
): Promise<Id<"externalUsers">> {
  const email = normalizeEmail(person.email);
  if (email.length > MAX_EMAIL_LENGTH || !isValidEmail(email)) {
    throw new ConvexError("Enter a valid email address");
  }
  const name = person.name?.trim();
  validateInputLength(name, MAX_NAME_LENGTH, "Name");
  const known = await ctx.db
    .query("externalUsers")
    .withIndex("by_organization_email", (q) =>
      q.eq("organizationId", organizationId).eq("email", email)
    )
    .take(MAX_SAME_EMAIL);
  const user = known.find((candidate) => candidate.verified) ?? known[0];
  if (user) {
    return user._id;
  }
  const now = Date.now();
  return await ctx.db.insert("externalUsers", {
    createdAt: now,
    email,
    // Never an id a customer's server would sign, so nobody can log in as it.
    externalId: `reflet:email:${email}`,
    lastSeenAt: now,
    name: name || undefined,
    organizationId,
    verified: false,
  });
}

export async function resolveAsker(
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  asker: Asker
): Promise<Id<"externalUsers">> {
  if ("email" in asker) {
    return await findOrAddByEmail(ctx, organizationId, asker);
  }
  const user = await ctx.db.get(asker.externalUserId);
  if (user?.organizationId !== organizationId) {
    throw goneError("customer");
  }
  return user._id;
}
