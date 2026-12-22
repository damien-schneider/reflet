import { v } from "convex/values";
import { z } from "zod";
import { components } from "../_generated/api";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";

const authUserRecord = z.object({ _id: z.string() }).nullable();

/** The account registered to an already-normalized email address, if any. */
export const findUserIdByEmail = async (
  ctx: QueryCtx,
  email: string
): Promise<string | null> => {
  const user = authUserRecord.parse(
    await ctx.runQuery(components.betterAuth.adapter.findOne, {
      model: "user",
      where: [{ field: "email", operator: "eq", value: email }],
    })
  );
  return user?._id ?? null;
};

/**
 * Deliberately enumerable: the unified auth form needs to know whether to show
 * sign-in or sign-up fields before the password is typed. Hiding it would only
 * move the signal to the sign-in error message.
 */
export const checkEmailExists = query({
  args: {
    email: v.string(),
  },
  handler: async (ctx, { email }) => {
    const normalizedEmail = email.toLowerCase().trim();

    if (!normalizedEmail) {
      return { exists: false };
    }

    return {
      exists: (await findUserIdByEmail(ctx, normalizedEmail)) !== null,
    };
  },
  returns: v.object({ exists: v.boolean() }),
});
