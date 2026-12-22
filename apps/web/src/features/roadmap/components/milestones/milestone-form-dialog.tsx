"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Label } from "@ctrl-ui/react/ui/label";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId, useState } from "react";
import { ChoiceBar } from "@/components/list/choices/choice-bar";
import type { MilestoneDraft } from "@/features/roadmap/hooks/milestones/use-milestone-actions";
import {
  fromDateField,
  HORIZON_LABELS,
  HORIZONS,
  toDateField,
} from "@/features/roadmap/lib/milestones/milestone-time";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitWith } from "@/lib/submit-with";
import { withPending } from "@/lib/with-pending";

const NEW_MILESTONE: MilestoneDraft = {
  description: "",
  horizon: "now",
  isPublic: true,
  name: "",
  targetDate: undefined,
};

interface FieldsProps {
  draft: MilestoneDraft;
  onChange: (changes: Partial<MilestoneDraft>) => void;
}

/** A date, or a rough answer while there is none. */
function WhenFields({ draft, onChange }: FieldsProps) {
  return (
    <div className="flex flex-col gap-3">
      <Field>
        <FieldLabel>Target date</FieldLabel>
        <FieldControl
          render={
            <Input
              onChange={(event) =>
                onChange({ targetDate: fromDateField(event.target.value) })
              }
              type="date"
              value={toDateField(draft.targetDate)}
            />
          }
        />
        <FieldDescription>
          {draft.targetDate === undefined
            ? "No date yet? Say roughly when."
            : "Clear it to go back to a rough answer."}
        </FieldDescription>
      </Field>
      {draft.targetDate === undefined ? (
        <ChoiceBar
          className="-ms-1"
          label="Roughly when"
          onValueChange={(horizon) => onChange({ horizon })}
          options={HORIZONS.map((value) => ({
            label: HORIZON_LABELS[value],
            value,
          }))}
          value={draft.horizon}
        />
      ) : null}
    </div>
  );
}

function PublicField({ draft, onChange }: FieldsProps) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <Switch
        aria-describedby={`${id}-hint`}
        checked={draft.isPublic}
        className="mt-0.5"
        id={id}
        onCheckedChange={(isPublic) => onChange({ isPublic })}
      />
      <div className="flex flex-col gap-0.5">
        <Label htmlFor={id}>Customers can see it</Label>
        <Text as="span" id={`${id}-hint`} size="label" tone="muted">
          Off keeps the name and the date inside the team.
        </Text>
      </div>
    </div>
  );
}

function TextFields({ draft, onChange }: FieldsProps) {
  return (
    <>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldControl
          render={
            <Input
              autoComplete="off"
              autoFocus
              onChange={(event) => onChange({ name: event.target.value })}
              placeholder="January 4.2"
              value={draft.name}
            />
          }
        />
      </Field>
      <WhenFields draft={draft} onChange={onChange} />
      <Field>
        <FieldLabel>What it is about</FieldLabel>
        <FieldControl
          render={
            <Textarea
              onChange={(event) =>
                onChange({ description: event.target.value })
              }
              placeholder="Optional"
              rows={2}
              value={draft.description}
            />
          }
        />
      </Field>
    </>
  );
}

interface MilestoneFormProps {
  initial?: MilestoneDraft;
  onClose: () => void;
  onSave: (draft: MilestoneDraft) => Promise<unknown>;
  submitLabel: string;
}

function MilestoneForm({
  initial = NEW_MILESTONE,
  onClose,
  onSave,
  submitLabel,
}: MilestoneFormProps) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const name = draft.name.trim();
  const change = (changes: Partial<MilestoneDraft>) =>
    setDraft({ ...draft, ...changes });

  const handleSubmit = async () => {
    if (!name || isSaving) {
      return;
    }
    try {
      await withPending(setIsSaving, () =>
        onSave({ ...draft, description: draft.description.trim(), name })
      );
      onClose();
    } catch (cause) {
      setError(
        convexErrorMessage(cause, "Couldn’t save this milestone. Try again.")
      );
    }
  };

  return (
    <form className="contents" onSubmit={submitWith(handleSubmit)}>
      <ResponsiveDialogBody className="flex flex-col gap-5">
        <TextFields draft={draft} onChange={change} />
        <PublicField draft={draft} onChange={change} />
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

interface MilestoneFormDialogProps extends Omit<MilestoneFormProps, "onClose"> {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
}

export function MilestoneFormDialog({
  isOpen,
  onOpenChange,
  title,
  ...form
}: MilestoneFormDialogProps) {
  return (
    <ResponsiveDialog onOpenChange={onOpenChange} open={isOpen}>
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <MilestoneForm {...form} onClose={() => onOpenChange(false)} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
