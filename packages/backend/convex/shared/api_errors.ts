import { ConvexError } from "convex/values";

/**
 * Client errors that carry their HTTP status across `ctx.runMutation` and
 * `ctx.runAction`: only a ConvexError's `data` survives that boundary, so the
 * status rides in the data instead of an error subclass.
 */
const API_ERROR_STATUS = {
  conflict: 409,
  not_found: 404,
  too_many_requests: 429,
} as const;

type ApiErrorCode = keyof typeof API_ERROR_STATUS;

interface ApiErrorData {
  code: ApiErrorCode;
  message: string;
}

export function apiError(
  code: ApiErrorCode,
  message: string
): ConvexError<{ code: ApiErrorCode; message: string }> {
  return new ConvexError({ code, message });
}

function isApiErrorData(data: unknown): data is ApiErrorData {
  return (
    typeof data === "object" &&
    data !== null &&
    "code" in data &&
    "message" in data &&
    typeof data.message === "string" &&
    (data.code === "conflict" ||
      data.code === "not_found" ||
      data.code === "too_many_requests")
  );
}

/** The HTTP status and message an API error asks for, if `data` is one. */
export function readApiError(
  data: unknown
): { message: string; status: number } | undefined {
  if (!isApiErrorData(data)) {
    return;
  }
  return { message: data.message, status: API_ERROR_STATUS[data.code] };
}
