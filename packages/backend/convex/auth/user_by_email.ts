import { z } from "zod";
import { components } from "../_generated/api";
import type { QueryCtx } from "../_generated/server";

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
