import type { api } from "@reflet/backend/convex/_generated/api";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { countOf } from "@/lib/count-words";
import { momentLabel } from "@/lib/moment-label";

export type Webhook = FunctionReturnType<
  typeof api.webhooks.queries.list
>[number];

export type Delivery = Doc<"webhookDeliveries">;

export type DeliveryState =
  "delivered" | "failed" | "retrying" | "sending" | "skipped";

const MINUTE_MS = 60_000;
const TRAILING_SLASH = /\/$/;

export function deliveryState({
  attempts,
  status,
}: Pick<Delivery, "attempts" | "status">): DeliveryState {
  if (status === "pending") {
    return attempts > 0 ? "retrying" : "sending";
  }
  return status === "success" ? "delivered" : status;
}

const retryLabel = (nextAttemptAt: number, now: number): string => {
  const minutes = Math.ceil((nextAttemptAt - now) / MINUTE_MS);
  if (minutes <= 0) {
    return "Trying again now";
  }
  return `Next try in ${countOf(minutes, "minute")}`;
};

/** What the endpoint answered, and when Reflet tries again. */
export function deliveryDetail(
  delivery: Delivery,
  now: number = Date.now()
): string {
  const answer = delivery.lastError ?? "";
  if (delivery.status === "pending" && delivery.nextAttemptAt) {
    const retry = retryLabel(delivery.nextAttemptAt, now);
    return answer ? `${answer}. ${retry}` : retry;
  }
  if (delivery.status === "success") {
    return delivery.responseStatus ? `Answered ${delivery.responseStatus}` : "";
  }
  return answer;
}

/** The address without its scheme: "hooks.acme.com/reflet". */
export const endpointName = (url: string): string =>
  URL.canParse(url)
    ? `${new URL(url).host}${new URL(url).pathname}`.replace(TRAILING_SLASH, "")
    : url;

export const webhookName = ({
  description,
  url,
}: Pick<Webhook, "description" | "url">): string =>
  description || endpointName(url);

/** Under the name: why it is off, else the address when a name hides it. */
export function webhookLine(
  webhook: Pick<Webhook, "description" | "pausedAutomatically" | "url">
): string | undefined {
  if (webhook.pausedAutomatically) {
    return "Off after too many failures";
  }
  return webhook.description ? endpointName(webhook.url) : undefined;
}

/** The line under an endpoint that stopped or is failing. */
export function webhookTrouble(
  webhook: Pick<
    Webhook,
    "consecutiveFailures" | "isActive" | "pausedAutomatically"
  >
): string | null {
  const { consecutiveFailures: failures } = webhook;
  if (webhook.pausedAutomatically) {
    return `Reflet turned it off after ${failures} failures in a row. Fix the endpoint, then turn it back on.`;
  }
  return webhook.isActive && failures > 1
    ? `${failures} failures in a row. Reflet turns it off after 20.`
    : null;
}

export const deliveryMoment = (delivery: Delivery): string =>
  momentLabel(delivery.createdAt);
