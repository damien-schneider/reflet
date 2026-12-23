"use client";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ctrl-ui/react/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CheckIcon } from "@phosphor-icons/react";
import type { ReactElement, ReactNode } from "react";
import { useRef, useState } from "react";
import { useFocusReturn } from "@/hooks/use-focus-return";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import type { WorkspaceStage } from "@/lib/stage";
import { groupStages } from "@/lib/stage";

const matchesName = (_id: string, search: string, keywords?: string[]) =>
  keywords?.some((keyword) =>
    keyword.toLowerCase().includes(search.trim().toLowerCase())
  )
    ? 1
    : 0;

interface StageListProps<Stage extends WorkspaceStage> {
  /** One sentence on who hears about the move, for the highlighted stage. */
  audienceFor?: (stage: Stage) => string;
  currentId: string | null | undefined;
  footer?: ReactNode;
  onSelect: (stage: Stage) => void;
  stages: readonly Stage[];
}

function StageList<Stage extends WorkspaceStage>({
  audienceFor,
  currentId,
  footer,
  onSelect,
  stages,
}: StageListProps<Stage>) {
  const [highlightedId, setHighlightedId] = useState(currentId ?? "");
  const highlighted = stages.find((stage) => stage._id === highlightedId);
  return (
    <Command
      chrome="embedded"
      filter={matchesName}
      label="Find a stage"
      onValueChange={setHighlightedId}
      value={highlightedId}
    >
      <CommandInput placeholder="Find a stage" />
      <CommandList>
        <CommandEmpty>
          <Text size="label" tone="muted">
            No stage has that name.
          </Text>
        </CommandEmpty>
        {groupStages(stages).map(({ group, label, stages: members }) => (
          <CommandGroup heading={label} key={group}>
            {members.map((stage) => (
              <CommandItem
                data-checked={stage._id === currentId}
                key={stage._id}
                keywords={[stage.name]}
                onSelect={() => onSelect(stage)}
                value={stage._id}
              >
                <Text
                  as="span"
                  className="min-w-0 flex-1 break-words"
                  size="label"
                  tone={group === "closed" ? "muted" : "foreground"}
                  weight={stage._id === currentId ? "medium" : "normal"}
                >
                  {stage.name}
                </Text>
                {stage._id === currentId ? (
                  <>
                    <span className="sr-only">Current stage</span>
                    <CheckIcon aria-hidden="true" />
                  </>
                ) : null}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      {audienceFor || footer ? (
        <div className="border-line flex flex-col gap-2 border-t px-4 py-3">
          {audienceFor ? (
            <Text aria-live="polite" size="caption" tone="muted">
              {highlighted
                ? audienceFor(highlighted)
                : "Pick a stage to see who hears about it."}
            </Text>
          ) : null}
          {footer}
        </div>
      ) : null}
    </Command>
  );
}

interface StageMenuProps<Stage extends WorkspaceStage>
  extends StageListProps<Stage> {
  align?: "start" | "center" | "end";
  /** The button that opens the menu. */
  children: ReactElement;
  /** Opens on S. Turn it on for one menu per page, never in a list. */
  hasShortcut?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  /** Opens it from outside, for a row whose stage changes with a key. */
  open?: boolean;
}

export function StageMenu<Stage extends WorkspaceStage>({
  align = "start",
  children,
  hasShortcut = false,
  onOpenChange,
  onSelect,
  open,
  ...list
}: StageMenuProps<Stage>) {
  const [isOpenHere, setIsOpenHere] = useState(false);
  const isOpen = open ?? isOpenHere;
  const buttonRef = useRef<HTMLButtonElement>(null);
  useFocusReturn(isOpen, buttonRef);
  const setIsOpen = (next: boolean) => {
    setIsOpenHere(next);
    onOpenChange?.(next);
  };
  useKeyboardShortcuts({ s: () => setIsOpen(true) }, { enabled: hasShortcut });
  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger ref={buttonRef} render={children} />
      <PopoverContent
        align={align}
        aria-label="Move to a stage"
        className="w-75 [--cui-popup-command-heading-letter-spacing:0] [--cui-popup-command-heading-text-transform:none]"
        padding="none"
      >
        <StageList
          {...list}
          onSelect={(stage) => {
            setIsOpen(false);
            if (stage._id !== list.currentId) {
              onSelect(stage);
            }
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
