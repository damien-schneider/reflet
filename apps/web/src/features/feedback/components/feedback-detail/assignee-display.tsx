import { Avatar, AvatarFallback, AvatarImage } from "@ctrl-ui/react/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { CaretDown, User } from "@phosphor-icons/react";
import { TagBadge } from "@/components/tag-badge";

interface AssigneeDisplayProps {
  assignee?: {
    id: string;
    name?: string | null;
    email?: string;
    image?: string | null;
  } | null;
  isAdmin: boolean;
  members:
    | Array<{
        userId: string;
        user?: {
          name?: string | null;
          email?: string | null;
          image?: string | null;
        } | null;
      }>
    | undefined;
  onAssigneeChange: (assigneeId: string) => void;
}

export function AssigneeDisplay({
  isAdmin,
  members,
  assignee,
  onAssigneeChange,
}: AssigneeDisplayProps) {
  if (!isAdmin) {
    return assignee ? <AssigneeBadge assignee={assignee} /> : null;
  }
  if (!members) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={
          assignee
            ? `Assignee: ${assignee.name ?? assignee.email ?? "Unknown"}. Change assignee`
            : "Set assignee"
        }
        className="max-w-full select-none"
        render={
          <TagBadge render={<button type="button" />} variant="outline" />
        }
      >
        {assignee ? (
          <AssigneeIdentity assignee={assignee} />
        ) : (
          <span>Assignee</span>
        )}
        <CaretDown aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        <DropdownMenuRadioGroup
          onValueChange={onAssigneeChange}
          value={assignee?.id ?? "unassigned"}
        >
          <DropdownMenuRadioItem value="unassigned">
            <User className="text-muted-foreground h-4 w-4" />
            Unassigned
          </DropdownMenuRadioItem>
          {members.map((member) => (
            <DropdownMenuRadioItem key={member.userId} value={member.userId}>
              <Avatar className="h-5 w-5">
                <AvatarImage src={member.user?.image ?? undefined} />
                <AvatarFallback>
                  {member.user?.name?.charAt(0) ?? "?"}
                </AvatarFallback>
              </Avatar>
              {member.user?.name ?? member.user?.email ?? "Unknown"}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type Assignee = NonNullable<AssigneeDisplayProps["assignee"]>;

function AssigneeIdentity({ assignee }: { assignee: Assignee }) {
  const label = assignee.name ?? assignee.email ?? "Unknown";
  return (
    <>
      <Avatar className="size-3.5">
        <AvatarImage src={assignee.image ?? undefined} />
        <AvatarFallback>{label.charAt(0)}</AvatarFallback>
      </Avatar>
      <span className="truncate" title={label}>
        {label}
      </span>
    </>
  );
}

function AssigneeBadge({ assignee }: { assignee: Assignee }) {
  return (
    <TagBadge className="max-w-full" variant="outline">
      <AssigneeIdentity assignee={assignee} />
    </TagBadge>
  );
}
