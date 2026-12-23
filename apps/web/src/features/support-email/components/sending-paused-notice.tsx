"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { SUPPORT_EMAIL } from "@reflet/backend/convex/shared/constants";
import type { sendingPauseReason } from "@reflet/backend/convex/support/email/tableFields";
import { useQuery } from "convex/react";
import type { Infer } from "convex/values";
import { Notice } from "@/components/state/notice";

const REASONS: Record<Infer<typeof sendingPauseReason>, string> = {
  bounce_rate:
    "Email to your customers is paused because too many replies bounced. Check their addresses, then ask us to turn it back on.",
  complaint_rate:
    "Email to your customers is paused because too many marked it as spam. Ask us to turn it back on.",
  platform:
    "Reflet paused email to your customers for this workspace. Ask us why.",
};

/** Renders nothing unless sending is paused. Replies still work in the chat. */
export function SendingPausedNotice({
  className,
  organizationId,
}: {
  className?: string;
  organizationId: Id<"organizations">;
}) {
  const status = useQuery(api.support.email.compose.getOutboundStatus, {
    organizationId,
  });
  if (status?.composeBlocker !== "paused") {
    return null;
  }
  return (
    <Notice
      action={
        <Button
          nativeButton={false}
          render={<a href={`mailto:${SUPPORT_EMAIL}`}>Email Reflet</a>}
          size="sm"
          variant="surface"
        />
      }
      className={className}
      tone="error"
    >
      {REASONS[status.pauseReason ?? "platform"]} Replies still show up in the
      chat.
    </Notice>
  );
}
