import type {
  AlertChannel,
  CappedCount,
  Monitor,
  MonitorId,
} from "@/features/status/lib/health/health-types";
import { peopleWords } from "@/features/status/lib/health/health-words";
import { andWords } from "@/lib/list-words";

export const CHANNEL_NAME: Record<AlertChannel["kind"], string> = {
  discord: "Discord",
  slack: "Slack",
  webhook: "Webhook",
};

export const channelLabel = (
  channel: Pick<AlertChannel, "kind" | "label">
): string => channel.label ?? CHANNEL_NAME[channel.kind];

export type ServiceOption = Pick<Monitor, "_id" | "isPublic" | "name">;

/** In the order of the list, without what was deleted since it was picked. */
export const existingServices = (
  services: readonly Pick<ServiceOption, "_id">[],
  selected: readonly MonitorId[]
): MonitorId[] => {
  const picked = new Set(selected);
  return services.map(({ _id }) => _id).filter((id) => picked.has(id));
};

/** Picked, and every one of them deleted since. */
export const isPickGone = (
  services: readonly Pick<ServiceOption, "_id">[],
  picked: readonly MonitorId[]
): boolean =>
  picked.length > 0 && existingServices(services, picked).length === 0;

/** A notice that touches only team-only services never leaves the team. */
export const isTeamOnly = (
  services: readonly ServiceOption[],
  selected: readonly MonitorId[]
): boolean => {
  const picked = new Set(selected);
  return (
    picked.size > 0 &&
    !services.some(({ _id, isPublic }) => isPublic && picked.has(_id))
  );
};

export interface Audience {
  channels: readonly Pick<AlertChannel, "kind" | "label">[];
  followers: CappedCount;
  /** The workspace and at least one affected service are public. */
  isPublicNotice: boolean;
}

const MAX_NAMED_CHANNELS = 2;

const channelWords = (channels: Audience["channels"]): string =>
  channels.length > MAX_NAMED_CHANNELS
    ? `${channels.length} alert channels`
    : channels.map(channelLabel).join(" and ");

/** Who gets an email from this notice, or `null` when nobody does. */
export const emailedPeople = ({
  followers,
  isPublicNotice,
}: Audience): string | null =>
  isPublicNotice && followers.count > 0 ? peopleWords(followers) : null;

/** What pressing the button does, before it is pressed. */
export const consequenceWords = (audience: Audience): string => {
  const people = emailedPeople(audience);
  const effects = [
    audience.isPublicNotice ? "shows on the public page" : null,
    people ? `emails ${people}` : null,
    audience.channels.length > 0
      ? `posts to ${channelWords(audience.channels)}`
      : null,
  ].filter((effect) => effect !== null);
  if (effects.length === 0) {
    return "Only your team sees this.";
  }
  const list = andWords(effects);
  return `${list.charAt(0).toUpperCase()}${list.slice(1)}.`;
};
