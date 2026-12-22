"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowUpRightIcon, TrayIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/state/empty-state";
import { useSupportSwitch } from "@/features/inbox/components/channels/use-support-switch";
import type { InboxTeam } from "@/features/inbox/lib/inbox-types";

/** The next step is one button: open the door, then try it yourself. */
export function NobodyWroteYet({
  organization,
}: Pick<InboxTeam, "organization">) {
  const { isOn, isSaving, turn } = useSupportSwitch(organization._id);
  if (isOn === false) {
    return (
      <EmptyState
        action={
          <Button
            disabled={isSaving}
            onClick={() => turn(true)}
            size="sm"
            variant="solid"
          >
            Accept messages
          </Button>
        }
        className="flex-1"
        description="Turn messages on, and people can write to you from your support page, the chat on your site or by email."
        icon={<TrayIcon aria-hidden="true" />}
        title="Your inbox is closed"
      />
    );
  }
  return (
    <EmptyState
      action={
        <ButtonLink
          href={`/${organization.slug}/support`}
          rel="noopener"
          size="sm"
          target="_blank"
          variant="surface"
        >
          Open your support page
          <ArrowUpRightIcon aria-hidden="true" />
        </ButtonLink>
      }
      className="flex-1"
      description="Send yourself the first message to see how one arrives. Conversations are grouped by who has to answer next."
      icon={<TrayIcon aria-hidden="true" />}
      title="No messages yet"
    />
  );
}
