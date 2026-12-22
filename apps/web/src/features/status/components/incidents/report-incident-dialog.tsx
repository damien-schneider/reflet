"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  Radio,
  RadioGroup,
  RadioGroupItem,
} from "@ctrl-ui/react/ui/radio-group";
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
import type { IncidentSeverity } from "@/components/status/incident/incident-format";
import { SEVERITY_LABEL } from "@/components/status/incident/incident-format";
import { ServicesField } from "@/features/status/components/incidents/services-field";
import type { ReportIncidentForm } from "@/features/status/components/incidents/use-report-incident";
import { useReportIncident } from "@/features/status/components/incidents/use-report-incident";
import {
  consequenceWords,
  emailedPeople,
} from "@/features/status/lib/health/audience-words";
import type {
  HealthScope,
  Monitor,
} from "@/features/status/lib/health/health-types";

const SEVERITIES: readonly { detail: string; value: IncidentSeverity }[] = [
  { detail: "Slow or odd, but people can work.", value: "minor" },
  { detail: "Part of the product doesn’t work.", value: "major" },
  { detail: "Nobody can use it.", value: "critical" },
];

const MAX_TITLE_CHARS = 100;

export const submitOnModEnter = (
  event: React.KeyboardEvent<HTMLTextAreaElement>
) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }
};

function SeverityField({ form }: { form: ReportIncidentForm }) {
  const id = useId();
  return (
    <FieldSet>
      <FieldLegend>How bad is it</FieldLegend>
      <RadioGroup
        aria-label="How bad is it"
        indicator="hover"
        onValueChange={(severity: IncidentSeverity) =>
          form.change({ severity })
        }
        value={form.draft.severity}
      >
        {SEVERITIES.map(({ detail, value }) => (
          <RadioGroupItem htmlFor={`${id}-${value}`} key={value}>
            <Radio
              aria-label={`${SEVERITY_LABEL[value]}. ${detail}`}
              id={`${id}-${value}`}
              value={value}
            />
            <span className="flex flex-wrap gap-x-2">
              <Text as="span" weight="medium">
                {SEVERITY_LABEL[value]}
              </Text>
              <Text as="span" tone="muted">
                {detail}
              </Text>
            </span>
          </RadioGroupItem>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}

function ReportFields({
  form,
  monitors,
}: {
  form: ReportIncidentForm;
  monitors: readonly Monitor[];
}) {
  const messageId = useId();
  const { change, draft } = form;
  return (
    <ResponsiveDialogBody className="flex flex-col gap-5">
      <Field>
        <FieldLabel>What is wrong</FieldLabel>
        <Input
          autoComplete="off"
          autoFocus
          maxLength={MAX_TITLE_CHARS}
          onChange={(event) => change({ title: event.target.value })}
          placeholder="Reports are slow to load"
          value={draft.title}
        />
      </Field>
      <ServicesField
        onChange={(affected) => change({ affected })}
        selected={draft.affected}
        services={monitors}
      />
      <SeverityField form={form} />
      <Field>
        <FieldLabel htmlFor={messageId}>What people should know</FieldLabel>
        <Textarea
          id={messageId}
          onChange={(event) => change({ message: event.target.value })}
          onKeyDown={submitOnModEnter}
          placeholder="Reports take about a minute to load. We’re looking into it and will write again within 30 minutes."
          rows={3}
          value={draft.message}
        />
      </Field>
      {form.error ? <Notice tone="error">{form.error}</Notice> : null}
    </ResponsiveDialogBody>
  );
}

function ReportForm({
  monitors,
  onDone,
  scope,
}: {
  monitors: readonly Monitor[];
  onDone: () => void;
  scope: HealthScope;
}) {
  const form = useReportIncident({ monitors, onDone, scope });
  const people = emailedPeople(form.audience);
  const idleLabel = people ? `Publish and email ${people}` : "Publish incident";
  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
    >
      <ReportFields form={form} monitors={monitors} />
      <ResponsiveDialogFooter className="flex-wrap">
        <Text as="p" className="min-w-48 flex-1" size="label" tone="muted">
          {consequenceWords(form.audience)}
        </Text>
        <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
        <Button
          disabled={!form.canSubmit || form.isPending}
          tone="primary"
          type="submit"
          variant="solid"
        >
          {form.isPending ? "Publishing…" : idleLabel}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  );
}

interface ReportIncidentDialogProps {
  monitors: readonly Monitor[];
  onOpenChange: (open: boolean) => void;
  open: boolean;
  scope: HealthScope;
}

/** Everything a customer needs to hear, and who will hear it, before it is sent. */
export function ReportIncidentDialog({
  monitors,
  onOpenChange,
  open,
  scope,
}: ReportIncidentDialogProps) {
  return (
    <ResponsiveDialog onOpenChange={onOpenChange} open={open}>
      <ResponsiveDialogContent dialogClassName="[--cui-popup-dialog-max-inline-size:36rem]">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Report an incident</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Say it early and plainly. You can add updates as you learn more.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ReportForm
          monitors={monitors}
          onDone={() => onOpenChange(false)}
          scope={scope}
        />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
