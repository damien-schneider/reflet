const DEFAULT_BASE_URL = "https://harmless-clam-802.convex.site";

/** A response the API refused, with its HTTP status so callers can name the next step. */
export class RefletApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "RefletApiError";
    this.status = status;
  }
}

function errorMessageOf(data: unknown, status: number): string {
  const error =
    typeof data === "object" && data !== null
      ? Reflect.get(data, "error")
      : undefined;
  return typeof error === "string"
    ? error
    : `Request failed with status ${status}`;
}

export interface ClientConfig {
  readonly baseUrl?: string;
  readonly secretKey: string;
}

export class RefletTransport {
  protected readonly secretKey: string;
  protected readonly baseUrl: string;

  constructor(config: ClientConfig) {
    this.secretKey = config.secretKey;
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
  }

  protected async request<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.secretKey}`,
      "Content-Type": "application/json",
    };

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        body: body ? JSON.stringify(body) : undefined,
        headers,
        method,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to connect";
      throw new Error(`Network error reaching ${this.baseUrl}: ${message}`);
    }

    const text = await response.text();

    if (!text) {
      if (!response.ok) {
        throw new RefletApiError(
          errorMessageOf(null, response.status),
          response.status
        );
      }
      return {} as T;
    }

    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Invalid JSON response (status ${response.status})`);
    }

    if (!response.ok) {
      throw new RefletApiError(
        errorMessageOf(data, response.status),
        response.status
      );
    }

    return data as T;
  }

  protected buildQuery(
    params: Record<string, string | number | boolean | undefined>
  ): string {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        searchParams.set(key, String(value));
      }
    }
    const query = searchParams.toString();
    return query ? `?${query}` : "";
  }
}
