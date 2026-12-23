import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { isSameDay } from "date-fns";
import { dayLabel, momentLabel } from "@/lib/moment-label";

export type WorkspaceKey = FunctionReturnType<
  typeof api.feedback.api_admin.getApiKeys
>[number];

const DAY_MS = 86_400_000;

/** The line under the name: since when it is off, or where it came from. */
export function keyOrigin(key: WorkspaceKey, now: number = Date.now()): string {
  if (!key.isActive) {
    return key.deactivatedAt
      ? `Off since ${dayLabel(key.deactivatedAt, now)}`
      : "Off";
  }
  if (key.source === "cli") {
    return "Made on Agents and CLI";
  }
  return isSameDay(key.createdAt, now)
    ? "Created today"
    : `Created ${dayLabel(key.createdAt, now)}`;
}

export const isNewKey = (
  key: WorkspaceKey,
  now: number = Date.now()
): boolean => key.isActive && !key.lastUsedAt && now - key.createdAt < DAY_MS;

export const keyLastUsed = (
  key: WorkspaceKey,
  now: number = Date.now()
): string => (key.lastUsedAt ? momentLabel(key.lastUsedAt, now) : "Never");
