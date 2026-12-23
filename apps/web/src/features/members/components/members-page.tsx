"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { RowCard } from "@/components/list/rows/row-card";
import { Notice } from "@/components/state/notice";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { InvitationRow } from "@/features/members/components/invitation-row";
import { InviteForm } from "@/features/members/components/invite-form";
import { MemberRow } from "@/features/members/components/member-row";
import type { Member } from "@/features/members/lib/member-access";
import { byRole } from "@/features/members/lib/member-access";
import { memberPerson } from "@/features/members/lib/member-person";
import { isWorkspacePage } from "@/features/organizations/lib/workspace-page";
import { useProjectContext } from "@/features/project/components/project-context";
import {
  SettingsPage,
  SettingsSection,
} from "@/features/project/components/settings-page";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { chosenAddress } from "@/lib/departure";
import { personName } from "@/lib/person";

const SUMMARY = "Everyone who can open this workspace, and what they can do.";

function RoleGuide() {
  return (
    <SettingsSection layout="beside" title="What each role can do">
      <Text as="p" className="max-w-prose text-pretty" tone="muted">
        Members work on requests: they write, vote, answer as the team and move
        them from stage to stage. Admins also run the inbox, the changelog,
        surveys, the status page and these settings. The owner alone picks
        admins and handles billing.
      </Text>
    </SettingsSection>
  );
}

function LeaveDialog({
  member,
  onClose,
  viewerId,
}: {
  member: Member | null;
  onClose: () => void;
  viewerId: string | undefined;
}) {
  const { organizationId, orgSlug } = useProjectContext();
  const router = useRouter();
  const remove = useMutation(api.organizations.members.remove);
  if (!member) {
    return null;
  }
  const isSelf = member._id === viewerId;
  const name = personName(memberPerson(member));

  const handleConfirm = async () => {
    try {
      await remove({ memberId: member._id, organizationId });
      if (!isSelf) {
        toast.success(`${name} can no longer open this workspace`);
      } else if (isWorkspacePage(chosenAddress().pathname, orgSlug)) {
        router.replace("/dashboard");
      } else {
        toast.success("You left the workspace");
      }
    } catch (error) {
      toast.error(
        convexErrorMessage(
          error,
          isSelf
            ? "Couldn’t leave the workspace. Try again."
            : `Couldn’t remove ${name}. Try again.`
        )
      );
    }
  };

  return (
    <DestructiveConfirmDialog
      confirmLabel={isSelf ? "Leave workspace" : "Remove"}
      description={
        isSelf
          ? "You lose access right away. To come back, somebody has to invite you again."
          : "They lose access right away. What they wrote stays."
      }
      onConfirm={handleConfirm}
      onOpenChange={onClose}
      open
      title={isSelf ? "Leave this workspace?" : `Remove ${name}?`}
    />
  );
}

/** Inviting, or why it is not possible right now. Admins only. */
function InvitePanel({
  canInviteAdmins,
  seatsTaken,
}: {
  canInviteAdmins: boolean;
  seatsTaken: number;
}) {
  const { organizationId, orgSlug } = useProjectContext();
  const billing = useQuery(api.billing.queries.getStatus, { organizationId });
  const seats = billing?.limits.maxMembers ?? Number.POSITIVE_INFINITY;

  if (seatsTaken >= seats) {
    return (
      <Notice
        action={
          <ButtonLink
            render={<Link href={`/dashboard/${orgSlug}/project/billing`} />}
            variant="surface"
          >
            See Pro
          </ButtonLink>
        }
        tone="limit"
      >
        All {seats} seats of the free plan are taken, open invites included. Pro
        has no seat limit.
      </Notice>
    );
  }
  return (
    <InviteForm
      canInviteAdmins={canInviteAdmins}
      hint={
        Number.isFinite(seats)
          ? `They get an email with a link. ${seats - seatsTaken} of ${seats} seats left on the free plan.`
          : "They get an email with a link."
      }
      organizationId={organizationId}
    />
  );
}

export function MembersPage() {
  const { isAdmin, organizationId } = useProjectContext();
  const members = useQuery(api.organizations.members.list, { organizationId });
  const viewer = useQuery(api.organizations.members.getMembership, {
    organizationId,
  });
  const invitations = useQuery(
    api.organizations.invitations.listPending,
    isAdmin ? { organizationId } : "skip"
  );
  const [leaving, setLeaving] = useState<Member | null>(null);

  return (
    <SettingsPage description={SUMMARY} title={PAGE_NAMES["/project/members"]}>
      {isAdmin && members && invitations ? (
        <InvitePanel
          canInviteAdmins={viewer?.role === "owner"}
          seatsTaken={members.length + invitations.length}
        />
      ) : null}
      {invitations && invitations.length > 0 ? (
        <SettingsSection title="Waiting to join">
          <RowCard label="Open invites">
            {invitations.map((invitation) => (
              <InvitationRow invitation={invitation} key={invitation._id} />
            ))}
          </RowCard>
        </SettingsSection>
      ) : null}
      {members ? (
        <SettingsSection title={`${members.length} in this workspace`}>
          <RowCard label="Members">
            {byRole(members).map((member) => (
              <MemberRow
                key={member._id}
                member={member}
                onRemove={setLeaving}
                viewer={viewer}
              />
            ))}
          </RowCard>
        </SettingsSection>
      ) : (
        <ListSkeleton label="Loading members" shape="table" />
      )}
      <RoleGuide />
      <LeaveDialog
        member={leaving}
        onClose={() => setLeaving(null)}
        viewerId={viewer?._id}
      />
    </SettingsPage>
  );
}
