"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { UserPlusIcon } from "@phosphor-icons/react";
import type { RefObject } from "react";
import { useRef, useState } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { TeamMember } from "@/features/inbox/lib/inbox-types";
import { useFocusReturn } from "@/hooks/use-focus-return";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useSingleKey } from "@/hooks/use-single-key";
import { personName } from "@/lib/person";

const NOBODY = "";

interface AssigneeMenuProps {
  assignedTo: string | undefined;
  members: readonly TeamMember[];
  onAssign: (memberId: string | undefined) => void;
  viewerId: string | undefined;
}

const asPerson = (member: TeamMember) => ({
  ...member,
  avatarUrl: member.image,
});

/** You first: taking a conversation yourself is what people do most. */
const viewerFirst = (
  members: readonly TeamMember[],
  viewerId: string | undefined
) =>
  members.toSorted(
    (a, b) => Number(b.id === viewerId) - Number(a.id === viewerId)
  );

interface AssigneeTriggerProps {
  assignee: TeamMember | undefined;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

function AssigneeTrigger({ assignee, buttonRef }: AssigneeTriggerProps) {
  const shortcut = useSingleKey("a");
  const label = assignee
    ? `Assigned to ${personName(assignee)}`
    : "Assign to someone";
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <DropdownMenuTrigger
            ref={buttonRef}
            render={
              <Button
                aria-keyshortcuts={shortcut}
                aria-label={label}
                iconOnly
                size="sm"
                variant="ghost"
              />
            }
          />
        }
      >
        {assignee ? (
          <PersonAvatar person={asPerson(assignee)} size={22} />
        ) : (
          <UserPlusIcon aria-hidden="true" />
        )}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Whose conversation this is. The A key opens it. */
export function AssigneeMenu({
  assignedTo,
  members,
  onAssign,
  viewerId,
}: AssigneeMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useFocusReturn(isOpen, buttonRef);
  const assignee = members.find(({ id }) => id === assignedTo);
  useKeyboardShortcuts({ a: () => setIsOpen(true) });

  return (
    <DropdownMenu onOpenChange={setIsOpen} open={isOpen}>
      <AssigneeTrigger assignee={assignee} buttonRef={buttonRef} />
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Who answers</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            onValueChange={(value: string) =>
              onAssign(value === NOBODY ? undefined : value)
            }
            value={assignedTo ?? NOBODY}
          >
            <DropdownMenuRadioItem closeOnClick value={NOBODY}>
              Nobody yet
            </DropdownMenuRadioItem>
            {viewerFirst(members, viewerId).map((member) => (
              <DropdownMenuRadioItem
                closeOnClick
                key={member.id}
                value={member.id}
              >
                <PersonAvatar person={asPerson(member)} size={20} />
                {personName(member)}
                {member.id === viewerId ? " (you)" : null}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
