import { v } from "convex/values";
import { query } from "../_generated/server";
import { findUserIdByEmail } from "./user_by_email";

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
