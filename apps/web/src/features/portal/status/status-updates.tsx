"use client";

import { BellIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { checkYourInbox } from "@/components/ui/email-subscribe/check-your-inbox";
import { EmailSubscribeForm } from "@/components/ui/email-subscribe/email-subscribe-form";
import type { Portal } from "@/features/portal/lib/portal-request";
import { usePortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { UpdatesPopover } from "@/features/portal/updates/updates-popover";

/** Emails about incidents and maintenance, for whoever depends on the service. */
export function StatusUpdates({ portal }: { portal: Portal }) {
  const viewer = usePortalViewer(portal);
  const subscribe = useMutation(api.status.subscriptions.subscribe);
  const own =
    viewer.kind === "person" ? (viewer.person.email ?? undefined) : undefined;
  const isConfirmed = viewer.kind === "person" && viewer.isEmailVerified;

  const nextStep = (email: string): string =>
    isConfirmed && email.toLowerCase() === own?.toLowerCase()
      ? `You’re on the list. Status emails go to ${email}.`
      : checkYourInbox(email);

  return (
    <UpdatesPopover
      description="An email when something breaks, when it’s fixed, and when maintenance is planned."
      icon={<BellIcon aria-hidden="true" />}
      label="Subscribe"
      title="Status by email"
    >
      {viewer.kind === "unknown" ? null : (
        <EmailSubscribeForm
          defaultEmail={own}
          onSubscribe={(email) =>
            subscribe({ email, organizationId: portal.org._id })
          }
          successMessage={nextStep}
        />
      )}
    </UpdatesPopover>
  );
}
