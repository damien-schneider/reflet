/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../../_generated/api";
import {
  lettersTo,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
} from "../../changelog/announcements/__tests__/release.fixtures";

const READER = "reader@acme.test";
const CONVEX_SITE_URL = "https://acme.convex.site";
const LOGO = "https://cdn.acme.test/logo.png";

const sendIncident = async (
  options: Parameters<typeof setupRelease>[0] = {}
) => {
  const org = await setupRelease(options);
  const { organizationId, t } = org;
  await t.run((ctx) =>
    ctx.db.insert("statusSubscribers", {
      email: READER,
      organizationId,
      subscribedAt: Date.now(),
      unsubscribeToken: "status-token",
    })
  );
  await t.action(internal.email.renderer.sendStatusIncidentEmail, {
    affectedMonitorNames: ["API"],
    message: "We are looking into it.",
    organizationId,
    organizationName: "Acme",
    severity: "major",
    status: "investigating",
    statusPageUrl: "https://reflet.app/acme/status",
    title: "API is slow",
    to: READER,
    unsubscribeToken: "status-token",
    unsubscribeUrl: "https://reflet.app/status/unsubscribe?token=status-token",
  });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  return { ...org, letter: lettersTo(READER)[0] };
};

beforeEach(() => {
  startFakeEmailProvider();
  vi.stubEnv("CONVEX_SITE_URL", CONVEX_SITE_URL);
});
afterEach(stopFakeEmailProvider);

describe("status emails", () => {
  test("look like the workspace, not like Reflet", async () => {
    const { letter } = await sendIncident({ organization: { logo: LOGO } });

    expect(letter?.from).toContain('"Acme"');
    expect(letter?.html).toContain(LOGO);
    expect(letter?.text).toContain("Sent with Reflet");
  });

  test("drop the Reflet line when a Pro workspace hides it", async () => {
    const { letter } = await sendIncident({
      organization: { hideBranding: true },
    });

    expect(letter?.text).toBeDefined();
    expect(letter?.text).not.toContain("Sent with Reflet");
  });

  test("stop with the mail client’s own button", async () => {
    const { letter, t } = await sendIncident();
    const url = letter?.headers?.["List-Unsubscribe"]?.slice(1, -1) ?? "";
    expect(url).toBe(
      `${CONVEX_SITE_URL}/status-unsubscribe?token=status-token`
    );

    const press = () =>
      t.fetch(url.slice(CONVEX_SITE_URL.length), { method: "POST" });

    expect((await press()).status).toBe(200);
    expect(
      await t.run((ctx) => ctx.db.query("statusSubscribers").collect())
    ).toEqual([]);
    expect((await press()).status).toBe(404);
  });
});
