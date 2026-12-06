import { v } from "convex/values";
import { query } from "../_generated/server";
import { authComponent } from "./auth";

const currentUser = v.object({
  _id: v.string(),
  email: v.string(),
  emailVerified: v.boolean(),
  image: v.union(v.string(), v.null()),
  name: v.string(),
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return null;
    }
    return {
      _id: user._id,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image ?? null,
      name: user.name,
    };
  },
  returns: v.union(currentUser, v.null()),
});
