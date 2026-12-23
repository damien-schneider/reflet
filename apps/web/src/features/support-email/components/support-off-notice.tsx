"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { Notice } from "@/components/state/notice";
import { useSupportSwitch } from "@/features/inbox/components/channels/use-support-switch";

/** Email only opens conversations while messages are on, so say so here too. */
export function SupportOffNotice({
  organizationId,
}: {
  organizationId: Id<"organizations">;
}) {
  const { isOn, isSaving, turn } = useSupportSwitch(organizationId);
  if (isOn !== false) {
    return null;
  }
  return (
    <Notice
      action={
        <Button
          disabled={isSaving}
          focusableWhenDisabled
          onClick={() => turn(true)}
          size="sm"
          variant="surface"
        >
          Accept messages
        </Button>
      }
      tone="limit"
    >
      Your inbox is closed, so emails to it are turned away.
    </Notice>
  );
}
