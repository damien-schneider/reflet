import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONSENT_KEY } from "@/lib/cookie-consent";

const { init } = vi.hoisted(() => ({ init: vi.fn() }));

vi.mock("posthog-js", () => ({ default: { init } }));
vi.mock("@reflet/env/web", () => ({
  env: {
    NEXT_PUBLIC_POSTHOG_HOST: "https://eu.i.posthog.com",
    NEXT_PUBLIC_POSTHOG_KEY: "phc_test",
    NODE_ENV: "production",
  },
}));

// The module starts PostHog as a side effect of loading, so each case loads a fresh copy.
async function loadInstrumentation() {
  vi.resetModules();
  await import("./instrumentation-client");
}

describe("PostHog start-up", () => {
  beforeEach(() => {
    init.mockClear();
  });
  afterEach(() => {
    localStorage.clear();
  });

  it("does not start analytics for a visitor who has not chosen yet", async () => {
    await loadInstrumentation();
    expect(init).not.toHaveBeenCalled();
  });

  it("does not start analytics for a visitor who declined", async () => {
    localStorage.setItem(CONSENT_KEY, "rejected");
    await loadInstrumentation();
    expect(init).not.toHaveBeenCalled();
  });

  it("starts analytics once the visitor allowed them", async () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    await loadInstrumentation();
    expect(init).toHaveBeenCalledWith("phc_test", expect.any(Object));
  });
});
