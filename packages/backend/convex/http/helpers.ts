import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { httpAction } from "../_generated/server";
import type { TagColor } from "../feedback/tag_colors";
import { isTagColor } from "../feedback/tag_colors";
import { readApiError } from "../shared/api_errors";
import { MAX_USER_AGENT_LENGTH } from "../shared/constants";
import { isRecord } from "../shared/json_record";
import type { ApiCredential } from "./public_api/auth";

// ============================================
// TYPES
// ============================================

type ActionCtx = Parameters<Parameters<typeof httpAction>[0]>[0];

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

// ============================================
// RESPONSE HELPERS
// ============================================

const CORS_HEADERS = {
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-User-Token, X-Visitor-Id",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Max-Age": "86400",
} as const;

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    status,
  });
}

export function errorResponse(error: string, status = 400): Response {
  return jsonResponse({ error }, status);
}

const TOO_MANY_REQUESTS = 429;

const CONVEX_UNCAUGHT_PREFIX_PATTERN = /^Uncaught \w*Error: /;

/** The refusals that carry more than a sentence, with the status they ask for. */
function readRefusal(
  data: unknown
): { message: string; status: number } | undefined {
  if (!isRecord(data)) {
    return;
  }
  if (data.kind === "RateLimited") {
    return {
      message: "Too many requests. Try again later.",
      status: TOO_MANY_REQUESTS,
    };
  }
  return readApiError(data);
}

/** Keeps the thrown message but drops the stack Convex appends across function boundaries. */
export function clientErrorMessage(error: unknown): string {
  if (error instanceof ConvexError) {
    const refusal = readRefusal(error.data);
    if (refusal) {
      return refusal.message;
    }
    if (typeof error.data === "string") {
      return error.data;
    }
  }
  const firstLine =
    error instanceof Error ? (error.message.split("\n")[0] ?? "") : "";
  return (
    firstLine.replace(CONVEX_UNCAUGHT_PREFIX_PATTERN, "") ||
    "Internal server error"
  );
}

export function corsPreflightResponse(): Response {
  return new Response(null, { headers: CORS_HEADERS, status: 204 });
}

// ============================================
// VALUE EXTRACTORS
// ============================================

export function str(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function num(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

export function bool(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

export function strArr(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) {
    return;
  }
  return value.every((v): v is string => typeof v === "string")
    ? value
    : undefined;
}

export function requireStr(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value) {
    throw new ConvexError(`Missing required field: ${fieldName}`);
  }
  return value;
}

export function requireChoice<T extends string>(
  value: unknown,
  fieldName: string,
  allowed: readonly T[]
): T {
  const choice = allowed.find((option) => option === value);
  if (choice === undefined) {
    throw new ConvexError(`${fieldName} must be one of: ${allowed.join(", ")}`);
  }
  return choice;
}

export function optionalChoice<T extends string>(
  value: unknown,
  fieldName: string,
  allowed: readonly T[]
): T | undefined {
  return value === undefined || value === null
    ? undefined
    : requireChoice(value, fieldName, allowed);
}

export function optionalTagColor(value: unknown): TagColor | undefined {
  const color = str(value);
  if (color === undefined || isTagColor(color)) {
    return color;
  }
  throw new ConvexError(`Unknown tag color: ${color}`);
}

export function requireTagColor(value: unknown): TagColor {
  const color = optionalTagColor(value);
  if (color === undefined) {
    throw new ConvexError("Missing required field: color");
  }
  return color;
}

/** Same rule for the query string and the JSON body: absent, or a whole number (numeric strings allowed). */
export function optionalInt(
  value: unknown,
  fieldName: string,
  min: 0 | 1
): number | undefined {
  if (value === undefined || value === null || value === "") {
    return;
  }
  const int =
    typeof value === "number" || typeof value === "string"
      ? Number(value)
      : Number.NaN;
  if (!Number.isInteger(int) || int < min) {
    throw new ConvexError(
      min === 1
        ? `${fieldName} must be a positive integer`
        : `${fieldName} must be zero or a positive integer`
    );
  }
  return int;
}

const isStorageId = (value: unknown): value is Id<"_storage"> =>
  typeof value === "string" && value !== "";

export function parseStorageId(
  value: string | null | undefined,
  fieldName: string
): Id<"_storage"> {
  if (!isStorageId(value)) {
    throw new ConvexError(`Missing required field: ${fieldName}`);
  }
  return value;
}

export function optionalStorageId(
  value: string | null | undefined
): Id<"_storage"> | undefined {
  return isStorageId(value) ? value : undefined;
}

// ============================================
// JSON BODY PARSER
// ============================================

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

// ============================================
// AUTH HELPER
// ============================================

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

// ============================================
// ROUTE FACTORIES
// ============================================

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

function errorStatus(error: unknown): number {
  if (!(error instanceof ConvexError)) {
    return 500;
  }
  return readRefusal(error.data)?.status ?? 400;
}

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

export function corsOptionsHandler(): ReturnType<typeof httpAction> {
  return httpAction(async () => corsPreflightResponse());
}
