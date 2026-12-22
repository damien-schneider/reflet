"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Plus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { RowCard } from "@/components/list/rows/row-card";
import { showUndoToast } from "@/components/state/undo-toast";
import { LabelMappingDialog } from "@/features/github/components/labels/label-mapping-dialog";
import type { LabelMapping } from "@/features/github/lib/github-connection";
import { runOrToast } from "@/features/github/lib/github-settings-errors";
import {
  describeMapping,
  importStages,
} from "@/features/github/lib/label-mapping";
import { useProjectContext } from "@/features/project/components/project-context";
import type { StageStatus, WorkspaceStage } from "@/lib/stage";
import { stageLabel } from "@/lib/stage";

/** The workspace's own name for it, or what the status means without one. */
function stageNameOf(
  stages: readonly WorkspaceStage[],
  status: StageStatus | undefined
): string | undefined {
  const stage = stages.find((choice) => choice.semanticStatus === status);
  return stage?.name ?? (status && stageLabel(status));
}

function MappingRow({
  isAutomatic,
  mapping,
  onRemove,
  stageName,
}: {
  isAutomatic: boolean;
  mapping: LabelMapping;
  onRemove?: () => void;
  stageName: string | undefined;
}) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span
        aria-hidden="true"
        className="bg-muted-foreground size-2.5 shrink-0 rounded-full"
        style={
          mapping.githubLabelColor
            ? { backgroundColor: `#${mapping.githubLabelColor}` }
            : undefined
        }
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Text
          className="truncate"
          title={mapping.githubLabelName}
          weight="medium"
        >
          {mapping.githubLabelName}
        </Text>
        <Text className="text-pretty" size="caption" tone="muted">
          {describeMapping({
            autoSync: mapping.autoSync && isAutomatic,
            stageName,
            syncClosedIssues: mapping.syncClosedIssues,
            tagName: mapping.tagName,
          })}
        </Text>
      </div>
      {onRemove ? (
        <Button
          aria-label={`Remove the rule for ${mapping.githubLabelName}`}
          onClick={onRemove}
          variant="ghost"
        >
          Remove
        </Button>
      ) : null}
    </li>
  );
}

/** Taking a rule away and putting it back are both one press. */
function useRemoveMapping() {
  const { organizationId } = useProjectContext();
  const remove = useMutation(
    api.integrations.github.issue_mappings.deleteLabelMapping
  );
  const restore = useMutation(
    api.integrations.github.issue_mappings.upsertLabelMapping
  );
  return async (mapping: LabelMapping) => {
    const isRemoved = await runOrToast(
      () => remove({ mappingId: mapping._id }),
      "Couldn’t remove the rule. Try again."
    );
    if (!isRemoved) {
      return;
    }
    showUndoToast({
      message: `Issues labeled ${mapping.githubLabelName} no longer come in`,
      onUndo: () =>
        restore({
          autoSync: mapping.autoSync,
          defaultStatus: mapping.defaultStatus,
          githubLabelColor: mapping.githubLabelColor,
          githubLabelName: mapping.githubLabelName,
          organizationId,
          syncClosedIssues: mapping.syncClosedIssues,
          targetTagId: mapping.targetTagId,
        }),
    });
  };
}

interface LabelMappingsProps {
  /** Whether anything comes in without pressing Sync. */
  isAutomatic: boolean;
  stages: readonly WorkspaceStage[];
}

export function LabelMappings({ isAutomatic, stages }: LabelMappingsProps) {
  const { isAdmin, organizationId } = useProjectContext();
  const mappings = useQuery(api.integrations.github.issues.getLabelMappings, {
    organizationId,
  });
  const removeMapping = useRemoveMapping();
  const [isAdding, setIsAdding] = useState(false);
  const choices = importStages(stages);

  if (!mappings) {
    return <ListSkeleton label="Loading label rules" shape="table" />;
  }

  return (
    <div className="flex flex-col items-start gap-3">
      {mappings.length > 0 ? (
        <RowCard className="w-full" label="Labels that come in">
          {mappings.map((mapping) => (
            <MappingRow
              isAutomatic={isAutomatic}
              key={mapping._id}
              mapping={mapping}
              onRemove={isAdmin ? () => removeMapping(mapping) : undefined}
              stageName={stageNameOf(choices, mapping.defaultStatus)}
            />
          ))}
        </RowCard>
      ) : (
        <Text as="p" className="text-pretty" tone="muted">
          No label is listed yet, so no issue comes in.
          {isAdmin ? "" : " An admin can add one."}
        </Text>
      )}
      {isAdmin ? (
        <Button onClick={() => setIsAdding(true)} variant="surface">
          <Plus aria-hidden="true" />
          Add a label
        </Button>
      ) : null}
      <LabelMappingDialog
        onOpenChange={setIsAdding}
        open={isAdding}
        stages={choices}
      />
    </div>
  );
}
