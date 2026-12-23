"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { Text } from "@ctrl-ui/react/ui/typography";
import { isFeedbackStatusValue } from "@reflet/backend/convex/shared/validators";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";
import type { StageDraft } from "@/features/roadmap/hooks/use-stage-actions";
import { PHASE_MEANINGS, PHASES } from "@/features/roadmap/lib/stage-order";
import { useEdits } from "@/hooks/use-edits";
import type { StageStatus } from "@/lib/stage";
import { stageLabel } from "@/lib/stage";

function PhaseField({
  hint,
  onChange,
  value,
}: {
  hint?: string;
  onChange: (phase: StageStatus) => void;
  value: StageStatus;
}) {
  return (
    <FormField hint={hint ?? PHASE_MEANINGS[value]} label="Phase" name="phase">
      <Select
        onValueChange={(next) => {
          if (isFeedbackStatusValue(next)) {
            onChange(next);
          }
        }}
        value={value}
      >
        <SelectTrigger className="w-full">
          <SelectValue>
            <StageIcon status={value} />
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {PHASES.map((phase) => (
            <SelectItem key={phase} value={phase}>
              <StageIcon label={null} status={phase} />
              <span className="flex flex-col">
                <Text as="span" size="label" weight="medium">
                  {stageLabel(phase)}
                </Text>
                <Text as="span" size="caption" tone="muted">
                  {PHASE_MEANINGS[phase]}
                </Text>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}

interface StageFormProps {
  initial: StageDraft;
  onClose: () => void;
  onSave: (draft: StageDraft) => Promise<unknown>;
  /** Changing the phase of this many requests is worth a word. */
  requestCount?: number;
  submitLabel: string;
}

function phaseHint(
  draft: StageDraft,
  {
    initial,
    requestCount = 0,
  }: Pick<StageFormProps, "initial" | "requestCount">
): string | undefined {
  if (draft.semanticStatus === initial.semanticStatus || requestCount === 0) {
    return;
  }
  const requests =
    requestCount === 1
      ? "Its request changes"
      : `Its ${requestCount} requests change`;
  return `${PHASE_MEANINGS[draft.semanticStatus]} ${requests} phase with it, and nobody gets a message.`;
}

/** Name and phase of a stage: the same form to add one and to change one. */
export function StageForm({
  initial,
  onClose,
  onSave,
  requestCount,
  submitLabel,
}: StageFormProps) {
  const { change, values: draft } = useEdits(initial);
  const name = draft.name.trim();

  return (
    <DialogForm
      failure="Couldn’t save this stage. Try again."
      onDone={onClose}
      onSubmit={() => onSave({ ...draft, name })}
      problems={{ name: name ? null : "Give the stage a name." }}
      submitLabel={submitLabel}
    >
      <FormField label="Name" name="name">
        <Input
          autoComplete="off"
          maxLength={60}
          onChange={(event) => change({ name: event.target.value })}
          placeholder="Up next"
          value={draft.name}
        />
      </FormField>
      <PhaseField
        hint={phaseHint(draft, { initial, requestCount })}
        onChange={(semanticStatus) => change({ semanticStatus })}
        value={draft.semanticStatus}
      />
    </DialogForm>
  );
}

interface StageFormDialogProps extends Omit<StageFormProps, "onClose"> {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
}

export function StageFormDialog({
  isOpen,
  onOpenChange,
  title,
  ...form
}: StageFormDialogProps) {
  return (
    <FormDialog onOpenChange={onOpenChange} open={isOpen} title={title}>
      <StageForm {...form} onClose={() => onOpenChange(false)} />
    </FormDialog>
  );
}
