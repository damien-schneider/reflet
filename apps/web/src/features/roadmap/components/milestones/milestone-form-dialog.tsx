"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { Label } from "@ctrl-ui/react/ui/label";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  dateOfDay,
  dayOfDate,
} from "@reflet/backend/convex/shared/calendar_day";
import { useId } from "react";
import { DateField } from "@/components/date/date-field";
import { ChoiceBar } from "@/components/list/choices/choice-bar";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";
import { RecordDialog } from "@/components/ui/form/record-dialog";
import type { MilestoneDraft } from "@/features/roadmap/hooks/milestones/use-milestone-actions";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import {
  HORIZON_LABELS,
  HORIZONS,
  horizonOf,
} from "@/features/roadmap/lib/milestones/milestone-time";
import { useEdits } from "@/hooks/use-edits";
import type { OpenRecord } from "@/hooks/use-open-record";

const NEW_MILESTONE: MilestoneDraft = {
  description: "",
  horizon: "now",
  isPublic: true,
  name: "",
  targetDate: null,
};

interface FieldsProps {
  draft: MilestoneDraft;
  onChange: (changes: Partial<MilestoneDraft>) => void;
}

/** A date, or a rough answer while there is none. */
function WhenFields({ draft, onChange }: FieldsProps) {
  return (
    <div className="flex flex-col gap-3">
      <FormField
        hint={
          draft.targetDate === null
            ? "No date yet? Say roughly when."
            : "Choose “No date” in the calendar for a rough answer."
        }
        isOptional
        label="Target date"
        name="targetDate"
      >
        <DateField
          emptyLabel="No date"
          onChange={(day) =>
            onChange({ targetDate: day ? dayOfDate(day) : null })
          }
          value={draft.targetDate === null ? null : dateOfDay(draft.targetDate)}
        />
      </FormField>
      {draft.targetDate === null ? (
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
      <FormField label="Name" name="name">
        <Input
          autoComplete="off"
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder="January 4.2"
          value={draft.name}
        />
      </FormField>
      <WhenFields draft={draft} onChange={onChange} />
      <FormField isOptional label="What it is about" name="description">
        <Textarea
          onChange={(event) => onChange({ description: event.target.value })}
          rows={2}
          value={draft.description}
        />
      </FormField>
    </>
  );
}

interface MilestoneFormProps {
  initial: MilestoneDraft;
  onClose: () => void;
  onSave: (draft: MilestoneDraft) => Promise<unknown>;
  submitLabel: string;
}

function MilestoneForm({
  initial,
  onClose,
  onSave,
  submitLabel,
}: MilestoneFormProps) {
  const { change, values: draft } = useEdits(initial);
  const name = draft.name.trim();

  return (
    <DialogForm
      failure="Couldn’t save this milestone. Try again."
      onDone={onClose}
      onSubmit={() =>
        onSave({ ...draft, description: draft.description.trim(), name })
      }
      problems={{ name: name ? null : "Give the milestone a name." }}
      submitLabel={submitLabel}
    >
      <TextFields draft={draft} onChange={change} />
      <PublicField draft={draft} onChange={change} />
    </DialogForm>
  );
}

interface NewMilestoneDialogProps extends Pick<MilestoneFormProps, "onSave"> {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function NewMilestoneDialog({
  isOpen,
  onOpenChange,
  onSave,
}: NewMilestoneDialogProps) {
  return (
    <FormDialog onOpenChange={onOpenChange} open={isOpen} title="New milestone">
      <MilestoneForm
        initial={NEW_MILESTONE}
        onClose={() => onOpenChange(false)}
        onSave={onSave}
        submitLabel="Create milestone"
      />
    </FormDialog>
  );
}

const draftOf = (milestone: BoardMilestone): MilestoneDraft => ({
  description: milestone.description ?? "",
  horizon: horizonOf(milestone),
  isPublic: milestone.isPublic,
  name: milestone.name,
  targetDate: milestone.targetDate ?? null,
});

interface EditMilestoneDialogProps {
  editing: OpenRecord<BoardMilestone>;
  onSave: (
    milestone: BoardMilestone,
    draft: MilestoneDraft
  ) => Promise<unknown>;
}

export function EditMilestoneDialog({
  editing,
  onSave,
}: EditMilestoneDialogProps) {
  return (
    <RecordDialog opened={editing} title={({ name }) => `Edit ${name}`}>
      {(milestone) => (
        <MilestoneForm
          initial={draftOf(milestone)}
          onClose={() => editing.onOpenChange(false)}
          onSave={(draft) => onSave(milestone, draft)}
          submitLabel="Save"
        />
      )}
    </RecordDialog>
  );
}
