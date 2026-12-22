"use client";

import { Switch } from "@ctrl-ui/react/ui/switch";
import { useId } from "react";
import { LabelMappings } from "@/features/github/components/labels/label-mappings";
import { SyncLine } from "@/features/github/components/sync/sync-line";
import { useIssueSync } from "@/features/github/hooks/use-issue-sync";
import type { IssueSyncState } from "@/features/github/lib/github-connection";
import { OptionRow } from "@/features/project/components/option-row";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsSection } from "@/features/project/components/settings-page";
import type { WorkspaceStage } from "@/lib/stage";

const issues = (count: number) =>
  `${count.toLocaleString("en")} ${count === 1 ? "issue" : "issues"}`;

interface ImportSwitchProps {
  checked: boolean;
  hint: string;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}

function ImportSwitch({
  checked,
  hint,
  label,
  onCheckedChange,
}: ImportSwitchProps) {
  const { isAdmin } = useProjectContext();
  const id = useId();
  return (
    <OptionRow hint={hint} hintId={`${id}-hint`} htmlFor={id} label={label}>
      <Switch
        aria-describedby={`${id}-hint`}
        checked={checked}
        disabled={!isAdmin}
        id={id}
        onCheckedChange={onCheckedChange}
      />
    </OptionRow>
  );
}

export function IssuesSection({
  stages,
  state,
}: {
  stages: readonly WorkspaceStage[];
  state: IssueSyncState;
}) {
  const { organizationId } = useProjectContext();
  const { isSyncing, setImport, syncNow } = useIssueSync(organizationId);

  return (
    <SettingsSection
      description="The issues your team already tracks, next to what customers ask for."
      title="Issues to requests"
    >
      <ImportSwitch
        checked={state.isEnabled}
        hint="Only issues with one of the labels you list below."
        label="Turn issues into requests"
        onCheckedChange={(isEnabled) => setImport(isEnabled, state.autoSync)}
      />
      {state.isEnabled ? (
        <>
          <ImportSwitch
            checked={state.autoSync}
            hint="Off, they come in when you press Sync issues."
            label="Bring in new issues automatically"
            onCheckedChange={(autoSync) => setImport(true, autoSync)}
          />
          <LabelMappings isAutomatic={state.autoSync} stages={stages} />
          <SyncLine
            isSyncing={isSyncing}
            label="Sync issues"
            onSync={syncNow}
            state={state}
          >
            {state.syncedIssuesCount > 0
              ? `${issues(state.syncedIssuesCount)} read, ${state.importedCount ?? 0} on your board.`
              : null}
          </SyncLine>
        </>
      ) : null}
    </SettingsSection>
  );
}
