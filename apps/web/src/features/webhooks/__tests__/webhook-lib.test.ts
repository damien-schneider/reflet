import { describe, expect, it } from "vitest";
import {
  ALL_EVENTS,
  eventLabel,
  summarizeEvents,
} from "@/features/webhooks/lib/webhook-events";
import type { Delivery } from "@/features/webhooks/lib/webhook-facts";
import {
  deliveryDetail,
  deliveryState,
  endpointName,
  webhookLine,
  webhookName,
  webhookTrouble,
} from "@/features/webhooks/lib/webhook-facts";
import { toId } from "@/lib/convex-helpers";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;

const delivery = (edits: Partial<Delivery>): Delivery => ({
  _creationTime: NOW,
  _id: toId("webhookDeliveries", "delivery"),
  attempts: 1,
  createdAt: NOW,
  event: "feedback.created",
  organizationId: toId("organizations", "org"),
  status: "success",
  webhookId: toId("organizationWebhooks", "hook"),
  ...edits,
});

describe("events", () => {
  it("says every event, or their names", () => {
    expect(summarizeEvents(ALL_EVENTS)).toBe("Every event");
    expect(
      summarizeEvents(["feedback.created", "feedback.status_changed"])
    ).toBe("New request, Stage change");
  });

  it("names the test event, and shows an unknown one as it came", () => {
    expect(eventLabel("ping")).toBe("Test event");
    expect(eventLabel("later.event")).toBe("later.event");
  });
});

describe("a delivery", () => {
  it("is sending at first and retrying after a failure", () => {
    expect(deliveryState({ attempts: 0, status: "pending" })).toBe("sending");
    expect(deliveryState({ attempts: 1, status: "pending" })).toBe("retrying");
    expect(deliveryState({ attempts: 1, status: "success" })).toBe("delivered");
    expect(deliveryState({ attempts: 3, status: "failed" })).toBe("failed");
  });

  it("says what the server answered and when the next try is", () => {
    const failed = delivery({
      lastError: "HTTP 500",
      nextAttemptAt: NOW + 10 * MINUTE,
      status: "pending",
    });
    expect(deliveryDetail(failed, NOW)).toBe(
      "HTTP 500. Next try in 10 minutes"
    );
    expect(deliveryDetail(failed, NOW + 9 * MINUTE)).toBe(
      "HTTP 500. Next try in 1 minute"
    );
    expect(deliveryDetail(failed, NOW + 11 * MINUTE)).toBe(
      "HTTP 500. Trying again now"
    );
    expect(deliveryDetail(delivery({ responseStatus: 204 }), NOW)).toBe(
      "Answered 204"
    );
  });
});

describe("an endpoint", () => {
  const url = "https://hooks.acme.com/reflet/";

  it("goes by its name, or by its address", () => {
    expect(endpointName(url)).toBe("hooks.acme.com/reflet");
    expect(webhookName({ description: undefined, url })).toBe(
      "hooks.acme.com/reflet"
    );
    expect(webhookName({ description: "Slack", url })).toBe("Slack");
    const running = { pausedAutomatically: false, url };
    expect(webhookLine({ ...running, description: undefined })).toBeUndefined();
    expect(webhookLine({ ...running, description: "Slack" })).toBe(
      "hooks.acme.com/reflet"
    );
  });

  it("warns before Reflet turns it off, and says so after", () => {
    const failing = {
      consecutiveFailures: 3,
      isActive: true,
      pausedAutomatically: false,
    };
    expect(webhookTrouble(failing)).toBe(
      "3 failures in a row. Reflet turns it off after 20."
    );
    expect(webhookTrouble({ ...failing, consecutiveFailures: 1 })).toBeNull();
    expect(webhookTrouble({ ...failing, isActive: false })).toBeNull();
    expect(
      webhookTrouble({
        consecutiveFailures: 20,
        isActive: false,
        pausedAutomatically: true,
      })
    ).toContain("after 20 failures in a row");
  });
});
