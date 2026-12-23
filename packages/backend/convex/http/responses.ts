import { ConvexError } from "convex/values";
import { httpAction } from "../_generated/server";
import type { GithubFailure } from "../integrations/github/github_failure";
import {
  GITHUB_FAILURE_TEXT,
  readGithubRefusal,
} from "../integrations/github/github_failure";
import { readApiError } from "../shared/api_errors";
import { isRecord } from "../shared/json_record";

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

export const TOO_MANY_REQUESTS = 429;

const CONVEX_UNCAUGHT_PREFIX_PATTERN = /^Uncaught \w*Error: /;

/** An agent tries again later only for what may pass by itself. */
const GITHUB_REFUSED_STATUS: Record<GithubFailure, number> = {
  access_lost: 409,
  busy: TOO_MANY_REQUESTS,
  local_address: 409,
  unavailable: 503,
  unknown: 502,
};

const GITHUB_REFUSED_TEXT: Record<GithubFailure, string> = {
  ...GITHUB_FAILURE_TEXT,
  unknown: `GitHub refused this. ${GITHUB_FAILURE_TEXT.unknown}`,
};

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
  const failure = readGithubRefusal(data);
  return failure
    ? {
        message: GITHUB_REFUSED_TEXT[failure],
        status: GITHUB_REFUSED_STATUS[failure],
      }
    : readApiError(data);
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

/** The status a thrown error answers with. */
export function errorStatus(error: unknown): number {
  if (!(error instanceof ConvexError)) {
    return 500;
  }
  return readRefusal(error.data)?.status ?? 400;
}

export function corsOptionsHandler(): ReturnType<typeof httpAction> {
  return httpAction(async () => corsPreflightResponse());
}
