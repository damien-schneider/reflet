import { Text } from "@ctrl-ui/react/ui/typography";
import { format } from "date-fns";

export type SyncStatus = "idle" | "syncing" | "success" | "error";

interface SyncStatusLineProps {
  isSyncing: boolean;
  lastSyncAt?: number;
  lastSyncError?: string;
  lastSyncStatus?: SyncStatus;
  subject: "issues" | "releases";
}

function describeSync({
  isSyncing,
  lastSyncAt,
  lastSyncError,
  lastSyncStatus,
  subject,
}: SyncStatusLineProps): { failed: boolean; text: string } | null {
  if (isSyncing || lastSyncStatus === "syncing") {
    return { failed: false, text: `Syncing ${subject}…` };
  }
  const when = lastSyncAt ? ` ${format(lastSyncAt, "PPp")}` : "";
  if (lastSyncStatus === "error") {
    const reason = lastSyncError ? `: ${lastSyncError}` : "";
    return { failed: true, text: `Last sync failed${when}${reason}` };
  }
  return when ? { failed: false, text: `Last synced${when}` } : null;
}

export function SyncStatusLine(props: SyncStatusLineProps) {
  const status = describeSync(props);
  return (
    <Text
      aria-live="polite"
      as="p"
      numeric
      tone={status?.failed ? "destructive" : "muted"}
    >
      {status?.text}
    </Text>
  );
}
