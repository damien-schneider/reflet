import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { HISTORY_DAYS } from "@/features/portal/status/status-words";

export const STATUS = { name: "Status", path: "/status" };

export const statusMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) =>
      `Is ${name} working? Uptime of every service over the last ${HISTORY_DAYS} days, incidents and planned maintenance.`,
    path: STATUS.path,
    title: (name) => `Status – ${name}`,
  });
