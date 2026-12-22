import { internal } from "../../_generated/api";
import type { Id, TableNames } from "../../_generated/dataModel";
import type { httpAction } from "../../_generated/server";
import {
  DEVTOOLS_TOKEN_API_PATHS,
  DEVTOOLS_TOKEN_PREFIX,
} from "../../devtools/constants";
import { hashSecretKey } from "../../feedback/api_auth";
import { verifyUserToken } from "../../feedback/user_token";
import type { WidgetConfig } from "../../organizations/widget_config";
import { rateLimiter } from "../../shared/rate_limits";
import { errorResponse } from "../helpers";
import { isRequestFromAllowedDomain, requestHost } from "./allowed_domains";

export type PublicApiCtx = Parameters<Parameters<typeof httpAction>[0]>[0];

export type ApiCredential =
  | { organizationApiKeyId: Id<"organizationApiKeys"> }
  | { devtoolsTokenId: Id<"devtoolsTokens"> };

export interface ApiAuthContext {
  credential: ApiCredential;
  /** Set only for a server-signed token — required to vote, comment, subscribe. */
  externalUserId?: Id<"externalUsers">;
  /** Secret keys and devtools tokens: private orgs, internal notes, private fields. */
  hasPrivateAccess: boolean;
  memberUserId?: string;
  organizationId: Id<"organizations">;
  /** Client-asserted identity: good enough to attribute a report, nothing else. */
  unverifiedExternalUserId?: Id<"externalUsers">;
}

export type AccessCheck =
  | { allowed: true; isPublic: boolean; widget: WidgetConfig }
  | { allowed: false; response: Response };

export function parseEnumParam<T extends string>(
  value: string | null,
  validValues: readonly T[]
): T | undefined {
  return (validValues as readonly string[]).includes(value ?? "")
    ? (value as T)
    : undefined;
}

export function parseOptionalId<T extends TableNames>(
  value: string | null | undefined
): Id<T> | undefined {
  return value ? (value as Id<T>) : undefined;
}

