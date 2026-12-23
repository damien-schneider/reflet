"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowsClockwise } from "@phosphor-icons/react";
import type { GitHubStatus } from "@/features/github/lib/github-connection";
import { describeSync } from "@/features/github/lib/github-connection";
import { useProjectContext } from "@/features/project/components/project-context";
import { useMinute } from "@/hooks/use-minute";

interface SyncLineProps {
  /** A fact that goes first, e.g. "42 issues read." */
  children?: React.ReactNode;
  isSyncing: boolean;
  label: string;
  onSync: () => void;
  state: {
    lastSyncAt?: number;
    lastSyncError?: GitHubStatus["lastSyncError"];
    lastSyncStatus?: GitHubStatus["lastSyncStatus"];
  };
}

/** When GitHub was read for the last time, and the button to read it now. */
export function SyncLine({
  children,
  isSyncing,
  label,
  onSync,
  state,
}: SyncLineProps) {
  const { isAdmin } = useProjectContext();
  const minute = useMinute();
  const isBusy = isSyncing || state.lastSyncStatus === "syncing";
  const facts = describeSync({
    isSyncing: isBusy,
    lastSyncAt: state.lastSyncAt,
    lastSyncError: state.lastSyncError,
    lastSyncStatus: state.lastSyncStatus,
    now: minute ?? state.lastSyncAt ?? 0,
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <Text
        aria-live="polite"
        as="p"
        className="min-w-0 flex-1 basis-60 text-pretty"
        size="label"
        tone={facts?.isFailed ? "danger" : "muted"}
      >
        {children} {facts?.text ?? "Nothing synced yet."}
      </Text>
      {isAdmin ? (
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          onClick={onSync}
          variant="surface"
        >
          {isBusy ? (
            <Spinner aria-hidden="true" size="xs" />
          ) : (
            <ArrowsClockwise aria-hidden="true" />
          )}
          {label}
        </Button>
      ) : null}
    </div>
  );
}
