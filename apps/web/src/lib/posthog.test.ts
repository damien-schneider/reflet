import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONSENT_KEY } from "@/lib/cookie-consent";

const { capture, init, reset } = vi.hoisted(() => ({
  capture: vi.fn(),
  init: vi.fn(),
  reset: vi.fn(),
}));

vi.mock("posthog-js", () => ({ default: { init } }));
vi.mock("@reflet/env/web", () => ({
  env: {
    NEXT_PUBLIC_POSTHOG_HOST: "https://eu.i.posthog.com",
    NEXT_PUBLIC_POSTHOG_KEY: "phc_test",
    NODE_ENV: "production",
  },
}));

// PostHog starts once per page, so each case loads a fresh copy of the module.
async function openPage() {
  vi.resetModules();
  const { loadPostHog } = await import("@/lib/posthog");
  const analytics = await import("@/lib/analytics");
  return { ...analytics, loadPostHog };
}

describe("PostHog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    init.mockReturnValue({ capture, reset });
  });
  afterEach(() => {
    localStorage.clear();
  });

  it("does not start for a visitor who has not chosen yet", async () => {
    const page = await openPage();
    expect(await page.loadPostHog()).toBeNull();
    await page.capture("sign_out");
    expect(init).not.toHaveBeenCalled();
  });

  it("does not start for a visitor who declined", async () => {
    localStorage.setItem(CONSENT_KEY, "rejected");
    const page = await openPage();
    expect(await page.loadPostHog()).toBeNull();
    expect(init).not.toHaveBeenCalled();
  });

  it("starts once for a visitor who allowed it, however often it is asked for", async () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    const page = await openPage();
    await page.loadPostHog();
    await page.capture("feedback_voted", { action: "add" });
    expect(init).toHaveBeenCalledTimes(1);
    expect(init).toHaveBeenCalledWith("phc_test", expect.any(Object));
    expect(capture).toHaveBeenCalledWith("feedback_voted", { action: "add" });
  });

  it("forgets the person who signs out", async () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    const page = await openPage();
    await page.resetAnalytics();
    expect(reset).toHaveBeenCalled();
  });
});
