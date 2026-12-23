import type { QueryCtx } from "../../../_generated/server";
import type { AudienceRequest } from "../audience";
import type { AudienceReader } from "./page_writer";
import { createPublicReader } from "./public_reader";
import { createTeamReader } from "./team_reader";

/**
 * Reads who a release is announced to, a page at a time. Counting before a
 * publish and sending after it both go through here, so the numbers agree.
 */
export const createAudienceReader = async (
  ctx: QueryCtx,
  request: AudienceRequest
): Promise<AudienceReader> => {
  const organization = await ctx.db.get(request.organizationId);
  return organization?.isPublic
    ? createPublicReader(ctx, request)
    : await createTeamReader(ctx, request);
};
