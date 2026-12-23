import { ConvexError } from "convex/values";

/** For what somebody else removed while this person still had it open. */
export const goneError = (thing: string): ConvexError<string> =>
  new ConvexError(
    `This ${thing} no longer exists. Someone may have deleted it.`
  );
