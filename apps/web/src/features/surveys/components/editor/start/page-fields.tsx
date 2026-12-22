"use client";

import { Field, FieldDescription, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check, X } from "@phosphor-icons/react";
import { useId, useState } from "react";
import { CodeInput } from "@/features/surveys/components/editor/fields/code-input";
import type { PageTest } from "@/features/surveys/lib/settings/page-test";
import { testPage } from "@/features/surveys/lib/settings/page-test";

interface PageFieldsProps {
  onChange: (patterns: string) => void;
  patterns: string;
}

const OUTCOME_TONE = {
  match: "success",
  miss: "danger",
  unclear: "muted",
} as const satisfies Record<PageTest["outcome"], string>;

function PageTester({ patterns }: { patterns: string }) {
  const [address, setAddress] = useState("");
  const resultId = useId();
  const result = testPage(patterns, address);

  return (
    <Field>
      <FieldLabel>Try an address</FieldLabel>
      <CodeInput
        aria-describedby={resultId}
        inputMode="url"
        onChange={(event) => setAddress(event.target.value)}
        placeholder="https://yourapp.com/pricing"
        type="url"
        value={address}
      />
      <div aria-live="polite" id={resultId}>
        {result ? (
          <span className="flex items-center gap-1.5">
            {result.outcome === "match" ? (
              <Check
                aria-hidden="true"
                className="text-success-text size-3.5"
              />
            ) : null}
            {result.outcome === "miss" ? (
              <X
                aria-hidden="true"
                className="text-destructive-text size-3.5"
              />
            ) : null}
            <Text as="span" size="label" tone={OUTCOME_TONE[result.outcome]}>
              {result.message}
            </Text>
          </span>
        ) : null}
      </div>
    </Field>
  );
}

/** Patterns are easy to get wrong, so an address can be tried on the spot. */
export function PageFields({ onChange, patterns }: PageFieldsProps) {
  return (
    <>
      <Field>
        <FieldLabel>Only on these pages</FieldLabel>
        <CodeInput
          onChange={(event) => onChange(event.target.value)}
          placeholder="/pricing, /checkout/*"
          value={patterns}
        />
        <FieldDescription>
          Empty means every page. Separate pages with commas, and use * for
          anything. Without a leading slash, the domain counts too, like
          app.acme.com/pricing.
        </FieldDescription>
      </Field>
      {patterns.trim() ? <PageTester patterns={patterns} /> : null}
    </>
  );
}
