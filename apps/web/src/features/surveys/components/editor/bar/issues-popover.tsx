"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { WarningCircle } from "@phosphor-icons/react";
import { useState } from "react";
import { useSelectStep } from "@/features/surveys/hooks/editor/use-step-selection";
import type { LocatedIssue } from "@/features/surveys/lib/flow/locate-issues";

const ROW_CLASS = "flex w-full flex-col rounded-md px-2 py-1.5 text-start";

function IssueWords({ issue: { message, place } }: { issue: LocatedIssue }) {
  return (
    <>
      <Text as="span" tone="foreground">
        {message}
      </Text>
      {place ? (
        <Text as="span" className="truncate" size="label" tone="muted">
          {place}
        </Text>
      ) : null}
    </>
  );
}

/** Why Publish waits. Each line opens the step it is about. */
export function IssuesPopover({ issues }: { issues: readonly LocatedIssue[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const selectStep = useSelectStep();
  if (issues.length === 0) {
    return null;
  }
  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger
        render={
          <Button variant="ghost">
            <WarningCircle
              aria-hidden="true"
              className="text-destructive-text"
              weight="fill"
            />
            <span>
              {issues.length}
              <span className="max-sm:sr-only"> to fix</span>
            </span>
          </Button>
        }
      />
      <PopoverContent align="end" className="w-80">
        <div className="flex flex-col gap-2">
          <div className="px-2">
            <Heading level={2} size="heading-4">
              Before you publish
            </Heading>
          </div>
          <ul className="flex flex-col">
            {issues.map((issue) => (
              <li key={issue.key}>
                {issue.step ? (
                  <button
                    className={`${ROW_CLASS} hover:bg-hover`}
                    onClick={() => {
                      setIsOpen(false);
                      selectStep(issue.step, { reveal: true });
                    }}
                    type="button"
                  >
                    <IssueWords issue={issue} />
                  </button>
                ) : (
                  <div className={ROW_CLASS}>
                    <IssueWords issue={issue} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </PopoverContent>
    </Popover>
  );
}
