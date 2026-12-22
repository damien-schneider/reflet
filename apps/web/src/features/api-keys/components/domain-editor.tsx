"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Plus, X } from "@phosphor-icons/react";
import { useId, useState } from "react";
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
  /** What the list does, under the field. An error takes its place. */
  hint: React.ReactNode;
  /** White chips and field, on a tinted row. */
  isRaised?: boolean;
  label: string;
  onAdd: (domain: string) => void;
  onRemove: (domain: string) => void;
}

type DomainFieldProps = Pick<
  DomainEditorProps,
  "domains" | "hint" | "isRaised" | "label" | "onAdd"
> & { id: string };

function DomainField({
  domains,
  hint,
  id,
  isRaised,
  label,
  onAdd,
}: DomainFieldProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const result = parseDomain(text, domains);
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }
    onAdd(result.domain);
    setText("");
    setError(null);
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Input
          aria-describedby={`${id}-hint`}
          aria-invalid={error ? true : undefined}
          autoCapitalize="none"
          autoComplete="off"
          className={cn(isRaised && "[--cui-field-background:var(--card)]")}
          id={id}
          inputMode="url"
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          placeholder="example.com"
          size="sm"
          spellCheck={false}
          value={text}
        />
        <Button
          aria-label={`Add to ${label.toLowerCase()}`}
          onClick={add}
          variant="surface"
        >
          <Plus aria-hidden="true" />
          Add
        </Button>
      </div>
      <Text
        as="p"
        className="text-pretty"
        id={`${id}-hint`}
        role={error ? "alert" : undefined}
        size="caption"
        tone={error ? "danger" : "muted"}
      >
        {error ?? hint}
      </Text>
    </>
  );
}

/** The sites a public key answers on, one chip each. */
export function DomainEditor({
  domains,
  hint,
  isRaised = false,
  label,
  onAdd,
  onRemove,
}: DomainEditorProps) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id}>
        <Text size="label" weight="medium">
          {label}
        </Text>
      </label>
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
        domains={domains}
        hint={hint}
        id={id}
        isRaised={isRaised}
        label={label}
        onAdd={onAdd}
      />
    </div>
  );
}
