import type { ChangelogEntry, ChangelogLinkedItem } from "./types";

declare const __CONVEX_SITE_URL__: string;

function isErrorResponse(data: unknown): data is { error: string } {
  return (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
  );
}

function isLinkedItem(value: unknown): value is ChangelogLinkedItem {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "title" in value &&
    typeof value.title === "string"
  );
}

function isChangelogEntry(value: unknown): value is ChangelogEntry {
  if (!isLinkedItem(value)) {
    return false;
  }
  const entry: Record<string, unknown> = { ...value };
  return (
    (entry.description === undefined ||
      typeof entry.description === "string") &&
    (entry.version === undefined || typeof entry.version === "string") &&
    (entry.publishedAt === undefined ||
      typeof entry.publishedAt === "number") &&
    Array.isArray(entry.items) &&
    entry.items.every(isLinkedItem)
  );
}

function isChangelogEntryArray(data: unknown): data is ChangelogEntry[] {
  return Array.isArray(data) && data.every(isChangelogEntry);
}

function hidesBranding(data: unknown): boolean {
  return (
    typeof data === "object" &&
    data !== null &&
    "hideBranding" in data &&
    data.hideBranding === true
  );
}

export class ChangelogApi {
  private readonly publicKey: string;

  constructor(publicKey: string) {
    this.publicKey = publicKey;
  }

  private get(path: string): Promise<Response> {
    return fetch(`${__CONVEX_SITE_URL__}${path}`, {
      headers: {
        Authorization: `Bearer ${this.publicKey}`,
        "Content-Type": "application/json",
      },
      method: "GET",
    });
  }

  /** Whether the organization's plan removes the “Powered by Reflet” badge. */
  async getHideBranding(): Promise<boolean> {
    const response = await this.get("/api/v1/feedback");
    return response.ok && hidesBranding(await response.json());
  }

  async getChangelog(limit?: number): Promise<ChangelogEntry[]> {
    const params = new URLSearchParams();
    if (limit) {
      params.set("limit", String(limit));
    }

    const query = params.toString();
    const response = await this.get(
      `/api/v1/feedback/changelog${query ? `?${query}` : ""}`
    );

    const data: unknown = await response.json();

    if (!response.ok) {
      const message = isErrorResponse(data)
        ? data.error
        : "Failed to fetch changelog";
      throw new Error(message);
    }

    if (!isChangelogEntryArray(data)) {
      throw new Error("Invalid changelog data format");
    }

    return data;
  }
}
