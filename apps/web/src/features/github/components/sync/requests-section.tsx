"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { TextMenu } from "@/components/list/text-menu";
import { useIssueSync } from "@/features/github/hooks/use-issue-sync";
import type { IssueSyncState } from "@/features/github/lib/github-connection";
import { PROMOTE_OPTIONS } from "@/features/github/lib/github-connection";
import { importStages } from "@/features/github/lib/label-mapping";
import { OptionRow } from "@/features/project/components/option-row";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsSection } from "@/features/project/components/settings-page";
import type { WorkspaceStage } from "@/lib/stage";
import { stageLabel } from "@/lib/stage";

function MergeFact() {
  return (
    <OptionRow
      hint="A pull request that says fixes reflet:<request ID> ships that request when it is merged. An agent set up with Reflet writes the line by itself."
      label="Merges ship the request"
    >
      <Text tone="muted">Always on</Text>
    </OptionRow>
  );
}

/** The other way round: what a request does on GitHub. */
export function RequestsSection({
  stages,
  state,
}: {
  stages: readonly WorkspaceStage[];
  state: IssueSyncState;
}) {
  const { isAdmin, organizationId } = useProjectContext();
  const { setPromote } = useIssueSync(organizationId);
  const status = state.promoteStatus ?? "planned";
  const choices = importStages(stages).map((stage) => ({
    label: stage.name,
    value: stage.semanticStatus,
  }));

  return (
    <SettingsSection
      description="What a request does in the repository."
      title="Requests to GitHub"
    >
      <OptionRow
        hint="The issue carries the text, the page and browser it came from, screenshots and a link back."
        label="Open a GitHub issue"
      >
        <TextMenu
          disabled={!isAdmin}
          label="Open a GitHub issue"
          onValueChange={(trigger) => setPromote(trigger, status)}
          options={PROMOTE_OPTIONS}
          value={state.promoteTrigger}
        />
      </OptionRow>
      {state.promoteTrigger === "on_status" ? (
        <OptionRow
          hint="As soon as a request gets there."
          label="Stage that opens it"
        >
          <TextMenu
            disabled={!isAdmin}
            label="Stage that opens the issue"
            onValueChange={(next) => setPromote("on_status", next)}
            options={
              choices.some((choice) => choice.value === status)
                ? choices
                : [{ label: stageLabel(status), value: status }, ...choices]
            }
            value={status}
          />
        </OptionRow>
      ) : null}
      <MergeFact />
    </SettingsSection>
  );
}
