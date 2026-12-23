"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Label } from "@ctrl-ui/react/ui/label";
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
  ResponsiveDialogTrigger,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { ReactElement } from "react";
import { useId, useState } from "react";
import type { BackfillOptions } from "@/features/changelog/hooks/backfill/use-backfill";
import { useBackfill } from "@/features/changelog/hooks/backfill/use-backfill";
import { GROUPINGS } from "@/features/changelog/lib/backfill/backfill-job";

interface FieldProps {
  onChange: (changes: Partial<BackfillOptions>) => void;
  options: BackfillOptions;
}

function GroupingField({ onChange, options }: FieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <Text as="p" id={id} size="label" weight="medium">
        One release for
      </Text>
      <RadioGroup
        aria-labelledby={id}
        onValueChange={(value) => {
          const grouping = GROUPINGS.find(
            (candidate) => candidate.value === value
          );
          if (grouping) {
            onChange({ grouping: grouping.value });
          }
        }}
        value={options.grouping}
      >
        {GROUPINGS.map(({ explanation, label, value }) => (
          <RadioGroupItem htmlFor={`${id}-${value}`} key={value}>
            <Radio aria-label={label} id={`${id}-${value}`} value={value} />
            <span className="flex flex-col">
              <Text as="span">{label}</Text>
              <Text as="span" size="label" tone="muted">
                {explanation}
              </Text>
            </span>
          </RadioGroupItem>
        ))}
      </RadioGroup>
    </div>
  );
}

function SkipField({ onChange, options }: FieldProps) {
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <Switch
        checked={options.skipsExisting}
        id={id}
        onCheckedChange={(skipsExisting) => onChange({ skipsExisting })}
      />
      <Label htmlFor={id}>Skip versions that are here already</Label>
    </div>
  );
}

interface BackfillDialogProps {
  /** The button that opens it. */
  children: ReactElement;
  organizationId: Id<"organizations">;
  repository: string;
}

export function BackfillDialog({
  children,
  organizationId,
  repository,
}: BackfillDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<BackfillOptions>({
    grouping: "auto",
    skipsExisting: true,
  });
  const { isBusy, start } = useBackfill(organizationId);
  const change = (changes: Partial<BackfillOptions>) =>
    setOptions({ ...options, ...changes });

  const handleStart = async () => {
    if (await start(options)) {
      setIsOpen(false);
    }
  };

  return (
    <ResponsiveDialog onOpenChange={setIsOpen} open={isOpen}>
      <ResponsiveDialogTrigger render={children} />
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Bring in past releases</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Reflet reads the history of {repository} and writes a draft for each
            release. You review them before anyone sees them, and no emails are
            sent.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-5">
          <GroupingField onChange={change} options={options} />
          <SkipField onChange={change} options={options} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
          <Button
            disabled={isBusy}
            focusableWhenDisabled
            onClick={handleStart}
            variant="solid"
          >
            {isBusy ? "Starting…" : "Write the drafts"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
