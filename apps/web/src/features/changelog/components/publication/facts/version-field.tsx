"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import type { Numbering } from "@/features/changelog/lib/editor/versions";

interface VersionFieldProps {
  numbering: Numbering;
  /** Resolves to what is wrong with it, or to null. */
  onChange: (version: string) => Promise<string | null>;
  value: string;
}

function VersionForm({
  numbering,
  onChange,
  onDone,
  value,
}: VersionFieldProps & { onDone: () => void }) {
  const [draft, setDraft] = useState(value);
  const [problem, setProblem] = useState<string | null>(null);

  const save = async (next: string) => {
    if (next.trim() === value) {
      onDone();
      return;
    }
    const answer = await onChange(next);
    setProblem(answer);
    if (answer === null) {
      onDone();
    }
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        save(draft);
      }}
    >
      <div className="flex items-center gap-2">
        <Input
          aria-invalid={problem !== null}
          aria-label="Version"
          autoComplete="off"
          className="flex-1"
          onChange={(event) => setDraft(event.target.value)}
          placeholder="1.0.0"
          value={draft}
        />
        <Button type="submit" variant="surface">
          Save
        </Button>
      </div>
      {problem ? (
        <Text as="p" role="alert" size="label" tone="danger">
          {problem}
        </Text>
      ) : null}
      <div className="flex flex-wrap gap-1.5">
        {numbering.steps.map(({ label, version }) => (
          <Button
            key={label}
            onClick={() => save(version)}
            size="xs"
            type="button"
            variant="surface"
          >
            {version}
            <Text as="span" size="caption" tone="muted">
              {label}
            </Text>
          </Button>
        ))}
      </div>
      <Text as="p" size="caption" tone="muted">
        {numbering.current
          ? `The last release was ${numbering.current}.`
          : "Leave it empty if you do not count versions."}
      </Text>
    </form>
  );
}

/** Reads as text. A click gives the next numbers and room for your own. */
export function VersionField(props: VersionFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { value } = props;
  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger
        render={
          <Button
            aria-label={value ? `Version: ${value}` : "Add a version"}
            className="-ms-2 max-w-full [--cui-button-padding-inline:0.5rem]"
            variant="ghost"
          >
            <Text
              as="span"
              className="truncate"
              numeric
              size="label"
              tone={value ? undefined : "muted"}
            >
              {value || "None"}
            </Text>
          </Button>
        }
      />
      <PopoverContent
        align="start"
        className="w-72 max-w-(--available-width)"
        padding="sm"
      >
        <VersionForm {...props} onDone={() => setIsOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
