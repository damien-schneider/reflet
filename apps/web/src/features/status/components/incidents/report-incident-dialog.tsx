"use client";

import { FieldLegend, FieldSet } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  Radio,
  RadioGroup,
  RadioGroupItem,
} from "@ctrl-ui/react/ui/radio-group";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import { MAX_TITLE_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useId } from "react";
import type { IncidentSeverity } from "@/components/status/incident/incident-format";
import { SEVERITY_LABEL } from "@/components/status/incident/incident-format";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";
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
import { submitOnModEnter } from "@/lib/mod-enter";

const SEVERITIES: readonly { detail: string; value: IncidentSeverity }[] = [
  { detail: "Slow or odd, but people can work.", value: "minor" },
  { detail: "Part of the product doesn’t work.", value: "major" },
  { detail: "Nobody can use it.", value: "critical" },
];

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
  const { change, draft, isPickGone } = form;
  return (
    <>
      <FormField label="What is wrong" name="title">
        <Input
          autoComplete="off"
          maxLength={MAX_TITLE_LENGTH}
          onChange={(event) => change({ title: event.target.value })}
          placeholder="Reports are slow to load"
          value={draft.title}
        />
      </FormField>
      <ServicesField
        isPickGone={isPickGone}
        onChange={(affected) => change({ affected })}
        selected={draft.affected}
        services={monitors}
      />
      <SeverityField form={form} />
      <FormField label="What people should know" name="message">
        <Textarea
          onChange={(event) => change({ message: event.target.value })}
          onKeyDown={submitOnModEnter}
          placeholder="Reports take about a minute to load. We’re looking into it and will write again within 30 minutes."
          rows={3}
          value={draft.message}
        />
      </FormField>
    </>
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
  const form = useReportIncident({ monitors, scope });
  const people = emailedPeople(form.audience);
  return (
    <DialogForm
      aside={consequenceWords(form.audience)}
      failure="Couldn’t publish the incident. Your text is still here. Try again."
      onDone={onDone}
      onSubmit={form.publish}
      problems={form.problems}
      submitLabel={people ? `Publish and email ${people}` : "Publish incident"}
    >
      <ReportFields form={form} monitors={monitors} />
    </DialogForm>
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
    <FormDialog
      description="Say it early and plainly. You can add updates as you learn more."
      isWide
      onOpenChange={onOpenChange}
      open={open}
      title="Report an incident"
    >
      <ReportForm
        monitors={monitors}
        onDone={() => onOpenChange(false)}
        scope={scope}
      />
    </FormDialog>
  );
}
