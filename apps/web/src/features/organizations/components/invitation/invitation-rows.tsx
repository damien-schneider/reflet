"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { RowCard, RowCell, RowTitle } from "@/components/list/rows/row-card";
import { Notice } from "@/components/state/notice";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";
import { useAcceptInvitation } from "@/features/organizations/hooks/use-accept-invitation";

export type MyInvitation = FunctionReturnType<
  typeof api.organizations.invitations.listMyPendingInvitations
>[number];

interface InvitationRowProps {
  canJoin: boolean;
  invitation: MyInvitation;
  isJoining: boolean;
  onJoin: () => void;
}

function InvitationRow({
  canJoin,
  invitation: { organizationLogo: logo, organizationName: name, role },
  isJoining,
  onJoin,
}: InvitationRowProps) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <OrgAvatar org={{ logo, name }} size="md" />
      <RowCell className="flex-1">
        <RowTitle
          sub={role === "admin" ? "Join as an admin" : "Join as a member"}
          title={name}
        />
      </RowCell>
      <Button
        aria-label={`Accept the invitation to ${name}`}
        disabled={!canJoin}
        focusableWhenDisabled
        onClick={onJoin}
        variant="surface"
      >
        {isJoining ? <Spinner data-icon="inline-start" size="xs" /> : null}
        Accept
      </Button>
    </li>
  );
}

interface InvitationRowsProps {
  invitations: readonly MyInvitation[];
  /** After each one, e.g. to leave when it was the last. */
  onJoined?: (remaining: number) => void;
}

/** Workspaces that wait for you to join them. */
export function InvitationRows({ invitations, onJoined }: InvitationRowsProps) {
  const { canJoin, error, join, pendingToken } = useAcceptInvitation();

  return (
    <div className="flex flex-col gap-3">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <RowCard label="Invitations">
        {invitations.map((invitation) => (
          <InvitationRow
            canJoin={canJoin}
            invitation={invitation}
            isJoining={pendingToken === invitation.token}
            key={invitation._id}
            onJoin={async () => {
              if (await join(invitation)) {
                onJoined?.(invitations.length - 1);
              }
            }}
          />
        ))}
      </RowCard>
    </div>
  );
}