export function parseIntParam(value: string | null): number | undefined {
  if (!value) {
    return;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

async function checkOrganizationExists(
  ctx: PublicApiCtx,
  organizationId: Id<"organizations">
): Promise<AccessCheck> {
  const org = await ctx.runQuery(
    internal.feedback.api_public.getOrganizationConfig,
    { organizationId }
  );

  if (!org) {
    return {
      allowed: false,
      response: errorResponse("Organization not found", 404),
    };
  }

  return { allowed: true, isPublic: org.isPublic, widget: org.widget };
}

export async function checkOrganizationAccess(
  ctx: PublicApiCtx,
  organizationId: Id<"organizations">,
  hasPrivateAccess: boolean
): Promise<AccessCheck> {
  const found = await checkOrganizationExists(ctx, organizationId);
  if (!found.allowed) {
    return found;
  }

  if (!(found.isPublic || hasPrivateAccess)) {
    return {
      allowed: false,
      response: errorResponse(
        "This organization is not public. Use a secret key for private access.",
        403
      ),
    };
  }

  return found;
}

type PublicKeyWriteLimit =
  | "publicApiScreenshotUploadPerPublicKey"
  | "publicApiSurveyAnswerPerPublicKey"
  | "publicApiSurveyStartPerPublicKey"
  | "publicApiWritePerPublicKey";

// Widget ingest: a public key may write into a private org, never read from it.
export async function checkWriteQuota(
  ctx: PublicApiCtx,
  auth: ApiAuthContext,
  publicKeyLimit: PublicKeyWriteLimit = "publicApiWritePerPublicKey"
): Promise<AccessCheck> {
  const found = await checkOrganizationExists(ctx, auth.organizationId);
  if (!found.allowed) {
    return found;
  }

  const { ok } = await rateLimiter.limit(
    ctx,
    auth.hasPrivateAccess ? "publicApiWritePerSecretKey" : publicKeyLimit,
    {
      key:
        "devtoolsTokenId" in auth.credential
          ? auth.credential.devtoolsTokenId
          : auth.credential.organizationApiKeyId,
    }
  );

  if (!ok) {
    return {
      allowed: false,
      response: errorResponse(
        "Too many requests from this key. Try again in a minute.",
        429
      ),
    };
  }

  return found;
}

type AuthenticationResult =
  | { success: true; auth: ApiAuthContext }
  | { success: false; response: Response };

export interface DevtoolsMember {
  devtoolsTokenId: Id<"devtoolsTokens">;
  organizationId: Id<"organizations">;
  userId: string;
}

export async function verifyDevtoolsToken(
  ctx: PublicApiCtx,
  request: Request,
  token: string
): Promise<
  | { success: true; member: DevtoolsMember }
  | { success: false; response: Response }
> {
  const { pathname } = new URL(request.url);
  if (!DEVTOOLS_TOKEN_API_PATHS.some((path) => path === pathname)) {
    return {
      response: errorResponse(
        "Devtools tokens only reach the devtools endpoints.",
        403
      ),
      success: false,
    };
  }

  const member = await ctx.runQuery(
    internal.devtools.tokens.validateDevtoolsToken,
    { tokenHash: await hashSecretKey(token) }
  );
  if (!member) {
    return {
      response: errorResponse(
        "Invalid or expired devtools token. Reconnect from the devtools panel.",
        401
      ),
      success: false,
    };
  }

  await ctx.runMutation(internal.devtools.tokens.touchDevtoolsToken, {
    devtoolsTokenId: member.devtoolsTokenId,
  });
  return { member, success: true };
}

async function authenticateDevtoolsToken(
  ctx: PublicApiCtx,
  request: Request,
  token: string
): Promise<AuthenticationResult> {
  const verified = await verifyDevtoolsToken(ctx, request, token);
  if (!verified.success) {
    return verified;
  }
  return {
    auth: {
      credential: { devtoolsTokenId: verified.member.devtoolsTokenId },
      hasPrivateAccess: true,
      memberUserId: verified.member.userId,
      organizationId: verified.member.organizationId,
    },
    success: true,
  };
}

const requestSdkVersion = (request: Request): string | undefined =>
  new URL(request.url).searchParams.get("sdkVersion") ?? undefined;

type EndUser = Pick<
  ApiAuthContext,
  "externalUserId" | "unverifiedExternalUserId"
>;

/** Who the customer's site says is signed in, and whether its server signed that. */
async function identifyEndUser(
  ctx: PublicApiCtx,
  request: Request,
  key: { organizationId: Id<"organizations">; signingKey: string }
): Promise<EndUser> {
  const userToken = request.headers.get("X-User-Token");
  const decoded = userToken
    ? await verifyUserToken(userToken, key.signingKey)
    : null;
  if (!decoded) {
    return {};
  }
  const { user, verified } = decoded;
  const externalUserId =
    (await ctx.runMutation(internal.feedback.api_auth.getOrCreateExternalUser, {
      avatar: user.avatar,
      email: user.email,
      externalId: user.id,
      metadata: user.metadata,
      name: user.name,
      organizationId: key.organizationId,
      verified,
    })) ?? undefined;
  return verified
    ? { externalUserId }
    : { unverifiedExternalUserId: externalUserId };
}

/** The team sees which site was refused, in the install status. */
async function refuseOrigin(
  ctx: PublicApiCtx,
  organizationId: Id<"organizations">,
  host: string | null
): Promise<AuthenticationResult> {
  if (host) {
    await ctx.runMutation(internal.feedback.install_status.recordRefusal, {
      host,
      organizationId,
    });
  }
  return {
    response: errorResponse(
      "This API key is not allowed from this origin.",
      403
    ),
    success: false,
  };
}

export async function authenticateApiRequest(
  ctx: PublicApiCtx,
  request: Request
): Promise<AuthenticationResult> {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return {
      response: errorResponse("Missing or invalid Authorization header", 401),
      success: false,
    };
  }

  const apiKey = authHeader.slice(7);
  if (apiKey.startsWith(DEVTOOLS_TOKEN_PREFIX)) {
    return await authenticateDevtoolsToken(ctx, request, apiKey);
  }

  const validation = await ctx.runQuery(
    internal.feedback.api_auth.validateApiKey,
    { apiKey }
  );

  if (
    !(
      validation.success &&
      validation.organizationId &&
      validation.organizationApiKeyId
    )
  ) {
    return {
      response: errorResponse(validation.error ?? "Invalid API key", 401),
      success: false,
    };
  }

  const organizationId = validation.organizationId;
  const organizationApiKeyId = validation.organizationApiKeyId;
  const hasPrivateAccess = validation.isSecretKey ?? false;
  const host = hasPrivateAccess ? null : requestHost(request);

  const isAllowedOrigin =
    hasPrivateAccess ||
    isRequestFromAllowedDomain(request, validation.allowedDomains);
  if (!isAllowedOrigin) {
    return await refuseOrigin(ctx, organizationId, host);
  }

  await ctx.runMutation(
    internal.feedback.api_keys.updateOrganizationApiKeyLastUsed,
    {
      apiKeyId: organizationApiKeyId,
      host: host ?? undefined,
      sdkVersion: requestSdkVersion(request),
    }
  );

  const endUser = await identifyEndUser(ctx, request, {
    organizationId,
    signingKey: validation.secretKeyHash ?? "",
  });

  return {
    auth: {
      ...endUser,
      credential: { organizationApiKeyId },
      hasPrivateAccess,
      organizationId,
    },
    success: true,
  };
}
