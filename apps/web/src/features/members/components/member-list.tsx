import { Badge } from "@ctrl-ui/react/ui/badge";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { toast } from "@ctrl-ui/react/ui/toast";
import {
  Crown,
  DotsThreeVertical,
  Shield,
  SignOut,
  Trash,
  User,
} from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";

import { UserAvatar } from "@/features/account/components/user-avatar";

const ROLE_CONFIG = {
  admin: { icon: Shield, label: "Admin" },
  member: { icon: User, label: "Member" },
  owner: { icon: Crown, label: "Owner" },
} as const;

const SKELETON_ROWS = ["first", "second"];

type MemberRole = "owner" | "admin" | "member";

interface MemberInfo {
  _id: Id<"organizationMembers">;
  role: MemberRole;
  user: {
    name: string | null;
    email: string | null;
    image: string | null;
  } | null;
}

/** A member the viewer asked to remove; `isSelf` means the viewer is leaving. */
export interface MemberRemoval {
  id: Id<"organizationMembers">;
  isSelf: boolean;
  name: string;
}

interface MemberListProps {
  members: MemberInfo[] | undefined;
  onRemoveMember: (removal: MemberRemoval) => void;
  /** The signed-in person's own membership, which decides what they may do. */
  viewer:
    | { _id: Id<"organizationMembers">; role: MemberRole }
    | null
    | undefined;
}

interface RowPermissions {
  canChangeRole: boolean;
  canRemove: boolean;
  isSelf: boolean;
}

const permissionsFor = (
  member: MemberInfo,
  viewer: MemberListProps["viewer"]
): RowPermissions => {
  const isSelf = viewer?._id === member._id;
  const isOwnerRow = member.role === "owner";
  const viewerIsOwner = viewer?.role === "owner";
  const adminRemovesMember =
    viewer?.role === "admin" && member.role === "member";
  return {
    canChangeRole: viewerIsOwner && !isOwnerRow,
    canRemove: !isOwnerRow && (isSelf || viewerIsOwner || adminRemovesMember),
    isSelf,
  };
};

export function MemberList({
  members,
  onRemoveMember,
  viewer,
}: MemberListProps) {
  if (members === undefined) {
    return (
      <ul aria-busy="true" className="divide-y">
        {SKELETON_ROWS.map((id) => (
          <li className="flex items-center gap-3 py-3" key={id}>
            <Skeleton className="size-8" shape="circle" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="divide-y">
      {members.map((member) => (
        <MemberRow
          key={member._id}
          member={member}
          onRemoveMember={onRemoveMember}
          permissions={permissionsFor(member, viewer)}
        />
      ))}
    </ul>
  );
}

function MemberRow({
  member,
  onRemoveMember,
  permissions,
}: {
  member: MemberInfo;
  onRemoveMember: MemberListProps["onRemoveMember"];
  permissions: RowPermissions;
}) {
  const role = ROLE_CONFIG[member.role];
  const RoleIcon = role.icon;
  const name = member.user?.name || member.user?.email || "Unknown";

  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar user={member.user} />
        <div className="flex min-w-0 flex-col">
          <p className="truncate font-medium text-label">
            {name}
            {permissions.isSelf ? (
              <span className="font-normal text-muted-foreground"> (you)</span>
            ) : null}
          </p>
          {member.user?.email ? (
            <p className="truncate text-caption text-muted-foreground">
              {member.user.email}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Badge size="sm" variant="outline">
          <RoleIcon aria-hidden />
          {role.label}
        </Badge>
        {permissions.canChangeRole || permissions.canRemove ? (
          <MemberActions
            member={member}
            name={name}
            onRemoveMember={() =>
              onRemoveMember({
                id: member._id,
                isSelf: permissions.isSelf,
                name,
              })
            }
            permissions={permissions}
          />
        ) : null}
      </div>
    </li>
  );
}

function MemberActions({
  member,
  name,
  onRemoveMember,
  permissions,
}: {
  member: MemberInfo;
  name: string;
  onRemoveMember: () => void;
  permissions: RowPermissions;
}) {
  const updateRole = useMutation(api.organizations.members.updateRole);
  const nextRole = member.role === "admin" ? "member" : "admin";

  const handleUpdateRole = async () => {
    try {
      await updateRole({ memberId: member._id, role: nextRole });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t change the role"
      );
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={(props: React.ComponentProps<"button">) => (
          <Button
            {...props}
            aria-label={`Actions for ${name}`}
            iconOnly
            size="sm"
            variant="ghost"
          >
            <DotsThreeVertical aria-hidden />
          </Button>
        )}
      />
      <DropdownMenuContent align="end">
        {permissions.canChangeRole ? (
          <DropdownMenuItem onClick={handleUpdateRole}>
            {nextRole === "admin" ? "Promote to admin" : "Demote to member"}
          </DropdownMenuItem>
        ) : null}
        {permissions.canChangeRole && permissions.canRemove ? (
          <DropdownMenuSeparator />
        ) : null}
        {permissions.canRemove ? (
          <DropdownMenuItem onClick={onRemoveMember} tone="danger">
            {permissions.isSelf ? (
              <SignOut aria-hidden />
            ) : (
              <Trash aria-hidden />
            )}
            {permissions.isSelf ? "Leave organization" : "Remove"}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
