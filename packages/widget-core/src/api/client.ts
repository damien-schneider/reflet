export type Guard<T> = (data: unknown) => data is T;

export const isRecord = (data: unknown): data is Record<string, unknown> =>
  typeof data === "object" && data !== null && !Array.isArray(data);

export const hasStrings = (data: unknown, keys: string[]): boolean =>
  isRecord(data) && keys.every((key) => typeof data[key] === "string");

export const isArrayOf =
  <T>(guard: Guard<T>) =>
  (data: unknown): data is T[] =>
    Array.isArray(data) && data.every(guard);

/** A request the API refused; `status` tells a rejected input (4xx) from an outage (5xx). */
export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export class UnexpectedResponseError extends Error {
  override readonly name = "UnexpectedResponseError";
}

/** A changed or broken answer fails here, loudly, and not deep in a template. */
export const parseResponse = <T>(data: unknown, guard: Guard<T>): T => {
  if (!guard(data)) {
    throw new UnexpectedResponseError("Unexpected response from Reflet");
  }
  return data;
};

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

interface RequestOptions {
  body?: unknown;
  method?: "GET" | "POST";
}

export type ApiRequest = (
  path: string,
  options?: RequestOptions
) => Promise<unknown>;

/** Calls the public API of the workspace a key belongs to. */
export const createRequest =
  ({
    baseUrl,
    publicKey,
    userToken,
  }: {
    baseUrl: string;
    publicKey: string;
    userToken?: string | null;
  }): ApiRequest =>
  async (path, { body, method = "GET" } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        Authorization: `Bearer ${publicKey}`,
        "Content-Type": "application/json",
        ...(userToken ? { "X-User-Token": userToken } : {}),
      },
      method,
    });
    const data = await readJson(response);
    if (!response.ok) {
      const reason =
        isRecord(data) && typeof data.error === "string"
          ? data.error
          : "Request failed";
      throw new ApiError(reason, response.status);
    }
    return data;
  };

const BAD_REQUEST = 400;
export const UNAUTHORIZED = 401;
export const FORBIDDEN = 403;
const TOO_MANY_REQUESTS = 429;

const isOffline = (): boolean =>
  typeof navigator !== "undefined" && !navigator.onLine;

/** Why something did not load, for a message with its own way to try again. */
export const explainLoadFailure = (fallback: string): string =>
  isOffline() ? "You’re offline." : fallback;

/**
 * What a visitor can do about a failure, in their words. `fallback` names what
 * failed. A reason the API gives is only shown when it is about what they sent.
 */
export const explainFailure = (error: unknown, fallback: string): string => {
  if (isOffline()) {
    return "You’re offline. Try again when you’re back online.";
  }
  const status = error instanceof ApiError ? error.status : 0;
  if (error instanceof ApiError && status === BAD_REQUEST) {
    return error.message;
  }
  return status === TOO_MANY_REQUESTS
    ? "Too many requests right now. Try again in a minute."
    : `${fallback} Try again.`;
};

/** The person has to sign in on the site first: their identity is missing or not signed. */
export const isSignInError = (error: unknown): boolean =>
  error instanceof ApiError && error.status === UNAUTHORIZED;
