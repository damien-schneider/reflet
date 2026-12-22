import { formatUtcDay } from "@/components/status/uptime/uptime-format";
import { CHANNEL_NAME } from "@/features/status/lib/health/audience-words";
import type { AlertChannel } from "@/features/status/lib/health/health-types";

/** Slack and Discord addresses say what they are; anything else is yours. */
export const kindFromUrl = (url: string): AlertChannel["kind"] => {
  const parsed = URL.canParse(url) ? new URL(url) : null;
  if (parsed?.hostname === "hooks.slack.com") {
    return "slack";
  }
  return parsed?.hostname === "discord.com" ||
    parsed?.hostname === "discordapp.com"
    ? "discord"
    : "webhook";
};

export interface DeliveryWords {
  hasFailed: boolean;
  text: string;
}

/** "Slack, last sent Dec 4", or that the last one never arrived. */
export const deliveryWords = ({
  kind,
  lastDelivery,
}: Pick<AlertChannel, "kind" | "lastDelivery">): DeliveryWords => {
  if (!lastDelivery) {
    return {
      hasFailed: false,
      text: `${CHANNEL_NAME[kind]}, nothing sent yet`,
    };
  }
  const day = formatUtcDay(lastDelivery.deliveredAt);
  return lastDelivery.error
    ? { hasFailed: true, text: `Last alert failed ${day}` }
    : { hasFailed: false, text: `${CHANNEL_NAME[kind]}, last sent ${day}` };
};
