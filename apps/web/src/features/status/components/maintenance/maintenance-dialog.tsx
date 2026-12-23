"use client";

import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { MAX_TITLE_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useId } from "react";
import { DateTimeField } from "@/components/date/date-time-field";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";
import { ServicesField } from "@/features/status/components/incidents/services-field";
import type { MaintenanceForm } from "@/features/status/components/maintenance/use-maintenance-form";
import { useMaintenanceForm } from "@/features/status/components/maintenance/use-maintenance-form";
import {
  consequenceWords,
  emailedPeople,
} from "@/features/status/lib/health/audience-words";
import type {
  HealthScope,
  Maintenance,
  Monitor,
} from "@/features/status/lib/health/health-types";
import { yourTimeLabel } from "@/lib/day-time";
import { submitOnModEnter } from "@/lib/mod-enter";

function WindowFields({
  form,
  hasStarted,
}: {
  form: MaintenanceForm;
  hasStarted: boolean;
}) {
  const { endsAt, startsAt } = form.draft;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DateTimeField
        disabled={hasStarted}
        hint={
          hasStarted
            ? "It has started, so only the end can change."
            : yourTimeLabel()
        }
        label="Starts"
        name="startsAt"
        onChange={(startsAt) => form.change({ startsAt })}
        value={startsAt}
      />
      <DateTimeField
        from={startsAt.day ?? undefined}
        label="Ends"
        name="endsAt"
        onChange={(endsAt) => form.change({ endsAt })}
        value={endsAt}
      />
    </div>
  );
}

function MaintenanceFields({
  form,
  maintenance,
  monitors,
}: {
  form: MaintenanceForm;
  maintenance?: Maintenance;
  monitors: readonly Monitor[];
}) {
  const notifyId = useId();
  const people = emailedPeople(form.audience);
  return (
    <>
      <FormField label="What is planned" name="title">
        <Input
          autoComplete="off"
          maxLength={MAX_TITLE_LENGTH}
          onChange={(event) => form.change({ title: event.target.value })}
          placeholder="Database upgrade"
          value={form.draft.title}
        />
      </FormField>
      <WindowFields form={form} hasStarted={maintenance?.isActive ?? false} />
      <ServicesField
        isPickGone={form.isPickGone}
        onChange={(affected) => form.change({ affected })}
        selected={form.draft.affected}
        services={monitors}
      />
      <FormField isOptional label="What people should know" name="message">
        <Textarea
          onChange={(event) => form.change({ message: event.target.value })}
          onKeyDown={submitOnModEnter}
          placeholder="Reports stay readable. New ones can’t be saved until we’re done."
          rows={3}
          value={form.draft.message}
        />
      </FormField>
      {maintenance && people ? (
        <Field orientation="horizontal">
          <Checkbox
            checked={form.notifies}
            id={notifyId}
            onCheckedChange={form.setNotifies}
          />
          <FieldLabel htmlFor={notifyId}>
            Email {people} about the change
          </FieldLabel>
        </Field>
      ) : null}
    </>
  );
}

interface MaintenanceDialogProps {
  /** Set when an existing window is edited. */
  maintenance?: Maintenance;
  monitors: readonly Monitor[];
  onOpenChange: (open: boolean) => void;
  open: boolean;
  scope: HealthScope;
}

const submitWords = (form: MaintenanceForm, isEdit: boolean): string => {
  if (isEdit) {
    return "Save changes";
  }
  const people = emailedPeople(form.audience);
  return people ? `Schedule and email ${people}` : "Schedule";
};

function MaintenanceDialogForm({
  maintenance,
  monitors,
  onDone,
  scope,
}: Pick<MaintenanceDialogProps, "maintenance" | "monitors" | "scope"> & {
  onDone: () => void;
}) {
  const form = useMaintenanceForm({ maintenance, monitors, scope });
  return (
    <DialogForm
      aside={maintenance ? undefined : consequenceWords(form.audience)}
      failure="Couldn’t save the maintenance. Your changes are still here. Try again."
      // The saved window is what somebody who cancels an edit goes back to.
      onCancel={maintenance ? form.forget : undefined}
      onDone={onDone}
      onSubmit={form.saveDraft}
      problems={form.problems}
      submitLabel={submitWords(form, maintenance !== undefined)}
    >
      <MaintenanceFields
        form={form}
        maintenance={maintenance}
        monitors={monitors}
      />
    </DialogForm>
  );
}

export function MaintenanceDialog({
  maintenance,
  monitors,
  onOpenChange,
  open,
  scope,
}: MaintenanceDialogProps) {
  return (
    <FormDialog
      description="Checks that fail while it runs open no incident and don’t lower uptime."
      isWide
      onOpenChange={onOpenChange}
      open={open}
      title={maintenance ? "Edit maintenance" : "Schedule maintenance"}
    >
      <MaintenanceDialogForm
        maintenance={maintenance}
        monitors={monitors}
        onDone={() => onOpenChange(false)}
        scope={scope}
      />
    </FormDialog>
  );
}
