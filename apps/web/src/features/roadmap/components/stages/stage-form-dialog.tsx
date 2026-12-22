"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@ctrl-ui/react/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { Text } from "@ctrl-ui/react/ui/typography";
import { isFeedbackStatusValue } from "@reflet/backend/convex/shared/validators";
import { useId, useState } from "react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import type { StageDraft } from "@/features/roadmap/hooks/use-stage-actions";
import { PHASE_MEANINGS, PHASES } from "@/features/roadmap/lib/stage-order";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { StageStatus } from "@/lib/stage";
import { stageLabel } from "@/lib/stage";
import { submitWith } from "@/lib/submit-with";
import { withPending } from "@/lib/with-pending";

function PhaseField({
  hint,
  onChange,
  value,
}: {
  hint?: string;
  onChange: (phase: StageStatus) => void;
  value: StageStatus;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>Phase</FieldLabel>
      <Select
        onValueChange={(next) => {
          if (isFeedbackStatusValue(next)) {
            onChange(next);
          }
        }}
        value={value}
      >
        <SelectTrigger className="w-full" id={id}>
          <SelectValue>
            <StageIcon status={value} />
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {PHASES.map((phase) => (
            <SelectItem key={phase} value={phase}>
              <StageIcon showLabel={false} status={phase} />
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
      <FieldDescription>{hint ?? PHASE_MEANINGS[value]}</FieldDescription>
    </Field>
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

function StageForm({
  initial,
  onClose,
  onSave,
  requestCount,
  submitLabel,
}: StageFormProps) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const name = draft.name.trim();

  const handleSubmit = async () => {
    if (!name || isSaving) {
      return;
    }
    try {
      await withPending(setIsSaving, () => onSave({ ...draft, name }));
      onClose();
    } catch (cause) {
      setError(
        convexErrorMessage(cause, "Couldn’t save this stage. Try again.")
      );
    }
  };

  return (
    <form className="contents" onSubmit={submitWith(handleSubmit)}>
      <ResponsiveDialogBody className="flex flex-col gap-5">
        <Field>
          <FieldLabel>Name</FieldLabel>
          <FieldControl
            render={
              <Input
                autoComplete="off"
                autoFocus
                maxLength={60}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
                placeholder="Up next"
                value={draft.name}
              />
            }
          />
        </Field>
        <PhaseField
          hint={phaseHint(draft, { initial, requestCount })}
          onChange={(semanticStatus) => setDraft({ ...draft, semanticStatus })}
          value={draft.semanticStatus}
        />
        {error ? (
          <Text as="p" role="alert" size="label" tone="danger">
            {error}
          </Text>
        ) : null}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
        <Button disabled={!name || isSaving} type="submit" variant="solid">
          {isSaving ? "Saving…" : submitLabel}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  );
}

interface StageFormDialogProps extends Omit<StageFormProps, "onClose"> {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
}

/** Name and phase of a stage: the same form to add one and to change one. */
export function StageFormDialog({
  isOpen,
  onOpenChange,
  title,
  ...form
}: StageFormDialogProps) {
  return (
    <ResponsiveDialog onOpenChange={onOpenChange} open={isOpen}>
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <StageForm {...form} onClose={() => onOpenChange(false)} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
