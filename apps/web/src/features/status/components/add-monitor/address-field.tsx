"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { useId } from "react";
import { TestResult } from "@/features/status/components/add-monitor/test-result";
import type { AddMonitorForm } from "@/features/status/components/add-monitor/use-add-monitor";

/** The one thing a monitor needs. Everything else has a good default. */
export function AddressField({
  autoFocus = false,
  form,
}: {
  autoFocus?: boolean;
  form: AddMonitorForm;
}) {
  const id = useId();
  const { change, draft, runTest, test } = form;
  return (
    <Field>
      <FieldLabel htmlFor={id}>Address to check</FieldLabel>
      <div className="flex w-full items-center gap-2 *:first:flex-1">
        <Input
          autoCapitalize="off"
          autoComplete="off"
          autoFocus={autoFocus}
          className="w-full"
          id={id}
          inputMode="url"
          onChange={(event) => change({ url: event.target.value })}
          placeholder="api.example.com/health"
          spellCheck={false}
          type="text"
          value={draft.url}
        />
        <Button
          disabled={draft.url.trim() === "" || test.state === "running"}
          onClick={runTest}
          size="md"
          type="button"
          variant="surface"
        >
          {test.state === "answered" ? "Test again" : "Test"}
        </Button>
      </div>
      <TestResult test={test} />
    </Field>
  );
}

/** Says what the press will do, so nothing is saved by surprise. */
export const submitWords = ({ isSaving, test }: AddMonitorForm): string => {
  if (isSaving) {
    return "Adding…";
  }
  if (test.state === "running") {
    return "Testing…";
  }
  const hasFailed = test.state === "answered" && !test.result.isUp;
  return hasFailed || test.state === "unknown" ? "Add anyway" : "Add monitor";
};
