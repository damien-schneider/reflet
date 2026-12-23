"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Plus, X } from "@phosphor-icons/react";
import { useState } from "react";
import { OptionalMark } from "@/components/ui/form/form-field";
import { parseDomain } from "@/features/api-keys/lib/key-domains";

interface DomainChipProps {
  domain: string;
  isRaised: boolean;
  onRemove: () => void;
}

function DomainChip({ domain, isRaised, onRemove }: DomainChipProps) {
  return (
    <li
      className={cn(
        "flex max-w-full items-center gap-0.5 rounded-sm py-0.5 ps-2.5 pe-0.5",
        isRaised ? "bg-card" : "bg-well"
      )}
    >
      <Text className="min-w-0 truncate" mono size="caption" title={domain}>
        {domain}
      </Text>
      <Button
        aria-label={`Remove ${domain}`}
        iconOnly
        onClick={onRemove}
        size="xs"
        variant="ghost"
      >
        <X aria-hidden="true" />
      </Button>
    </li>
  );
}

interface DomainEditorProps {
  domains: readonly string[];
  /** Typed, but not on the list yet. A form that saves takes it along. */
  draft: string;
  /** What the list does, under the field. */
  hint: React.ReactNode;
  isOptional?: boolean;
  /** White chips and field, on a tinted row. */
  isRaised?: boolean;
  label: string;
  onAdd: (domain: string) => void;
  onDraftChange: (draft: string) => void;
  onRemove: (domain: string) => void;
}

interface DomainFieldProps
  extends Pick<DomainEditorProps, "draft" | "isRaised" | "label"> {
  onAdd: () => void;
  onChange: (draft: string) => void;
}

function DomainField({
  draft,
  isRaised,
  label,
  onAdd,
  onChange,
}: DomainFieldProps) {
  return (
    <div className="flex w-full items-center gap-2">
      <Input
        autoCapitalize="none"
        autoComplete="off"
        className={cn(isRaised && "[--cui-field-background:var(--card)]")}
        inputMode="url"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onAdd();
          }
        }}
        placeholder="example.com"
        size="sm"
        spellCheck={false}
        value={draft}
      />
      <Button
        aria-label={`Add to ${label.toLowerCase()}`}
        onClick={onAdd}
        variant="surface"
      >
        <Plus aria-hidden="true" />
        Add
      </Button>
    </div>
  );
}

/** The sites a public key answers on, one chip each. */
export function DomainEditor({
  domains,
  draft,
  hint,
  isOptional = false,
  isRaised = false,
  label,
  onAdd,
  onDraftChange,
  onRemove,
}: DomainEditorProps) {
  const [error, setError] = useState<string | null>(null);

  const change = (next: string) => {
    onDraftChange(next);
    setError(null);
  };

  const add = () => {
    const result = parseDomain(draft, domains);
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }
    onAdd(result.domain);
    change("");
  };

  return (
    <Field invalid={error !== null} name="domains">
      <FieldLabel>
        <span>
          {label}
          {isOptional ? <OptionalMark /> : null}
        </span>
      </FieldLabel>
      {domains.length > 0 ? (
        <ul aria-label={label} className="flex flex-wrap gap-1.5">
          {domains.map((domain) => (
            <DomainChip
              domain={domain}
              isRaised={isRaised}
              key={domain}
              onRemove={() => onRemove(domain)}
            />
          ))}
        </ul>
      ) : null}
      <DomainField
        draft={draft}
        isRaised={isRaised}
        label={label}
        onAdd={add}
        onChange={change}
      />
      <FieldDescription>{hint}</FieldDescription>
      {error ? (
        <FieldError match role="alert">
          {error}
        </FieldError>
      ) : (
        <FieldError />
      )}
    </Field>
  );
}
