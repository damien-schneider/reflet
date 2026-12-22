"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { RowCell, RowTitle } from "@/components/list/rows/row-card";
import { TextMenu } from "@/components/list/text-menu";
import { PersonAvatar } from "@/components/person/person-avatar";
import type {
  GivenRole,
  Member,
  Viewer,
} from "@/features/members/lib/member-access";
import {
  memberAccess,
  ROLE_LABELS,
  ROLE_OPTIONS,
} from "@/features/members/lib/member-access";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { Person } from "@/lib/person";
import { personName } from "@/lib/person";

interface MemberRowProps {
  member: Member;
  onRemove: (member: Member) => void;
  viewer: Viewer | null | undefined;
}

export const memberPerson = ({ user }: Member): Person => ({
  avatarUrl: user?.image,
  email: user?.email,
  name: user?.name,
});

function RoleMenu({ member, name }: { member: Member; name: string }) {
  const updateRole = useMutation(api.organizations.members.updateRole);

  const changeRole = async (role: GivenRole) => {
    try {
      await updateRole({ memberId: member._id, role });
      toast.success(
        role === "admin" ? `${name} is now an admin` : `${name} is now a member`
      );
    } catch (error) {
      toast.error(convexErrorMessage(error, "Couldn’t change the role."));
    }
  };

  return (
    <TextMenu
      label={`Role of ${name}`}
      onValueChange={changeRole}
      options={ROLE_OPTIONS}
      value={member.role === "admin" ? "admin" : "member"}
    />
  );
}

export function MemberRow({ member, onRemove, viewer }: MemberRowProps) {
  const person = memberPerson(member);
  const name = personName(person);
  const access = memberAccess(member, viewer);
  const removeLabel = access.isSelf ? "Leave" : "Remove";

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <PersonAvatar isLabelled person={person} size={32} />
      <div className="min-w-0 flex-1">
        <RowTitle
          badge={
            access.isSelf ? (
              <Text size="caption" tone="muted">
                You
              </Text>
            ) : null
          }
          sub={person.name ? person.email : null}
          title={name}
        />
      </div>
      <RowCell isControl>
        {access.canChangeRole ? (
          <RoleMenu member={member} name={name} />
        ) : (
          <Text className="mx-2" tone="muted">
            {ROLE_LABELS[member.role]}
          </Text>
        )}
        {access.canRemove ? (
          <Button
            aria-label={
              access.isSelf ? "Leave this workspace" : `Remove ${name}`
            }
            onClick={() => onRemove(member)}
            variant="ghost"
          >
            {removeLabel}
          </Button>
        ) : null}
      </RowCell>
    </li>
  );
}
