"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { FieldDescription } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { FormField } from "@/components/ui/form/form-field";
import { TestResult } from "@/features/status/components/add-monitor/test-result";
import type { AddMonitorForm } from "@/features/status/components/add-monitor/use-add-monitor";

/** The one thing a monitor needs. Everything else has a good default. */
export function AddressField({ form }: { form: AddMonitorForm }) {
  const { change, draft, runTest, test } = form;
  return (
    <FormField label="Address to check" name="url">
      <div className="flex w-full items-center gap-2 *:first:flex-1">
        <Input
          autoCapitalize="off"
          autoComplete="off"
          className="w-full"
          inputMode="url"
          onChange={(event) => change({ url: event.target.value })}
          placeholder="api.example.com/health"
          spellCheck={false}
          type="text"
          value={draft.url}
        />
        <Button
          disabled={draft.url.trim() === "" || test.state === "running"}
          focusableWhenDisabled
          onClick={runTest}
          size="md"
          type="button"
          variant="surface"
        >
          {test.state === "answered" ? "Test again" : "Test"}
        </Button>
      </div>
      {/* As tall as the answer that takes its place. */}
      {test.state === "idle" ? (
        <FieldDescription className="min-h-5">
          Use an address anyone on the internet can open.
        </FieldDescription>
      ) : null}
      <TestResult test={test} />
    </FormField>
  );
}
