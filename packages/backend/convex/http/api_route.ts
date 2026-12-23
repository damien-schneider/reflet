import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { httpAction } from "../_generated/server";
import { MAX_USER_AGENT_LENGTH } from "../shared/constants";
import { isRecord } from "../shared/json_record";
import type { ApiCredential } from "./public_api/auth";
import {
  clientErrorMessage,
  errorResponse,
  errorStatus,
  jsonResponse,
  TOO_MANY_REQUESTS,
} from "./responses";

export type RequestCredential =
  ApiCredential | { teamTokenId: Id<"teamAccessTokens"> };

export interface ApiRequestActor {
  credential: RequestCredential;
  organizationId: Id<"organizations">;
}

export interface AdminAuth extends ApiRequestActor {
  credential: ApiCredential;
}

type AuthenticationOutcome<TAuth> =
  { success: true; auth: TAuth } | { success: false; response: Response };

export async function parseJsonBody(
  request: Request
): Promise<
  | { success: true; body: Record<string, unknown> }
  | { success: false; response: Response }
> {
  try {
    const raw: unknown = await request.json();
    if (!isRecord(raw)) {
      return {
        response: errorResponse("Invalid JSON body", 400),
        success: false,
      };
    }
    return { body: raw, success: true };
  } catch {
    return {
      response: errorResponse("Invalid JSON body", 400),
      success: false,
    };
  }
}

async function authenticateAdminRequest(
  ctx: ActionCtx,
  request: Request
): Promise<
  { success: true; auth: AdminAuth } | { success: false; response: Response }
> {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return {
      response: errorResponse("Missing or invalid Authorization header", 401),
      success: false,
    };
  }

  const apiKey = authHeader.slice(7);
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

  if (!validation.isSecretKey) {
    return {
      response: errorResponse(
        "Admin API requires a secret key (fb_sec_*)",
        403
      ),
      success: false,
    };
  }

  // Awaited: Convex may drop what is still running once a request has answered.
  await ctx.runMutation(
    internal.feedback.api_keys.updateOrganizationApiKeyLastUsed,
    { apiKeyId: validation.organizationApiKeyId }
  );

  return {
    auth: {
      credential: { organizationApiKeyId: validation.organizationApiKeyId },
      organizationId: validation.organizationId,
    },
    success: true,
  };
}

interface ApiRequestOutcome {
  actor: ApiRequestActor;
  request: Request;
  response: Response;
}

// A throttled caller must not turn the limiter into a write amplifier.
const recordFailedApiRequest = async (
  ctx: ActionCtx,
  { actor, request, response }: ApiRequestOutcome
): Promise<void> => {
  if (response.status < 400 || response.status === TOO_MANY_REQUESTS) {
    return;
  }
  await ctx.runMutation(internal.feedback.api_auth.logApiRequest, {
    ...actor.credential,
    endpoint: new URL(request.url).pathname,
    method: request.method,
    organizationId: actor.organizationId,
    statusCode: response.status,
    userAgent: request.headers
      .get("User-Agent")
      ?.slice(0, MAX_USER_AGENT_LENGTH),
  });
};

export function apiRoute<TAuth extends ApiRequestActor>(
  authenticate: (
    ctx: ActionCtx,
    request: Request
  ) => Promise<AuthenticationOutcome<TAuth>>,
  respond: (ctx: ActionCtx, request: Request, auth: TAuth) => Promise<Response>
): ReturnType<typeof httpAction> {
  return httpAction(async (ctx, request) => {
    let auth: TAuth;
    try {
      const authResult = await authenticate(ctx, request);
      if (!authResult.success) {
        return authResult.response;
      }
      auth = authResult.auth;
    } catch (error) {
      return errorResponse(clientErrorMessage(error), 500);
    }

    let response: Response;
    try {
      response = await respond(ctx, request, auth);
    } catch (error) {
      response = errorResponse(clientErrorMessage(error), errorStatus(error));
    }
    await recordFailedApiRequest(ctx, { actor: auth, request, response });
    return response;
  });
}

export function adminGet(
  handler: (ctx: ActionCtx, auth: AdminAuth, url: URL) => Promise<unknown>
): ReturnType<typeof httpAction> {
  return apiRoute(authenticateAdminRequest, async (ctx, request, auth) => {
    const data = await handler(ctx, auth, new URL(request.url));
    if (data === null) {
      return errorResponse("Not found", 404);
    }
    return jsonResponse(data);
  });
}

export function adminPost(
  handler: (
    ctx: ActionCtx,
    auth: AdminAuth,
    body: Record<string, unknown>
  ) => Promise<unknown>
): ReturnType<typeof httpAction> {
  return apiRoute(authenticateAdminRequest, async (ctx, request, auth) => {
    const bodyResult = await parseJsonBody(request);
    if (!bodyResult.success) {
      return bodyResult.response;
    }
    return jsonResponse(await handler(ctx, auth, bodyResult.body));
  });
}
