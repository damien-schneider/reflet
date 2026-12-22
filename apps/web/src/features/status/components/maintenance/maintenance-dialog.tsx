"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId } from "react";
import { Notice } from "@/components/state/notice";
import { submitOnModEnter } from "@/features/status/components/incidents/report-incident-dialog";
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

const MAX_TITLE_CHARS = 100;

const timeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll("_", " ");

function WindowFields({
  form,
  hasStarted,
}: {
  form: MaintenanceForm;
  hasStarted: boolean;
}) {
  const isBackwards = form.problem === "ends-before-start";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field disabled={hasStarted}>
        <FieldLabel>Starts</FieldLabel>
        <Input
          disabled={hasStarted}
          onChange={(event) => form.change({ startsAt: event.target.value })}
          required
          type="datetime-local"
          value={form.draft.startsAt}
        />
        <FieldDescription>
          {hasStarted
            ? "It has started, so only the end can change."
            : `Your time, ${timeZone()}.`}
        </FieldDescription>
      </Field>
      <Field invalid={isBackwards}>
        <FieldLabel>Ends</FieldLabel>
        <Input
          aria-invalid={isBackwards}
          onChange={(event) => form.change({ endsAt: event.target.value })}
          required
          type="datetime-local"
          value={form.draft.endsAt}
        />
        <FieldError match={isBackwards}>
          The end must come after the start.
        </FieldError>
      </Field>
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
  const messageId = useId();
  const notifyId = useId();
  const people = emailedPeople(form.audience);
  return (
    <ResponsiveDialogBody className="flex flex-col gap-5">
      <Field>
        <FieldLabel>What is planned</FieldLabel>
        <Input
          autoComplete="off"
          autoFocus={!maintenance}
          maxLength={MAX_TITLE_CHARS}
          onChange={(event) => form.change({ title: event.target.value })}
          placeholder="Database upgrade"
          value={form.draft.title}
        />
      </Field>
      <WindowFields form={form} hasStarted={maintenance?.isActive ?? false} />
      <ServicesField
        onChange={(affected) => form.change({ affected })}
        selected={form.draft.affected}
        services={monitors}
      />
      <Field>
        <FieldLabel htmlFor={messageId}>What people should know</FieldLabel>
        <Textarea
          id={messageId}
          onChange={(event) => form.change({ message: event.target.value })}
          onKeyDown={submitOnModEnter}
          placeholder="Reports stay readable. New ones can’t be saved until we’re done."
          rows={3}
          value={form.draft.message}
        />
      </Field>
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
      {form.error ? <Notice tone="error">{form.error}</Notice> : null}
    </ResponsiveDialogBody>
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
  if (form.isPending) {
    return "Saving…";
  }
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
  const form = useMaintenanceForm({ maintenance, monitors, onDone, scope });
  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
    >
      <MaintenanceFields
        form={form}
        maintenance={maintenance}
        monitors={monitors}
      />
      <ResponsiveDialogFooter className="flex-wrap">
        <Text as="p" className="min-w-48 flex-1" size="label" tone="muted">
          {maintenance ? null : consequenceWords(form.audience)}
        </Text>
        <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
        <Button
          disabled={!form.canSubmit || form.isPending}
          tone="primary"
          type="submit"
          variant="solid"
        >
          {submitWords(form, maintenance !== undefined)}
        </Button>
      </ResponsiveDialogFooter>
    </form>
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
    <ResponsiveDialog onOpenChange={onOpenChange} open={open}>
      <ResponsiveDialogContent dialogClassName="[--cui-popup-dialog-max-inline-size:36rem]">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {maintenance ? "Edit maintenance" : "Schedule maintenance"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Checks that fail while it runs open no incident and don’t lower
            uptime.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <MaintenanceDialogForm
          maintenance={maintenance}
          monitors={monitors}
          onDone={() => onOpenChange(false)}
          scope={scope}
        />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
