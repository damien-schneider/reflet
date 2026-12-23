"use client";

import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { useId } from "react";
import { SetupProblem } from "@/features/github/components/sync/setup-problem";
import { SyncLine } from "@/features/github/components/sync/sync-line";
import { useReleaseSync } from "@/features/github/hooks/use-release-sync";
import type { GitHubStatus } from "@/features/github/lib/github-connection";
import { OptionRow } from "@/features/project/components/option-row";
import { useProjectContext } from "@/features/project/components/project-context";

interface BringInReleasesProps {
  /** What belongs to the switch, shown while it is on. */
  children?: React.ReactNode;
  status: GitHubStatus;
}

/** Whether new releases come in by themselves, and when they last did. */
export function BringInReleases({ children, status }: BringInReleasesProps) {
  const { isAdmin, organizationId } = useProjectContext();
  const { isSyncing, isTurningOn, setAutomatic, setupError, syncNow } =
    useReleaseSync({ hasWebhook: status.hasWebhook, organizationId });
  const id = useId();
  const isOn = status.autoSyncEnabled || isTurningOn;

  return (
    <>
      {setupError ? <SetupProblem error={setupError} /> : null}
      <OptionRow
        hint="Each release you publish on GitHub becomes a release note."
        hintId={`${id}-hint`}
        htmlFor={id}
        label="Bring in new releases"
      >
        {isTurningOn ? <Spinner aria-label="Turning on" size="xs" /> : null}
        <Switch
          aria-describedby={`${id}-hint`}
          checked={isOn}
          disabled={!isAdmin || isTurningOn}
          id={id}
          onCheckedChange={setAutomatic}
        />
      </OptionRow>
      {isOn ? children : null}
      <SyncLine
        isSyncing={isSyncing}
        label="Sync releases"
        onSync={syncNow}
        state={status}
      />
    </>
  );
}
