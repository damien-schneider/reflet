"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { GivenRole } from "@/features/members/lib/member-access";
import { capture } from "@/lib/analytics";
import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

const FAILURE = "Couldn’t send the invite. Try again.";
const TOO_MANY =
  "That was a lot of invites at once. Wait a little, then send the rest.";

interface InviteResult {
  /** Why the first one that failed did. */
  problem: string | null;
  /** The addresses that still need an invite. */
  unsent: readonly string[];
}

const sentMessage = (sent: readonly string[]): string =>
  sent.length === 1 ? `Invited ${sent[0]}` : `Sent ${sent.length} invites`;

/** Sends one invite after the other and stops at the first the server refuses. */
export function useSendInvites(organizationId: Id<"organizations">) {
  const create = useMutation(api.organizations.invitations.create);
  const [isSending, setIsSending] = useState(false);

  const sendFrom = async (
    emails: readonly string[],
    role: GivenRole
  ): Promise<InviteResult> => {
    const [email, ...rest] = emails;
    if (!email) {
      return { problem: null, unsent: [] };
    }
    try {
      await create({ email, organizationId, role });
      capture("member_invited", { role });
    } catch (error) {
      const problem = isRateLimitedError(error)
        ? TOO_MANY
        : convexErrorMessage(error, FAILURE);
      return {
        problem: emails.length > 1 ? `${email}: ${problem}` : problem,
        unsent: emails,
      };
    }
    return sendFrom(rest, role);
  };

  const send = async (
    emails: readonly string[],
    role: GivenRole
  ): Promise<InviteResult> => {
    const result = await withPending(setIsSending, () =>
      sendFrom(emails, role)
    );
    const sent = emails.slice(0, emails.length - result.unsent.length);
    if (sent.length > 0) {
      toast.success(sentMessage(sent));
    }
    return result;
  };

  return { isSending, send };
}
