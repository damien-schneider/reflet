"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useId, useState } from "react";
import { Notice } from "@/components/state/notice";
import { DialogForm } from "@/components/ui/dialog-form";
import { SwatchSelectField } from "@/features/github/components/labels/swatch-select-field";
import { useGitHubLabels } from "@/features/github/hooks/use-github-labels";
import type { MappingDraft } from "@/features/github/lib/label-mapping";
import { OptionRow } from "@/features/project/components/option-row";
import { useProjectContext } from "@/features/project/components/project-context";
import type { WorkspaceStage } from "@/lib/stage";
import { getTagColorValues } from "@/lib/tag-colors";

const EMPTY_DRAFT: MappingDraft = {
  autoSync: true,
  githubLabelName: "",
  syncClosedIssues: false,
};

interface FieldsProps {
  draft: MappingDraft;
  onChange: (change: Partial<MappingDraft>) => void;
}

function labelPlaceholder(count: number | undefined): string {
  if (count === undefined) {
    return "Reading labels from GitHub…";
  }
  return count === 0 ? "This repository has no labels" : "Choose a label";
}

function GitHubLabelField({ draft, onChange }: FieldsProps) {
  const { organizationId } = useProjectContext();
  const result = useGitHubLabels(organizationId);
  if (result?.error) {
    return <Notice tone="error">{result.error}</Notice>;
  }
  const labels = result?.labels ?? [];
  return (
    <SwatchSelectField
      disabled={labels.length === 0}
      label="GitHub label"
      onValueChange={(name) =>
        onChange({
          githubLabelColor: labels.find((label) => label.name === name)?.color,
          githubLabelName: name,
        })
      }
      options={labels.map((label) => ({
        fill: `#${label.color}`,
        label: label.name,
        value: label.name,
      }))}
      placeholder={labelPlaceholder(result?.labels.length)}
      value={draft.githubLabelName}
    />
  );
}

function TargetFields({
  draft,
  onChange,
  stages,
}: FieldsProps & { stages: readonly WorkspaceStage[] }) {
  const { organizationId } = useProjectContext();
  const tags = useQuery(api.feedback.tags.list, { organizationId }) ?? [];
  return (
    <>
      <SwatchSelectField
        emptyLabel="Default stage"
        label="Stage it lands in"
        onValueChange={(status) =>
          onChange({
            defaultStatus: stages.find(
              (stage) => stage.semanticStatus === status
            )?.semanticStatus,
          })
        }
        options={stages.map((stage) => ({
          label: stage.name,
          value: stage.semanticStatus,
        }))}
        placeholder="Default stage"
        value={draft.defaultStatus ?? ""}
      />
      <SwatchSelectField
        emptyLabel="No tag"
        label="Tag"
        onValueChange={(tagId) =>
          onChange({ targetTagId: tags.find((tag) => tag._id === tagId)?._id })
        }
        options={tags.map((tag) => ({
          fill: getTagColorValues(tag.color).text,
          label: tag.name,
          value: tag._id,
        }))}
        placeholder="No tag"
        value={draft.targetTagId ?? ""}
      />
    </>
  );
}

function WhenFields({ draft, onChange }: FieldsProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <OptionRow
        hint="Off, they wait for Sync issues."
        hintId={`${id}-new-hint`}
        htmlFor={`${id}-new`}
        label="New issues come in by themselves"
      >
        <Switch
          aria-describedby={`${id}-new-hint`}
          checked={draft.autoSync}
          id={`${id}-new`}
          onCheckedChange={(autoSync) => onChange({ autoSync })}
        />
      </OptionRow>
      <OptionRow
        hint="They always land in your closed stage."
        hintId={`${id}-closed-hint`}
        htmlFor={`${id}-closed`}
        label="Bring in closed issues too"
      >
        <Switch
          aria-describedby={`${id}-closed-hint`}
          checked={draft.syncClosedIssues}
          id={`${id}-closed`}
          onCheckedChange={(syncClosedIssues) => onChange({ syncClosedIssues })}
        />
      </OptionRow>
    </div>
  );
}

function MappingForm({
  onDone,
  stages,
}: {
  onDone: () => void;
  stages: readonly WorkspaceStage[];
}) {
  const { organizationId } = useProjectContext();
  const save = useMutation(
    api.integrations.github.issue_mappings.upsertLabelMapping
  );
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const change = (next: Partial<MappingDraft>) =>
    setDraft((current) => ({ ...current, ...next }));

  return (
    <DialogForm
      failure="Couldn’t add the label. Try again."
      findProblem={() =>
        draft.githubLabelName ? null : "Choose the GitHub label first."
      }
      onDone={onDone}
      onSubmit={() => save({ ...draft, organizationId })}
      submitLabel="Add label"
    >
      <GitHubLabelField draft={draft} onChange={change} />
      <TargetFields draft={draft} onChange={change} stages={stages} />
      <WhenFields draft={draft} onChange={change} />
    </DialogForm>
  );
}

interface LabelMappingDialogProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  stages: readonly WorkspaceStage[];
}

export function LabelMappingDialog({
  onOpenChange,
  open,
  stages,
}: LabelMappingDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a label</DialogTitle>
          <DialogDescription>
            Every issue with this label becomes a request.
          </DialogDescription>
        </DialogHeader>
        <MappingForm onDone={() => onOpenChange(false)} stages={stages} />
      </DialogContent>
    </Dialog>
  );
}
