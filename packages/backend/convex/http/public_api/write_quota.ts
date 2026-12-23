import { rateLimiter } from "../../shared/rate_limits";
import { whoIsOverLimit } from "../../shared/visitor_limits";
import { errorResponse, TOO_MANY_REQUESTS } from "../responses";
import type { AccessCheck, ApiAuthContext, PublicApiCtx } from "./auth";
import { checkOrganizationExists } from "./auth";

const PUBLIC_KEY_LIMITS = {
  screenshot: {
    perOrg: "publicApiScreenshotPerOrg",
    perVisitor: "publicApiScreenshotPerVisitor",
  },
  surveyAnswer: {
    perOrg: "publicApiSurveyAnswerPerOrg",
    perVisitor: "publicApiSurveyAnswerPerVisitor",
  },
  surveyStart: {
    perOrg: "publicApiSurveyStartPerOrg",
    perVisitor: "publicApiSurveyStartPerVisitor",
  },
  write: {
    perOrg: "publicApiWritePerOrg",
    perVisitor: "publicApiWritePerVisitor",
  },
} as const;

const TOO_MANY = {
  everybody: "This team receives a lot right now. Try again in a minute.",
  key: "Too many requests from this key. Try again in a minute.",
  visitor: "You’ve sent a lot in a short time. Try again in a minute.",
} as const;

/**
 * Who used up the writes of this minute. A public key is on every page of the
 * site, so there it is the visitor who counts, then everybody together.
 */
async function whoWritesTooMuch(
  ctx: PublicApiCtx,
  auth: ApiAuthContext,
  action: keyof typeof PUBLIC_KEY_LIMITS
): Promise<keyof typeof TOO_MANY | null> {
  if (!auth.hasPrivateAccess) {
    return await whoIsOverLimit(ctx, {
      ...PUBLIC_KEY_LIMITS[action],
      organizationId: auth.organizationId,
      personId: auth.externalUserId,
    });
  }
  const { ok } = await rateLimiter.limit(ctx, "publicApiWritePerSecretKey", {
    key:
      "devtoolsTokenId" in auth.credential
        ? auth.credential.devtoolsTokenId
        : auth.credential.organizationApiKeyId,
  });
  return ok ? null : "key";
}

/** Widget ingest: a public key may write into a private workspace, never read from it. */
export async function checkWriteQuota(
  ctx: PublicApiCtx,
  auth: ApiAuthContext,
  action: keyof typeof PUBLIC_KEY_LIMITS = "write"
): Promise<AccessCheck> {
  const found = await checkOrganizationExists(ctx, auth.organizationId);
  if (!found.allowed) {
    return found;
  }
  const over = await whoWritesTooMuch(ctx, auth, action);
  return over === null
    ? found
    : {
        allowed: false,
        response: errorResponse(TOO_MANY[over], TOO_MANY_REQUESTS),
      };
}
