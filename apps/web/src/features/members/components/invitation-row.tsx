"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EnvelopeSimple } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { RowCell, RowTitle } from "@/components/list/rows/row-card";
import { useResendCooldown } from "@/features/members/hooks/use-resend-cooldown";
import { ROLE_LABELS } from "@/features/members/lib/member-access";
import { useMinute } from "@/hooks/use-minute";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { nearDayLabel } from "@/lib/moment-label";
import { BASE_URL } from "@/lib/seo-config";

export type Invitation = FunctionReturnType<
  typeof api.organizations.invitations.listPending
>[number];

const inviteFacts = (
  { expiresAt, role }: Invitation,
  now: number | null
): string =>
  now !== null && expiresAt <= now
    ? "Expired. Resend it to renew the link."
    : `${ROLE_LABELS[role]}, link works until ${nearDayLabel(expiresAt)}`;

function useInvitationActions({ _id, email }: Invitation) {
  const resendInvite = useMutation(api.organizations.invitation_actions.resend);
  const cancelInvite = useMutation(api.organizations.invitation_actions.cancel);
  const [isBusy, setIsBusy] = useState(false);

  const run = async (
    action: () => Promise<unknown>,
    messages: { done: string; failed: string }
  ) => {
    setIsBusy(true);
    try {
      await action();
      toast.success(messages.done);
    } catch (error) {
      toast.error(convexErrorMessage(error, messages.failed));
    }
    setIsBusy(false);
  };

  return {
    cancel: () =>
      run(() => cancelInvite({ invitationId: _id }), {
        done: `The link for ${email} no longer works`,
        failed: "Couldn’t cancel the invite. Try again.",
      }),
    isBusy,
    resend: () =>
      run(() => resendInvite({ invitationId: _id }), {
        done: `Sent ${email} a new email`,
        failed: "Couldn’t send the email. Try again.",
      }),
  };
}

/** Somebody who has not joined yet, and the ways to get the link to them. */
export function InvitationRow({ invitation }: { invitation: Invitation }) {
  const { email, token } = invitation;
  const { cancel, isBusy, resend } = useInvitationActions(invitation);
  const isCooling = useResendCooldown(
    invitation.lastSentAt ?? invitation.createdAt
  );
  const now = useMinute();

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
      <span
        aria-hidden="true"
        className="bg-well text-muted-foreground grid size-8 shrink-0 place-items-center rounded-full"
      >
        <EnvelopeSimple className="size-4" />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <RowTitle sub={inviteFacts(invitation, now)} title={email} />
      </div>
      <RowCell className="max-sm:ms-9" isControl>
        <CopyButton
          label={`Copy the invite link for ${email}`}
          value={`${BASE_URL}/invite/${token}`}
          variant="ghost"
        />
        {isCooling ? (
          <Text className="mx-2" tone="muted">
            Just sent
          </Text>
        ) : (
          <Button
            aria-label={`Resend the invite to ${email}`}
            disabled={isBusy}
            focusableWhenDisabled
            onClick={resend}
            variant="ghost"
          >
            Resend
          </Button>
        )}
        <Button
          aria-label={`Cancel the invite for ${email}`}
          disabled={isBusy}
          focusableWhenDisabled
          onClick={cancel}
          variant="ghost"
        >
          Cancel
        </Button>
      </RowCell>
    </li>
  );
}
