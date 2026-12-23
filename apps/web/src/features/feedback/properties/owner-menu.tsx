"use client";

import {
  Command,
  CommandEmpty,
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
import { CheckIcon, UserCircleDashedIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { ReactElement } from "react";
import { useRef, useState } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { OwnerChoice } from "@/features/feedback/actions/use-assign-owner";
import type { OwnerOption } from "@/features/feedback/properties/owner-options";
import { ownerOptions } from "@/features/feedback/properties/owner-options";
import { useViewerId } from "@/features/feedback/properties/use-viewer-id";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { useFocusReturn } from "@/hooks/use-focus-return";

interface OwnerListProps {
  /** Undefined when several requests with different owners are selected. */
  currentId: string | null | undefined;
  onSelect: (owner: OwnerChoice) => void;
  workspaceId: RequestWorkspace["id"];
}

function OwnerItem({
  isCurrent,
  onSelect,
  option,
}: {
  isCurrent: boolean;
  onSelect: () => void;
  option: OwnerOption;
}) {
  return (
    <CommandItem
      data-checked={isCurrent}
      keywords={[option.name, option.person?.email ?? ""]}
      onSelect={onSelect}
      value={option.id ?? "nobody"}
    >
      {option.person ? (
        <PersonAvatar person={option.person} size={20} />
      ) : (
        <UserCircleDashedIcon
          aria-hidden="true"
          className="text-muted-foreground size-5"
        />
      )}
      <Text as="span" className="min-w-0 flex-1 truncate" size="label">
        {option.label}
      </Text>
      {isCurrent ? (
        <>
          <span className="sr-only">Current owner</span>
          <CheckIcon aria-hidden="true" />
        </>
      ) : null}
    </CommandItem>
  );
}

function OwnerList({ currentId, onSelect, workspaceId }: OwnerListProps) {
  const viewerId = useViewerId();
  const members = useQuery(api.organizations.members.list, {
    organizationId: workspaceId,
  });
  return (
    <Command
      chrome="embedded"
      filter={(_id, search, keywords = []) =>
        keywords.some((word) =>
          word.toLowerCase().includes(search.trim().toLowerCase())
        )
          ? 1
          : 0
      }
      label="Find a teammate"
    >
      <CommandInput placeholder="Find a teammate" />
      <CommandList>
        <CommandEmpty>
          <Text size="label" tone="muted">
            {members ? "Nobody has that name." : "Loading your team…"}
          </Text>
        </CommandEmpty>
        {members
          ? ownerOptions(members, viewerId).map((option) => (
              <OwnerItem
                isCurrent={option.id === currentId}
                key={option.id ?? "nobody"}
                onSelect={() => onSelect({ id: option.id, name: option.name })}
                option={option}
              />
            ))
          : null}
      </CommandList>
    </Command>
  );
}

interface OwnerMenuProps extends OwnerListProps {
  align?: "center" | "end" | "start";
  /** The button that opens the menu. */
  children: ReactElement;
  onOpenChange?: (isOpen: boolean) => void;
  open?: boolean;
}

/** Who looks after a request. The team loads when somebody opens it. */
export function OwnerMenu({
  align = "start",
  children,
  onOpenChange,
  onSelect,
  open,
  ...list
}: OwnerMenuProps) {
  const [isOpenHere, setIsOpenHere] = useState(false);
  const isOpen = open ?? isOpenHere;
  const buttonRef = useRef<HTMLButtonElement>(null);
  useFocusReturn(isOpen, buttonRef);
  const setIsOpen = (next: boolean) => {
    setIsOpenHere(next);
    onOpenChange?.(next);
  };
  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger ref={buttonRef} render={children} />
      <PopoverContent
        align={align}
        aria-label="Choose an owner"
        className="w-70"
        padding="none"
      >
        <OwnerList
          {...list}
          onSelect={(owner) => {
            setIsOpen(false);
            onSelect(owner);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
