import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  createRequest,
  explainFailure,
  isSignInError,
} from "../api/client";
import {
  DEFAULT_WIDGET_CONFIG,
  loadWidgetConfig,
  parseWidgetConfig,
} from "../api/widget-config";
import { formatAgo, formatDay } from "../text/time";

const request = createRequest({
  baseUrl: "https://api.example.com",
  publicKey: "fb_pub_1",
  userToken: "signed",
});

const answer = (respond: () => Promise<Response>) => {
  const fetchMock = vi.fn((_url: string, _init: RequestInit) => respond());
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a request", () => {
  it("names the workspace by its key and the person by their token", async () => {
    const fetchMock = answer(() =>
      Promise.resolve(Response.json({ ok: true }))
    );

    await request("/api/v1/feedback/vote", { body: { a: 1 }, method: "POST" });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/v1/feedback/vote",
      {
        body: '{"a":1}',
        headers: {
          Authorization: "Bearer fb_pub_1",
          "Content-Type": "application/json",
          "X-User-Token": "signed",
        },
        method: "POST",
      }
    );
  });

  it("carries the reason and the status of a refusal", async () => {
    answer(() =>
      Promise.resolve(
        Response.json({ error: "Sign in first" }, { status: 401 })
      )
    );

    const refusal = await request("/x").catch((error: unknown) => error);

    expect(refusal).toBeInstanceOf(ApiError);
    expect(isSignInError(refusal)).toBe(true);
  });

  it("survives an answer that is not JSON", async () => {
    answer(() => Promise.resolve(new Response("<html>", { status: 502 })));

    await expect(request("/x")).rejects.toThrow("Request failed");
  });
});

describe("the words for a failure", () => {
  it("says what a visitor can do", () => {
    const failed = "Your vote didn’t go through.";

    expect(explainFailure(new ApiError("Title is too long", 400), failed)).toBe(
      "Title is too long"
    );
    expect(explainFailure(new ApiError("limit", 429), failed)).toContain(
      "in a minute"
    );
    expect(explainFailure(new ApiError("stack trace", 500), failed)).toBe(
      "Your vote didn’t go through. Try again."
    );
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    expect(explainFailure(new TypeError("fetch"), failed)).toContain("offline");
  });
});

describe("the settings of a widget", () => {
  it("reads what the team chose", () => {
    const config = parseWidgetConfig({
      hideBranding: true,
      isPublic: true,
      primaryColor: "#123456",
      widget: {
        allowScreenshots: false,
        enabled: true,
        label: "Ideas?",
        launcher: "text",
        position: "bottom-left",
        showReleaseNotes: false,
        showRoadmap: true,
        whoCanPost: "signed",
      },
    });

    expect(config).toMatchObject({
      hideBranding: true,
      primaryColor: "#123456",
      widget: { label: "Ideas?", launcher: "text", position: "bottom-left" },
    });
  });

  it("keeps the default of every field it does not understand", () => {
    expect(
      parseWidgetConfig({ widget: { label: " ", launcher: "hologram" } })
    ).toEqual(DEFAULT_WIDGET_CONFIG);
    expect(parseWidgetConfig(null)).toEqual(DEFAULT_WIDGET_CONFIG);
  });

  it("says which SDK asks, and starts with the defaults when offline", async () => {
    const fetchMock = answer(() =>
      Promise.reject(new TypeError("Failed to fetch"))
    );

    expect(await loadWidgetConfig(request, "1.2.0")).toEqual({
      config: DEFAULT_WIDGET_CONFIG,
      status: "unreachable",
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://api.example.com/api/v1/widget/config?sdkVersion=1.2.0"
    );
  });

  it("tells a refused key from an outage", async () => {
    answer(() =>
      Promise.resolve(
        Response.json({ error: "Invalid API key" }, { status: 401 })
      )
    );

    expect(await loadWidgetConfig(request)).toEqual({
      reason: "Invalid API key",
      status: "refused",
    });
  });
});

describe("dates", () => {
  const now = new Date(2026, 5, 15, 12).getTime();

  it.each([
    [0, "Just now"],
    [60_000, "1 minute ago"],
    [7_200_000, "2 hours ago"],
    [86_400_000, "1 day ago"],
    [6 * 86_400_000, "6 days ago"],
    [8 * 86_400_000, "Jun 7"],
  ])("reads %i ms ago as %s", (elapsed, expected) => {
    expect(formatAgo(now - elapsed, now)).toBe(expected);
  });

  it("names the year once it is another one", () => {
    expect(formatDay(new Date(2025, 11, 2).getTime(), now)).toBe("Dec 2, 2025");
  });
});
