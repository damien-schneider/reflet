"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { sendingPauseReason } from "@reflet/backend/convex/support/email/tableFields";
import { useQuery } from "convex/react";
import type { Infer } from "convex/values";
import { Notice } from "@/components/state/notice";

const REASONS: Record<Infer<typeof sendingPauseReason>, string> = {
  bounce_rate:
    "Email to your customers is paused because too many replies bounced. Check their addresses, then contact Reflet support to resume.",
  complaint_rate:
    "Email to your customers is paused because too many marked it as spam. Contact Reflet support to resume.",
  platform:
    "Reflet paused email to your customers for this workspace. Contact Reflet support to learn more.",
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
    <Notice className={className} tone="error">
      {REASONS[status.pauseReason ?? "platform"]} Replies still show up in the
      chat.
    </Notice>
  );
}
