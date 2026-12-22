"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@ctrl-ui/react/ui/collapsible";
import { Label } from "@ctrl-ui/react/ui/label";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import {
  CaretDown,
  ClockCounterClockwise,
  GithubLogo,
  Lightning,
  X,
} from "@phosphor-icons/react";
import type { GroupingStrategy } from "./retroactive-constants";
import { GROUPING_OPTIONS } from "./retroactive-constants";

interface TriggerViewProps {
  error?: string;
  groupingStrategy: GroupingStrategy;
  isStarting: boolean;
  onDismiss: () => void;
  onStart: () => void;
  repoName?: string;
  setGroupingStrategy: (strategy: GroupingStrategy) => void;
  setSkipExisting: (skip: boolean) => void;
  skipExisting: boolean;
}

export function TriggerView({
  repoName,
  error,
  isStarting,
  onStart,
  onDismiss,
  groupingStrategy,
  setGroupingStrategy,
  skipExisting,
  setSkipExisting,
}: TriggerViewProps) {
  return (
    <div className="border-border relative mb-6 rounded-xl border-2 border-dashed p-8">
      <Tooltip>
        <TooltipTrigger
          aria-label="Dismiss"
          render={
            <Button
              className="absolute top-3 right-3"
              iconOnly
              onClick={onDismiss}
              size="sm"
              variant="ghost"
            />
          }
        >
          <X aria-hidden className="size-4" />
        </TooltipTrigger>
        <TooltipContent>Dismiss</TooltipContent>
      </Tooltip>

      <div className="flex flex-col items-center gap-4 text-center">
        <div className="bg-brand-subtle flex size-12 items-center justify-center rounded-full">
          <ClockCounterClockwise
            aria-hidden
            className="text-brand-text size-6"
          />
        </div>

        <div>
          <h3 className="text-lg font-semibold text-balance">
            Generate your changelog
          </h3>
          <p className="text-muted-foreground mx-auto mt-1 max-w-md text-sm text-pretty">
            Import past releases from your git history. We’ll create drafts you
            can review before publishing.
          </p>
        </div>

        {error && (
          <div
            className="border-destructive/30 bg-destructive/5 w-full max-w-md rounded-md border px-3 py-2"
            role="alert"
          >
            <p className="text-destructive-text text-sm text-pretty">{error}</p>
          </div>
        )}

        {repoName && (
          <div className="text-muted-foreground flex min-w-0 items-center gap-2 text-sm">
            <GithubLogo aria-hidden className="size-4 shrink-0" />
            <span className="truncate" title={repoName}>
              {repoName}
            </span>
          </div>
        )}

        <Button
          disabled={isStarting}
          onClick={onStart}
          size="md"
          tone="primary"
          type="button"
          variant="solid"
        >
          {isStarting ? (
            <>
              <Spinner data-icon="inline-start" size="xs" />
              Starting…
            </>
          ) : (
            <>
              <Lightning aria-hidden className="size-4" />
              Generate changelog
            </>
          )}
        </Button>

        <Collapsible className="[--cui-collapsible-trigger-font-size:var(--text-xs)] [--cui-collapsible-trigger-foreground:var(--muted-foreground)]">
          <CollapsibleTrigger className="group gap-1">
            Options
            <CaretDown
              aria-hidden
              className="size-3 transition-transform duration-(--duration-base) ease-(--ease-standard) group-data-panel-open:rotate-180"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-3 flex w-full max-w-sm flex-col gap-3 text-left">
              <div className="flex flex-col gap-1.5">
                <span
                  className="text-muted-foreground text-xs"
                  id="retroactive-grouping-label"
                >
                  Group by
                </span>
                <fieldset
                  aria-labelledby="retroactive-grouping-label"
                  className="inline-flex min-w-0 gap-1"
                >
                  {GROUPING_OPTIONS.map((option) => {
                    const selected = groupingStrategy === option.value;
                    return (
                      <Button
                        active={selected}
                        aria-pressed={selected}
                        key={option.value}
                        onClick={() => setGroupingStrategy(option.value)}
                        size="sm"
                        tone={selected ? "primary" : "neutral"}
                        type="button"
                        variant={selected ? "solid" : "ghost"}
                      >
                        {option.label}
                      </Button>
                    );
                  })}
                </fieldset>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  checked={skipExisting}
                  id="inline-skip-existing"
                  onCheckedChange={(checked) =>
                    setSkipExisting(Boolean(checked))
                  }
                />
                <Label
                  className="cursor-pointer"
                  htmlFor="inline-skip-existing"
                >
                  Skip existing versions
                </Label>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}
